import datetime
from sqlalchemy import Column, Integer, String, Float, DateTime, Text, Boolean, JSON
from .database import Base

def utc_now():
    return datetime.datetime.now(datetime.timezone.utc)

class DatasetMeta(Base):
    __tablename__ = "dataset_meta"

    id = Column(Integer, primary_key=True, index=True)
    dataset_type = Column(String(50), nullable=False) # 'ieee_fraud', 'online_retail', 'paysim', 'custom'
    filename = Column(String(255), nullable=False)
    file_path = Column(String(500), nullable=False)
    file_size_bytes = Column(Integer, default=0)
    total_records = Column(Integer, default=0)
    uploaded_at = Column(DateTime, default=utc_now)
    is_processed = Column(Boolean, default=False)
    columns_info = Column(JSON, nullable=True) # List of column names and detected types
    column_mapping = Column(JSON, nullable=True) # User-mapped standard columns
    has_fraud_label = Column(Boolean, default=True) # False for unlabelled datasets
    dataset_source = Column(String(100), default="User Upload")

class PreprocessingSummary(Base):
    __tablename__ = "preprocessing_summary"

    id = Column(Integer, primary_key=True, index=True)
    dataset_id = Column(Integer, index=True)
    dataset_type = Column(String(50), nullable=False)
    total_uploaded = Column(Integer, default=0)
    valid_records = Column(Integer, default=0)
    duplicate_records = Column(Integer, default=0)
    missing_values = Column(Integer, default=0)
    cleaned_records = Column(Integer, default=0)
    cleaned_file_path = Column(String(500), nullable=True)
    details = Column(JSON, nullable=True)
    created_at = Column(DateTime, default=utc_now)

class FraudModelResult(Base):
    __tablename__ = "fraud_model_results"

    id = Column(Integer, primary_key=True, index=True)
    algorithm = Column(String(100), nullable=False) # 'Logistic Regression', 'Random Forest', 'XGBoost', 'Isolation Forest'
    model_type = Column(String(50), nullable=False) # 'supervised_classification' or 'anomaly_detection'
    accuracy = Column(Float, nullable=True)
    precision = Column(Float, nullable=True)
    recall = Column(Float, nullable=True)
    f1_score = Column(Float, nullable=True)
    roc_auc = Column(Float, nullable=True)
    pr_auc = Column(Float, nullable=True)
    confusion_matrix = Column(JSON, nullable=True) # [[TN, FP], [FN, TP]]
    feature_importance = Column(JSON, nullable=True)
    parameters = Column(JSON, nullable=True)
    train_size = Column(Integer, default=0)
    test_size = Column(Integer, default=0)
    created_at = Column(DateTime, default=utc_now)
