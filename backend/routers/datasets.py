import os
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, Query
from sqlalchemy.orm import Session
import pandas as pd
from typing import List, Dict, Any, Optional

from ..database import get_db
from ..models import DatasetMeta, PreprocessingSummary
from ..schemas import DatasetMetaSchema, ColumnMappingRequest
from ..services.dataset_service import (
    save_uploaded_dataset,
    generate_sample_ieee_fraud,
    generate_sample_online_retail,
    generate_sample_paysim,
    detect_dataset_type
)
from ..services.preprocessing_service import (
    preprocess_ieee_fraud, 
    preprocess_online_retail, 
    preprocess_paysim,
    validate_dataset_schema,
    get_data_quality_report
)

router = APIRouter(prefix="/api/datasets", tags=["Datasets"])

@router.get("/", response_model=List[DatasetMetaSchema])
def list_datasets(db: Session = Depends(get_db)):
    return db.query(DatasetMeta).order_by(DatasetMeta.uploaded_at.desc()).all()

@router.post("/upload")
async def upload_dataset(file: UploadFile = File(...), db: Session = Depends(get_db)):
    if not (file.filename.endswith(".csv") or file.filename.endswith((".xlsx", ".xls"))):
        raise HTTPException(status_code=400, detail="Only CSV and Excel (.xlsx, .xls) files are supported.")
        
    try:
        meta = save_uploaded_dataset(file.file, file.filename, db)
        return {"message": "File uploaded successfully", "dataset": DatasetMetaSchema.model_validate(meta)}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to process upload: {str(e)}")

@router.post("/generate-sample")
def generate_sample_dataset(
    dataset_type: Optional[str] = Form(None),
    dataset_type_param: Optional[str] = Query(None, alias="dataset_type"),
    db: Session = Depends(get_db)
):
    dtype = dataset_type or dataset_type_param
    if dtype == "ieee_fraud":
        file_path = generate_sample_ieee_fraud(4000)
        filename = "sample_ieee_fraud.csv"
    elif dtype == "online_retail":
        file_path = generate_sample_online_retail(5000)
        filename = "sample_online_retail_ii.csv"
    elif dtype == "paysim":
        file_path = generate_sample_paysim(4000)
        filename = "sample_paysim.csv"
    else:
        raise HTTPException(status_code=400, detail="Invalid dataset type. Choose 'ieee_fraud', 'online_retail', or 'paysim'.")
        
    with open(file_path, "rb") as f:
        meta = save_uploaded_dataset(f, filename, db)
        
    # Automatically trigger initial preprocessing for convenience
    if dtype == "ieee_fraud":
        preprocess_ieee_fraud(meta, db)
    elif dtype == "paysim":
        preprocess_paysim(meta, db)
    else:
        preprocess_online_retail(meta, db)
        
    db.refresh(meta)
    return {
        "message": f"Demonstration sample for {dtype} generated and preprocessed successfully.",
        "dataset": DatasetMetaSchema.model_validate(meta)
    }

@router.get("/{dataset_id}")
def get_dataset_details(dataset_id: int, db: Session = Depends(get_db)):
    meta = db.query(DatasetMeta).filter(DatasetMeta.id == dataset_id).first()
    if not meta:
        raise HTTPException(status_code=404, detail="Dataset not found.")
        
    # Read sample rows for preview
    preview_rows = []
    if os.path.exists(meta.file_path):
        try:
            if meta.file_path.endswith(".csv"):
                df_prev = pd.read_csv(meta.file_path, nrows=20)
            else:
                df_prev = pd.read_excel(meta.file_path, nrows=20)
            preview_rows = df_prev.fillna("").to_dict(orient="records")
        except Exception:
            pass
            
    summary = db.query(PreprocessingSummary).filter(PreprocessingSummary.dataset_id == dataset_id).first()
    
    return {
        "meta": DatasetMetaSchema.model_validate(meta),
        "preview": preview_rows,
        "is_cleaned": meta.is_processed,
        "preprocessing_summary": summary.details if summary else None
    }

@router.get("/{dataset_id}/validate")
def validate_dataset(dataset_id: int, db: Session = Depends(get_db)):
    meta = db.query(DatasetMeta).filter(DatasetMeta.id == dataset_id).first()
    if not meta:
        raise HTTPException(status_code=404, detail="Dataset not found.")
        
    validation_report = validate_dataset_schema(meta)
    return validation_report

@router.get("/{dataset_id}/data-quality")
def get_dataset_quality(dataset_id: int, db: Session = Depends(get_db)):
    meta = db.query(DatasetMeta).filter(DatasetMeta.id == dataset_id).first()
    if not meta:
        raise HTTPException(status_code=404, detail="Dataset not found.")
        
    report = get_data_quality_report(meta, db)
    return report

@router.post("/{dataset_id}/column-mapping")
def update_column_mapping(
    dataset_id: int,
    payload: ColumnMappingRequest,
    db: Session = Depends(get_db)
):
    meta = db.query(DatasetMeta).filter(DatasetMeta.id == dataset_id).first()
    if not meta:
        raise HTTPException(status_code=404, detail="Dataset not found.")
        
    meta.column_mapping = payload.mapping
    # Check if a fraud label is present in mapping
    meta.has_fraud_label = "fraud_label" in payload.mapping and bool(payload.mapping["fraud_label"])
    db.commit()
    db.refresh(meta)
    
    return {
        "message": "Column mapping updated successfully.",
        "mapping": meta.column_mapping,
        "has_fraud_label": meta.has_fraud_label
    }

@router.delete("/{dataset_id}")
def delete_dataset(dataset_id: int, db: Session = Depends(get_db)):
    meta = db.query(DatasetMeta).filter(DatasetMeta.id == dataset_id).first()
    if not meta:
        raise HTTPException(status_code=404, detail="Dataset not found.")
        
    if os.path.exists(meta.file_path):
        try:
            os.remove(meta.file_path)
        except Exception:
            pass
            
    # Delete summaries
    db.query(PreprocessingSummary).filter(PreprocessingSummary.dataset_id == dataset_id).delete()
    db.delete(meta)
    db.commit()
    return {"message": "Dataset deleted successfully."}
