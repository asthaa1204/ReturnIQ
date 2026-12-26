import os
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import List, Dict, Any, Optional
import pandas as pd

from ..database import get_db
from ..models import FraudModelResult, DatasetMeta, PreprocessingSummary
from ..schemas import FraudModelResultSchema, TrainRequest, PredictRequest, WhatIfRequest
from ..services.fraud_service import FraudService

router = APIRouter(prefix="/api/fraud", tags=["Fraud Detection"])

@router.post("/train")
def train_fraud_model(payload: TrainRequest, db: Session = Depends(get_db)):
    # Find preprocessed IEEE-CIS Fraud dataset
    summary = db.query(PreprocessingSummary).filter(
        PreprocessingSummary.dataset_type == "ieee_fraud"
    ).order_by(PreprocessingSummary.created_at.desc()).first()
    
    if not summary or not summary.cleaned_file_path or not os.path.exists(summary.cleaned_file_path):
        raise HTTPException(
            status_code=400,
            detail="Cleaned IEEE-CIS Fraud dataset not found. Please upload or generate the dataset and run preprocessing first."
        )
        
    try:
        result = FraudService.train_model(
            algorithm=payload.algorithm,
            file_path=summary.cleaned_file_path,
            db=db,
            test_size=payload.test_size or 0.2,
            random_state=payload.random_state or 42
        )
        return {
            "message": f"Successfully trained {payload.algorithm} model.",
            "result": FraudModelResultSchema.model_validate(result)
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Model training failed: {str(e)}")

@router.get("/models", response_model=List[FraudModelResultSchema])
def get_trained_models(db: Session = Depends(get_db)):
    return db.query(FraudModelResult).order_by(FraudModelResult.created_at.desc()).all()

@router.post("/compare-train")
def compare_and_train_models(
    dataset_type: str = Query("ieee_fraud"),
    test_size: float = Query(0.2, ge=0.1, le=0.5),
    random_state: int = Query(42),
    db: Session = Depends(get_db)
):
    """
    Trains all candidate classification models (Logistic Regression, Random Forest,
    XGBoost, Isolation Forest) on an identical stratified split and returns benchmark.
    """
    summary = db.query(PreprocessingSummary).filter(
        PreprocessingSummary.dataset_type == dataset_type
    ).order_by(PreprocessingSummary.created_at.desc()).first()
    
    if not summary or not summary.cleaned_file_path or not os.path.exists(summary.cleaned_file_path):
        raise HTTPException(
            status_code=400,
            detail=f"Cleaned dataset for '{dataset_type}' not found. Please run preprocessing first."
        )
        
    try:
        report = FraudService.compare_models(
            file_path=summary.cleaned_file_path,
            db=db,
            test_size=test_size,
            random_state=random_state
        )
        return report
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Model comparison training failed: {str(e)}")

@router.get("/comparison")
def get_model_comparison(
    dataset_type: str = Query("ieee_fraud"),
    db: Session = Depends(get_db)
):
    """
    Returns latest cached benchmark comparison across all models.
    """
    models = db.query(FraudModelResult).all()
    if not models:
        # Run comparison automatically if cleaned data is present
        summary = db.query(PreprocessingSummary).filter(
            PreprocessingSummary.dataset_type == dataset_type
        ).order_by(PreprocessingSummary.created_at.desc()).first()
        
        if summary and summary.cleaned_file_path and os.path.exists(summary.cleaned_file_path):
            return FraudService.compare_models(summary.cleaned_file_path, db=db)
        return {"models": [], "message": "No models trained yet."}
        
    models_data = []
    for m in models:
        acc = (m.accuracy or 0) * 100
        prec = (m.precision or 0) * 100
        rec = (m.recall or 0) * 100
        f1 = (m.f1_score or 0) * 100
        models_data.append({
            "id": m.id,
            "algorithm": m.algorithm,
            "model_type": m.model_type,
            "accuracy": round(acc, 2),
            "precision": round(prec, 2),
            "recall": round(rec, 2),
            "f1_score": round(f1, 2),
            "roc_auc": m.roc_auc,
            "pr_auc": m.pr_auc or 0.0,
            "confusion_matrix": m.confusion_matrix,
            "feature_importance": m.feature_importance,
            "train_size": m.train_size,
            "test_size": m.test_size,
            "roc_curve": m.parameters.get("roc_curve", []) if m.parameters else []
        })
        
    supervised = [m for m in models_data if m["model_type"] == "supervised_classification"]
    best_m = max(supervised, key=lambda m: (m["f1_score"], m["pr_auc"])) if supervised else models_data[0]
    
    return {
        "best_model_name": best_m["algorithm"],
        "best_f1_score": best_m["f1_score"],
        "best_pr_auc": best_m["pr_auc"],
        "models": models_data,
        "evaluation_insight": (
            f"Benchmark comparing {len(models_data)} machine learning paradigms on held-out test transactions. "
            f"{best_m['algorithm']} demonstrated the highest classification trade-off with an F1-Score of {best_m['f1_score']}%."
        )
    }

@router.post("/what-if")
def simulate_what_if_scenario(payload: WhatIfRequest):
    """
    Executes what-if scenario simulation comparing baseline features against hypothetical edits.
    """
    try:
        result = FraudService.simulate_what_if(
            algorithm=payload.algorithm or "Random Forest",
            baseline_features=payload.baseline_features,
            modified_features=payload.modified_features
        )
        return result
    except FileNotFoundError as fnf:
        raise HTTPException(status_code=404, detail=str(fnf))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Simulation failed: {str(e)}")

@router.post("/predict")
def predict_fraud(payload: PredictRequest, algorithm: str = Query("Random Forest")):
    try:
        prediction = FraudService.predict_single(algorithm, payload.features)
        return prediction
    except FileNotFoundError as fnf:
        raise HTTPException(status_code=404, detail=str(fnf))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Inference failed: {str(e)}")

@router.get("/sample-features")
def get_sample_features(db: Session = Depends(get_db)):
    summary = db.query(PreprocessingSummary).filter(
        PreprocessingSummary.dataset_type == "ieee_fraud"
    ).order_by(PreprocessingSummary.created_at.desc()).first()
    
    if not summary or not summary.cleaned_file_path or not os.path.exists(summary.cleaned_file_path):
        return {
            "sample_normal": {
                "TransactionAmt": 125.50,
                "ProductCD": "W",
                "card4": "visa",
                "card6": "debit",
                "TransactionHour": 14,
                "C1": 1,
                "C2": 1,
                "V1": 1.0,
                "V2": 1.0
            },
            "sample_fraud": {
                "TransactionAmt": 1850.00,
                "ProductCD": "C",
                "card4": "mastercard",
                "card6": "credit",
                "TransactionHour": 3,
                "C1": 12,
                "C2": 8,
                "V1": 0.0,
                "V2": 2.0
            }
        }
        
    df = pd.read_csv(summary.cleaned_file_path, nrows=50)
    normal_row = df[df["isFraud"] == 0].head(1).to_dict(orient="records")
    fraud_row = df[df["isFraud"] == 1].head(1).to_dict(orient="records")
    
    return {
        "sample_normal": normal_row[0] if normal_row else {},
        "sample_fraud": fraud_row[0] if fraud_row else {}
    }

@router.post("/explain")
def explain_prediction(
    payload: PredictRequest,
    algorithm: str = Query("Random Forest"),
    transaction_id: Optional[str] = Query(None)
):
    try:
        explanation = FraudService.explain_prediction(
            algorithm=algorithm,
            input_features=payload.features,
            transaction_id=transaction_id
        )
        return explanation
    except FileNotFoundError as fnf:
        raise HTTPException(status_code=404, detail=str(fnf))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Explanation generation failed: {str(e)}")

@router.get("/explain-transaction/{transaction_id}")
def explain_specific_transaction(
    transaction_id: str,
    algorithm: str = Query("Random Forest"),
    db: Session = Depends(get_db)
):
    summary = db.query(PreprocessingSummary).filter(
        PreprocessingSummary.dataset_type == "ieee_fraud"
    ).order_by(PreprocessingSummary.created_at.desc()).first()
    
    if not summary or not summary.cleaned_file_path or not os.path.exists(summary.cleaned_file_path):
        raise HTTPException(
            status_code=404,
            detail="Cleaned IEEE-CIS Fraud dataset not found. Preprocessing must be completed first."
        )
        
    df = pd.read_csv(summary.cleaned_file_path, low_memory=False)
    
    # Try finding row matching transaction_id
    id_col = None
    for c in df.columns:
        if c.lower() in ["transactionid", "transaction_id", "id"]:
            id_col = c
            break
            
    match_row = None
    if id_col:
        matched = df[df[id_col].astype(str) == str(transaction_id)]
        if not matched.empty:
            match_row = matched.iloc[0].to_dict()
            
    if not match_row:
        # Check by index if numerical
        try:
            idx = int(transaction_id)
            if 0 <= idx < len(df):
                match_row = df.iloc[idx].to_dict()
        except ValueError:
            pass
            
    if not match_row:
        raise HTTPException(status_code=404, detail=f"Transaction with ID '{transaction_id}' was not found in the active dataset.")
        
    try:
        explanation = FraudService.explain_prediction(
            algorithm=algorithm,
            input_features=match_row,
            transaction_id=transaction_id
        )
        # Include actual ground truth label if exists in dataset
        target_col = [c for c in match_row.keys() if c.lower() == "isfraud"]
        if target_col:
            explanation["ground_truth_label"] = int(match_row[target_col[0]])
            explanation["ground_truth_text"] = "Actual Fraud" if explanation["ground_truth_label"] == 1 else "Actual Legitimate"
            
        return explanation
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to explain transaction {transaction_id}: {str(e)}")

@router.get("/flagged-transactions")
def get_flagged_transactions(
    algorithm: str = Query("Random Forest"),
    limit: int = Query(15, ge=1, le=50),
    db: Session = Depends(get_db)
):
    summary = db.query(PreprocessingSummary).filter(
        PreprocessingSummary.dataset_type == "ieee_fraud"
    ).order_by(PreprocessingSummary.created_at.desc()).first()
    
    if not summary or not summary.cleaned_file_path or not os.path.exists(summary.cleaned_file_path):
        return []
        
    return FraudService.get_flagged_transactions(
        file_path=summary.cleaned_file_path,
        algorithm=algorithm,
        limit=limit
    )
