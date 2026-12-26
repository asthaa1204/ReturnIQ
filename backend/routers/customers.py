import os
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import PreprocessingSummary
from ..services.customer_service import CustomerService

router = APIRouter(prefix="/api/customers", tags=["Customer Analysis"])

@router.get("/segmentation")
def get_customer_segmentation(n_clusters: int = Query(4, ge=2, le=6), db: Session = Depends(get_db)):
    summary = db.query(PreprocessingSummary).filter(
        PreprocessingSummary.dataset_type == "online_retail"
    ).order_by(PreprocessingSummary.created_at.desc()).first()
    
    if not summary or not summary.cleaned_file_path or not os.path.exists(summary.cleaned_file_path):
        raise HTTPException(
            status_code=400,
            detail="Cleaned Online Retail II dataset not found. Please upload or generate the dataset and run preprocessing first."
        )
        
    try:
        return CustomerService.get_rfm_segmentation(summary.cleaned_file_path, n_clusters=n_clusters)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to calculate customer segmentation: {str(e)}")
