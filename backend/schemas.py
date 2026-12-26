from pydantic import BaseModel
from typing import Optional, List, Dict, Any
from datetime import datetime

class DatasetMetaSchema(BaseModel):
    id: int
    dataset_type: str
    filename: str
    file_path: str
    file_size_bytes: int
    total_records: int
    uploaded_at: datetime
    is_processed: bool
    columns_info: Optional[List[Dict[str, str]]] = None
    column_mapping: Optional[Dict[str, str]] = None
    has_fraud_label: Optional[bool] = True
    dataset_source: Optional[str] = "User Upload"

    class Config:
        from_attributes = True

class PreprocessingSummarySchema(BaseModel):
    id: int
    dataset_id: int
    dataset_type: str
    total_uploaded: int
    valid_records: int
    duplicate_records: int
    missing_values: int
    cleaned_records: int
    cleaned_file_path: Optional[str] = None
    details: Optional[Dict[str, Any]] = None
    created_at: datetime

    class Config:
        from_attributes = True

class FraudModelResultSchema(BaseModel):
    id: int
    algorithm: str
    model_type: str
    accuracy: Optional[float] = None
    precision: Optional[float] = None
    recall: Optional[float] = None
    f1_score: Optional[float] = None
    roc_auc: Optional[float] = None
    pr_auc: Optional[float] = None
    confusion_matrix: Optional[List[List[int]]] = None
    feature_importance: Optional[List[Dict[str, Any]]] = None
    parameters: Optional[Dict[str, Any]] = None
    train_size: int
    test_size: int
    created_at: datetime

    class Config:
        from_attributes = True

class TrainRequest(BaseModel):
    algorithm: str # 'Logistic Regression', 'Random Forest', 'XGBoost', 'Isolation Forest'
    test_size: Optional[float] = 0.2
    random_state: Optional[int] = 42

class PredictRequest(BaseModel):
    features: Dict[str, Any]

class WhatIfRequest(BaseModel):
    baseline_features: Dict[str, Any]
    modified_features: Dict[str, Any]
    algorithm: Optional[str] = "Random Forest"

class ColumnMappingRequest(BaseModel):
    mapping: Dict[str, str] # e.g. {"amount": "TransactionAmt", "fraud_label": "isFraud"}
