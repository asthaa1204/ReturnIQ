from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional, Dict, Any, List

from ..database import get_db
from ..services.qa_service import QAService

router = APIRouter(prefix="/api/qa", tags=["Ask ReturnIQ"])

class QuestionRequest(BaseModel):
    query: str
    context: Optional[Dict[str, Any]] = None

@router.post("/ask")
def ask_question(payload: QuestionRequest, db: Session = Depends(get_db)):
    if not payload.query or not payload.query.strip():
        raise HTTPException(status_code=400, detail="Query string cannot be empty.")
        
    try:
        response = QAService.answer_question(payload.query, db, payload.context)
        return response
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to process analytical query: {str(e)}")

@router.get("/suggested")
def get_suggested_questions():
    return {
        "suggested_questions": [
            "How does the system detect fraud?",
            "What are the model's precision, recall and F1-score?",
            "Which features contribute most to fraud predictions?",
            "How many fraudulent transactions were detected?",
            "Why was a transaction marked suspicious?",
            "What are the main return and cancellation trends?",
            "Which products have the highest cancellation indicators?",
            "What are the customer segments?"
        ]
    }