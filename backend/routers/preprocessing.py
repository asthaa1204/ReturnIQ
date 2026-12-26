from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List

from ..database import get_db
from ..models import DatasetMeta, PreprocessingSummary
from ..schemas import PreprocessingSummarySchema
from ..services.preprocessing_service import preprocess_ieee_fraud, preprocess_online_retail, preprocess_paysim

router = APIRouter(prefix="/api/preprocessing", tags=["Preprocessing"])

@router.post("/{dataset_id}/run")
def run_preprocessing(dataset_id: int, db: Session = Depends(get_db)):
    meta = db.query(DatasetMeta).filter(DatasetMeta.id == dataset_id).first()
    if not meta:
        raise HTTPException(status_code=404, detail="Dataset not found.")
        
    try:
        if meta.dataset_type == "ieee_fraud":
            summary = preprocess_ieee_fraud(meta, db)
        elif meta.dataset_type == "online_retail":
            summary = preprocess_online_retail(meta, db)
        elif meta.dataset_type == "paysim":
            summary = preprocess_paysim(meta, db)
        else:
            raise HTTPException(status_code=400, detail="Cannot preprocess unknown dataset type. Please map columns first.")
            
        return {
            "message": "Dataset successfully preprocessed.",
            "summary": PreprocessingSummarySchema.model_validate(summary)
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Preprocessing failed: {str(e)}")

@router.get("/{dataset_id}/summary", response_model=PreprocessingSummarySchema)
def get_preprocessing_summary(dataset_id: int, db: Session = Depends(get_db)):
    summary = db.query(PreprocessingSummary).filter(PreprocessingSummary.dataset_id == dataset_id).first()
    if not summary:
        raise HTTPException(status_code=404, detail="No preprocessing summary found for this dataset. Please run preprocessing first.")
    return summary

@router.get("/all", response_model=List[PreprocessingSummarySchema])
def list_preprocessing_summaries(db: Session = Depends(get_db)):
    return db.query(PreprocessingSummary).order_by(PreprocessingSummary.created_at.desc()).all()
