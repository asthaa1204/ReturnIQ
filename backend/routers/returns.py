import os
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import PreprocessingSummary
from ..services.return_service import ReturnService

router = APIRouter(prefix="/api/returns", tags=["Return Analysis"])

@router.get("/analysis")
def get_return_analysis(db: Session = Depends(get_db)):
    summary = db.query(PreprocessingSummary).filter(
        PreprocessingSummary.dataset_type == "online_retail"
    ).order_by(PreprocessingSummary.created_at.desc()).first()
    
    if not summary or not summary.cleaned_file_path or not os.path.exists(summary.cleaned_file_path):
        raise HTTPException(
            status_code=400,
            detail="Cleaned Online Retail II dataset not found. Please upload or generate the dataset and run preprocessing first."
        )
        
    try:
        return ReturnService.get_analysis(summary.cleaned_file_path)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to analyze returns: {str(e)}")
