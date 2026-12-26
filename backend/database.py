import os
from sqlalchemy import create_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_DIR = os.path.join(os.path.dirname(BASE_DIR), "datasets")
os.makedirs(DATA_DIR, exist_ok=True)

SQLALCHEMY_DATABASE_URL = f"sqlite:///{os.path.join(DATA_DIR, 'returniq.db')}"

engine = create_engine(
    SQLALCHEMY_DATABASE_URL,
    connect_args={"check_same_thread": False}
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()

def init_db():
    Base.metadata.create_all(bind=engine)
    # Auto-migrate SQLite schema for newly added model fields
    import sqlite3
    db_path = os.path.join(DATA_DIR, 'returniq.db')
    if os.path.exists(db_path):
        conn = sqlite3.connect(db_path)
        cursor = conn.cursor()
        try:
            cursor.execute("PRAGMA table_info(dataset_meta)")
            cols = [row[1] for row in cursor.fetchall()]
            if cols:
                if "column_mapping" not in cols:
                    cursor.execute("ALTER TABLE dataset_meta ADD COLUMN column_mapping JSON")
                if "has_fraud_label" not in cols:
                    cursor.execute("ALTER TABLE dataset_meta ADD COLUMN has_fraud_label BOOLEAN DEFAULT 1")
                if "dataset_source" not in cols:
                    cursor.execute("ALTER TABLE dataset_meta ADD COLUMN dataset_source VARCHAR")
            
            cursor.execute("PRAGMA table_info(fraud_model_results)")
            f_cols = [row[1] for row in cursor.fetchall()]
            if f_cols:
                if "pr_auc" not in f_cols:
                    cursor.execute("ALTER TABLE fraud_model_results ADD COLUMN pr_auc FLOAT DEFAULT 0.0")
            conn.commit()
        except Exception as e:
            print("DB migration check:", e)
        finally:
            conn.close()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
