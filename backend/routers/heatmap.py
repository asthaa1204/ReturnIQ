from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import Optional

from ..database import get_db
from ..services.heatmap_service import HeatmapService

router = APIRouter(prefix="/api/heatmap", tags=["Fraud Heatmap"])

@router.get("/patterns")
def get_heatmap_patterns(
    dataset_id: Optional[int] = Query(None),
    dataset_type: Optional[str] = Query("ieee_fraud"),
    db: Session = Depends(get_db)
):
    try:
        report = HeatmapService.get_pattern_analysis(dataset_id, dataset_type, db)
        return report
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to compute pattern heatmaps: {str(e)}")