import os
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import PreprocessingSummary
from ..services.pattern_service import PatternService

router = APIRouter(prefix="/api/patterns", tags=["Pattern Mining"])

@router.get("/rules")
def get_association_rules(
    algorithm: str = Query("fpgrowth", pattern="^(fpgrowth|apriori)$"),
    min_support: float = Query(0.015, ge=0.001, le=0.5),
    min_confidence: float = Query(0.2, ge=0.01, le=1.0),
    max_rules: int = Query(25, ge=5, le=100),
    db: Session = Depends(get_db)
):
    summary = db.query(PreprocessingSummary).filter(
        PreprocessingSummary.dataset_type == "online_retail"
    ).order_by(PreprocessingSummary.created_at.desc()).first()
    
    if not summary or not summary.cleaned_file_path or not os.path.exists(summary.cleaned_file_path):
        raise HTTPException(
            status_code=400,
            detail="Cleaned Online Retail II dataset not found. Please upload or generate the dataset and run preprocessing first."
        )
        
    try:
        return PatternService.get_association_rules(
            file_path=summary.cleaned_file_path,
            algorithm=algorithm,
            min_support=min_support,
            min_confidence=min_confidence,
            max_rules=max_rules
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to mine association rules: {str(e)}")
