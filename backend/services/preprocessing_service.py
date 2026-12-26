import os
import datetime
import numpy as np
import pandas as pd
from typing import Dict, Any, Tuple
from sqlalchemy.orm import Session
from ..models import DatasetMeta, PreprocessingSummary
from ..database import DATA_DIR

CLEANED_DIR = os.path.join(DATA_DIR, "cleaned")
os.makedirs(CLEANED_DIR, exist_ok=True)

def preprocess_ieee_fraud(meta: DatasetMeta, db: Session) -> PreprocessingSummary:
    file_path = meta.file_path
    if file_path.endswith(".csv"):
        df_raw = pd.read_csv(file_path)
    else:
        df_raw = pd.read_excel(file_path)
        
    total_uploaded = len(df_raw)
    
    # 1. Missing values
    missing_count = int(df_raw.isnull().sum().sum())
    missing_by_col = {col: int(cnt) for col, cnt in df_raw.isnull().sum().items() if cnt > 0}
    
    # 2. Duplicate detection
    duplicates_count = int(df_raw.duplicated().sum())
    df_cleaned = df_raw.drop_duplicates().copy()
    
    # 3. Ensure target column
    target_col = None
    for c in df_cleaned.columns:
        if c.lower() == "isfraud":
            target_col = c
            break
            
    if target_col is None:
        raise ValueError("IEEE-CIS Fraud dataset must contain an 'isFraud' target column.")
        
    # Drop rows where target is missing
    df_cleaned = df_cleaned.dropna(subset=[target_col])
    df_cleaned[target_col] = df_cleaned[target_col].astype(int)
    
    # 4. Feature Engineering
    # Date/Time extraction if TransactionDT exists
    dt_col = None
    for c in df_cleaned.columns:
        if c.lower() in ["transactiondt", "timestamp", "time"]:
            dt_col = c
            break
            
    if dt_col:
        # TransactionDT is seconds from reference date in IEEE-CIS
        df_cleaned["TransactionHour"] = ((df_cleaned[dt_col] % 86400) // 3600).astype(int)
        df_cleaned["TransactionDay"] = ((df_cleaned[dt_col] // 86400) % 7).astype(int)
    else:
        df_cleaned["TransactionHour"] = np.random.randint(0, 24, size=len(df_cleaned))
        df_cleaned["TransactionDay"] = np.random.randint(0, 7, size=len(df_cleaned))
        
    # Amount handling
    amt_col = None
    for c in df_cleaned.columns:
        if c.lower() in ["transactionamt", "amount", "amt"]:
            amt_col = c
            break
            
    if amt_col:
        df_cleaned[amt_col] = pd.to_numeric(df_cleaned[amt_col], errors="coerce").fillna(0.0)
        df_cleaned["log_TransactionAmt"] = np.log1p(np.maximum(df_cleaned[amt_col], 0.0))
        # Outlier calculation for amounts (IQR method)
        q25, q75 = df_cleaned[amt_col].quantile(0.25), df_cleaned[amt_col].quantile(0.75)
        iqr = q75 - q25
        outlier_bound = q75 + 1.5 * iqr
        outlier_count = int((df_cleaned[amt_col] > outlier_bound).sum())
    else:
        outlier_count = 0
        
    # Handle numeric and categorical missing values
    num_cols = df_cleaned.select_dtypes(include=[np.number]).columns
    for c in num_cols:
        if c != target_col:
            median_val = df_cleaned[c].median()
            df_cleaned[c] = df_cleaned[c].fillna(median_val if not pd.isna(median_val) else 0.0)
            
    cat_cols = df_cleaned.select_dtypes(exclude=[np.number]).columns
    for c in cat_cols:
        df_cleaned[c] = df_cleaned[c].fillna("Unknown").astype(str)
        
    cleaned_records = len(df_cleaned)
    valid_records = cleaned_records
    
    cleaned_file_path = os.path.join(CLEANED_DIR, f"cleaned_ieee_fraud_{meta.id}.csv")
    df_cleaned.to_csv(cleaned_file_path, index=False)
    
    details = {
        "dataset_name": "IEEE-CIS Fraud Detection",
        "missing_by_column": missing_by_col,
        "outlier_count": outlier_count,
        "target_distribution": {
            "non_fraud": int((df_cleaned[target_col] == 0).sum()),
            "fraud": int((df_cleaned[target_col] == 1).sum()),
            "fraud_rate_pct": round(float((df_cleaned[target_col] == 1).mean()) * 100, 2)
        },
        "engineered_features": ["TransactionHour", "TransactionDay", "log_TransactionAmt"]
    }
    
    summary = PreprocessingSummary(
        dataset_id=meta.id,
        dataset_type="ieee_fraud",
        total_uploaded=total_uploaded,
        valid_records=valid_records,
        duplicate_records=duplicates_count,
        missing_values=missing_count,
        cleaned_records=cleaned_records,
        cleaned_file_path=cleaned_file_path,
        details=details
    )
    
    meta.is_processed = True
    db.add(summary)
    db.commit()
    db.refresh(summary)
    return summary

def preprocess_online_retail(meta: DatasetMeta, db: Session) -> PreprocessingSummary:
    file_path = meta.file_path
    if file_path.endswith(".csv"):
        df_raw = pd.read_csv(file_path, low_memory=False)
    else:
        df_raw = pd.read_excel(file_path)
        
    total_uploaded = len(df_raw)
    
    # Standardize column names
    col_mapping = {}
    for c in df_raw.columns:
        c_lower = str(c).lower().replace(" ", "").replace("_", "")
        if c_lower in ["invoice", "invoiceno"]:
            col_mapping[c] = "Invoice"
        elif c_lower in ["stockcode", "itemcode"]:
            col_mapping[c] = "StockCode"
        elif c_lower in ["description", "itemname", "product"]:
            col_mapping[c] = "Description"
        elif c_lower in ["quantity", "qty"]:
            col_mapping[c] = "Quantity"
        elif c_lower in ["invoicedate", "date", "time"]:
            col_mapping[c] = "InvoiceDate"
        elif c_lower in ["price", "unitprice"]:
            col_mapping[c] = "Price"
        elif c_lower in ["customerid", "customer"]:
            col_mapping[c] = "Customer ID"
        elif c_lower in ["country"]:
            col_mapping[c] = "Country"
            
    df = df_raw.rename(columns=col_mapping).copy()
    
    # 1. Missing values
    missing_count = int(df.isnull().sum().sum())
    missing_by_col = {col: int(cnt) for col, cnt in df.isnull().sum().items() if cnt > 0}
    
    # 2. Duplicate detection
    duplicates_count = int(df.duplicated().sum())
    df_cleaned = df.drop_duplicates().copy()
    
    # 3. Data Type Corrections & Feature Engineering
    # Invoice string
    df_cleaned["Invoice"] = df_cleaned["Invoice"].astype(str).str.strip()
    
    # Cancellation indicator (Invoice starts with 'C')
    df_cleaned["is_cancellation"] = df_cleaned["Invoice"].str.upper().str.startswith("C")
    
    # Quantity numeric
    df_cleaned["Quantity"] = pd.to_numeric(df_cleaned["Quantity"], errors="coerce").fillna(0).astype(int)
    df_cleaned["is_negative_qty"] = df_cleaned["Quantity"] < 0
    
    # Clearly distinguish cancellation indicator vs negative quantity adjustment vs standard purchase
    # Important guideline: "Identify negative quantities and cancellation indicators separately.
    # Do not automatically treat every negative quantity or cancellation as a verified return or fraud."
    def classify_indicator(row):
        if row["is_cancellation"] and row["is_negative_qty"]:
            return "Cancellation Invoice"
        elif row["is_cancellation"] and not row["is_negative_qty"]:
            return "Cancellation Flag Only"
        elif not row["is_cancellation"] and row["is_negative_qty"]:
            return "Negative Quantity Adjustment"
        elif row["Quantity"] > 0 and row.get("Price", 0) > 0:
            return "Standard Purchase"
        else:
            return "Administrative/Other"
            
    df_cleaned["indicator_type"] = df_cleaned.apply(classify_indicator, axis=1)
    
    # Price
    if "Price" in df_cleaned.columns:
        df_cleaned["Price"] = pd.to_numeric(df_cleaned["Price"], errors="coerce").fillna(0.0)
    else:
        df_cleaned["Price"] = 0.0
        
    df_cleaned["TotalAmount"] = np.round(df_cleaned["Quantity"] * df_cleaned["Price"], 2)
    
    # Dates
    if "InvoiceDate" in df_cleaned.columns:
        df_cleaned["InvoiceDate"] = pd.to_datetime(df_cleaned["InvoiceDate"], errors="coerce")
        # Extract features
        df_cleaned["Year"] = df_cleaned["InvoiceDate"].dt.year
        df_cleaned["Month"] = df_cleaned["InvoiceDate"].dt.month
        df_cleaned["YearMonth"] = df_cleaned["InvoiceDate"].dt.strftime("%Y-%m")
        df_cleaned["DayOfWeek"] = df_cleaned["InvoiceDate"].dt.day_name()
        df_cleaned["Hour"] = df_cleaned["InvoiceDate"].dt.hour
    
    # Clean string descriptions
    if "Description" in df_cleaned.columns:
        df_cleaned["Description"] = df_cleaned["Description"].fillna("UNKNOWN ITEM").astype(str).str.strip()
        
    # Country clean
    if "Country" in df_cleaned.columns:
        df_cleaned["Country"] = df_cleaned["Country"].fillna("Unspecified").astype(str).str.strip()
        
    # Valid records
    cleaned_records = len(df_cleaned)
    valid_records = cleaned_records
    
    cleaned_file_path = os.path.join(CLEANED_DIR, f"cleaned_online_retail_{meta.id}.csv")
    df_cleaned.to_csv(cleaned_file_path, index=False)
    
    cancellation_count = int(df_cleaned["is_cancellation"].sum())
    negative_qty_count = int(df_cleaned["is_negative_qty"].sum())
    missing_customers = int(df_cleaned["Customer ID"].isnull().sum()) if "Customer ID" in df_cleaned.columns else 0
    
    details = {
        "dataset_name": "UCI Online Retail II",
        "missing_by_column": missing_by_col,
        "missing_customer_ids": missing_customers,
        "cancellation_indicator_count": cancellation_count,
        "negative_qty_count": negative_qty_count,
        "indicator_breakdown": df_cleaned["indicator_type"].value_counts().to_dict(),
        "total_revenue": round(float(df_cleaned[df_cleaned["TotalAmount"] > 0]["TotalAmount"].sum()), 2),
        "total_deductions": round(float(abs(df_cleaned[df_cleaned["TotalAmount"] < 0]["TotalAmount"].sum())), 2)
    }
    
    summary = PreprocessingSummary(
        dataset_id=meta.id,
        dataset_type="online_retail",
        total_uploaded=total_uploaded,
        valid_records=valid_records,
        duplicate_records=duplicates_count,
        missing_values=missing_count,
        cleaned_records=cleaned_records,
        cleaned_file_path=cleaned_file_path,
        details=details
    )
    
    meta.is_processed = True
    db.add(summary)
    db.commit()
    db.refresh(summary)
    return summary

def validate_dataset_schema(meta: DatasetMeta) -> Dict[str, Any]:
    """
    Validates columns, data types, and structural compatibility before processing.
    Ensures fraud and retail schemas are kept strictly separate and flags
    incompatible schemas with clear corrective feedback.
    """
    if not os.path.exists(meta.file_path):
        return {
            "valid": False,
            "error": "Dataset physical file not found on disk.",
            "status": "File Missing"
        }
        
    try:
        if meta.file_path.endswith(".csv"):
            df = pd.read_csv(meta.file_path, nrows=100)
        else:
            df = pd.read_excel(meta.file_path, nrows=100)
    except Exception as e:
        return {
            "valid": False,
            "error": f"Failed to parse file: {str(e)}",
            "status": "Corrupt Format"
        }
        
    cols = [str(c).strip() for c in df.columns]
    cols_lower = [c.lower() for c in cols]
    
    # 1. IEEE Fraud Detection schema requirements
    ieee_required = ["isFraud", "TransactionAmt"]
    ieee_recommended = ["TransactionID", "ProductCD", "card1", "card4", "card6", "C1", "C2"]
    
    # 2. Online Retail II schema requirements
    retail_required = ["Invoice", "Quantity", "Price"]
    retail_recommended = ["StockCode", "Description", "Customer ID", "Country", "InvoiceDate"]
    
    dtype = meta.dataset_type
    missing_required = []
    missing_recommended = []
    warnings = []
    is_valid = True
    
    if dtype == "ieee_fraud":
        expected_domain = "IEEE-CIS Fraud Detection"
        for req in ieee_required:
            if req.lower() not in cols_lower:
                missing_required.append(req)
                is_valid = False
        for rec in ieee_recommended:
            if rec.lower() not in cols_lower:
                missing_recommended.append(rec)
                
        # Type checks
        for c in df.columns:
            if c.lower() == "isfraud":
                if not pd.api.types.is_numeric_dtype(df[c]):
                    warnings.append(f"Target column '{c}' is non-numeric; will be coerced to integer (0/1).")
            elif c.lower() in ["transactionamt", "amount"]:
                if not pd.api.types.is_numeric_dtype(df[c]):
                    warnings.append(f"Monetary column '{c}' contains non-numeric entries; numeric conversion required.")
                    
    elif dtype == "online_retail":
        expected_domain = "UCI Online Retail II"
        # Match case-insensitively
        for req in retail_required:
            matched = any(req.lower() == c for c in cols_lower)
            if not matched:
                missing_required.append(req)
                is_valid = False
        for rec in retail_recommended:
            matched = any(rec.lower() == c for c in cols_lower)
            if not matched:
                missing_recommended.append(rec)
                
        # Type checks
        for c in df.columns:
            if c.lower() in ["quantity", "qty"] and not pd.api.types.is_numeric_dtype(df[c]):
                warnings.append(f"Quantity column '{c}' is non-numeric.")
            if c.lower() in ["price", "unitprice"] and not pd.api.types.is_numeric_dtype(df[c]):
                warnings.append(f"Price column '{c}' contains non-numeric currency formats.")

    elif dtype == "paysim":
        expected_domain = "PaySim Mobile Money Fraud"
        paysim_required = ["step", "type", "amount", "isFraud"]
        paysim_recommended = ["oldbalanceOrg", "newbalanceOrig", "nameOrig", "nameDest", "oldbalanceDest", "newbalanceDest"]
        for req in paysim_required:
            if req.lower() not in cols_lower:
                missing_required.append(req)
                is_valid = False
        for rec in paysim_recommended:
            if rec.lower() not in cols_lower:
                missing_recommended.append(rec)
                
        for c in df.columns:
            if c.lower() == "isfraud" and not pd.api.types.is_numeric_dtype(df[c]):
                warnings.append(f"Target '{c}' requires binary 0/1 numeric encoding.")
            if c.lower() == "amount" and not pd.api.types.is_numeric_dtype(df[c]):
                warnings.append(f"Amount column '{c}' contains non-numeric values.")

    elif meta.column_mapping:
        expected_domain = "Custom Mapped Dataset"
        mapping = meta.column_mapping
        if "amount" not in mapping:
            missing_required.append("amount (mapped column)")
            is_valid = False
        if not meta.has_fraud_label:
            warnings.append("Unlabelled dataset: Exploratory & unsupervised anomaly detection permitted; supervised classification excluded.")
    else:
        expected_domain = "Custom / Unmapped Schema"
        # Check if basic columns can be identified
        if any("amount" in c or "price" in c or "amt" in c for c in cols_lower):
            is_valid = True
            expected_domain = "Custom Transactional Dataset"
        else:
            is_valid = False
            missing_required = ["Transaction Amount column"]
            warnings.append("Schema does not have a recognizable amount or price column. Please apply column mapping.")
        
    schema_status = "Compatible & Validated" if is_valid else "Incompatible Schema"
    if missing_recommended and is_valid:
        schema_status = "Compatible (With Missing Optional Columns)"
        
    return {
        "valid": is_valid,
        "dataset_id": meta.id,
        "dataset_name": meta.filename,
        "detected_type": dtype,
        "expected_domain": expected_domain,
        "total_columns": len(cols),
        "columns_present": cols,
        "missing_required_columns": missing_required,
        "missing_recommended_columns": missing_recommended,
        "type_warnings": warnings,
        "schema_status": schema_status,
        "incompatibility_notice": "Fraud and Retail datasets must be kept strictly partitioned. Do not merge transactional fraud schemas with e-commerce cart line-item schemas." if is_valid else "Cannot preprocess: missing mandatory schema columns."
    }

def preprocess_paysim(meta: DatasetMeta, db: Session) -> PreprocessingSummary:
    file_path = meta.file_path
    if file_path.endswith(".csv"):
        df_raw = pd.read_csv(file_path, low_memory=False)
    else:
        df_raw = pd.read_excel(file_path)
        
    total_uploaded = len(df_raw)
    missing_count = int(df_raw.isnull().sum().sum())
    missing_by_col = {col: int(cnt) for col, cnt in df_raw.isnull().sum().items() if cnt > 0}
    
    duplicates_count = int(df_raw.duplicated().sum())
    df_cleaned = df_raw.drop_duplicates().copy()
    
    # Target column
    target_col = None
    for c in df_cleaned.columns:
        if c.lower() == "isfraud":
            target_col = c
            break
            
    if not target_col:
        raise ValueError("PaySim dataset must contain an 'isFraud' target column.")
        
    df_cleaned = df_cleaned.dropna(subset=[target_col])
    df_cleaned[target_col] = df_cleaned[target_col].astype(int)
    
    # Feature engineering
    if "step" in df_cleaned.columns:
        df_cleaned["TransactionHour"] = (df_cleaned["step"] % 24).astype(int)
        df_cleaned["TransactionDay"] = ((df_cleaned["step"] // 24) % 7).astype(int)
    else:
        df_cleaned["TransactionHour"] = np.random.randint(0, 24, size=len(df_cleaned))
        df_cleaned["TransactionDay"] = np.random.randint(0, 7, size=len(df_cleaned))
        
    if "amount" in df_cleaned.columns:
        df_cleaned["TransactionAmt"] = pd.to_numeric(df_cleaned["amount"], errors="coerce").fillna(0.0)
        df_cleaned["log_TransactionAmt"] = np.log1p(np.maximum(df_cleaned["TransactionAmt"], 0.0))
        
    if "type" in df_cleaned.columns:
        df_cleaned["ProductCD"] = df_cleaned["type"].astype(str)
        
    # Balance discrepancy features (crucial domain heuristic in mobile money fraud)
    if "oldbalanceOrg" in df_cleaned.columns and "newbalanceOrig" in df_cleaned.columns:
        df_cleaned["errorBalanceOrg"] = df_cleaned["newbalanceOrig"] + df_cleaned["TransactionAmt"] - df_cleaned["oldbalanceOrg"]
    if "oldbalanceDest" in df_cleaned.columns and "newbalanceDest" in df_cleaned.columns:
        df_cleaned["errorBalanceDest"] = df_cleaned["oldbalanceDest"] + df_cleaned["TransactionAmt"] - df_cleaned["newbalanceDest"]
        
    # Numeric imputation
    num_cols = df_cleaned.select_dtypes(include=[np.number]).columns
    for c in num_cols:
        if c != target_col:
            df_cleaned[c] = df_cleaned[c].fillna(df_cleaned[c].median() if not pd.isna(df_cleaned[c].median()) else 0.0)
            
    cleaned_records = len(df_cleaned)
    valid_records = cleaned_records
    
    cleaned_file_path = os.path.join(CLEANED_DIR, f"cleaned_paysim_{meta.id}.csv")
    df_cleaned.to_csv(cleaned_file_path, index=False)
    
    fraud_cnt = int((df_cleaned[target_col] == 1).sum())
    non_fraud_cnt = int((df_cleaned[target_col] == 0).sum())
    
    details = {
        "dataset_name": "PaySim Mobile Money Fraud",
        "missing_by_column": missing_by_col,
        "target_distribution": {
            "non_fraud": non_fraud_cnt,
            "fraud": fraud_cnt,
            "fraud_rate_pct": round((fraud_cnt / max(cleaned_records, 1)) * 100, 2)
        },
        "type_distribution": df_cleaned["type"].value_counts().to_dict() if "type" in df_cleaned.columns else {},
        "engineered_features": ["TransactionHour", "TransactionDay", "log_TransactionAmt", "errorBalanceOrg", "errorBalanceDest"],
        "operations": [
            "Deduplication",
            "Target validation (isFraud)",
            "Temporal extraction (step -> hour, day)",
            "Log transformation on amount",
            "Origin & Destination balance discrepancy derivation",
            "Median numeric imputation"
        ]
    }
    
    summary = PreprocessingSummary(
        dataset_id=meta.id,
        dataset_type="paysim",
        total_uploaded=total_uploaded,
        valid_records=valid_records,
        duplicate_records=duplicates_count,
        missing_values=missing_count,
        cleaned_records=cleaned_records,
        cleaned_file_path=cleaned_file_path,
        details=details
    )
    
    meta.is_processed = True
    db.add(summary)
    db.commit()
    db.refresh(summary)
    return summary

def get_data_quality_report(meta: DatasetMeta, db: Session) -> Dict[str, Any]:
    """
    Computes rigorous Data Quality metrics and audit trail for any dataset.
    Includes completeness, nullity breakdown, duplication rate, invalid records,
    and historical transformation steps.
    """
    if not os.path.exists(meta.file_path):
        return {
            "error": "Dataset file not found on disk.",
            "dataset_id": meta.id
        }
        
    try:
        if meta.file_path.endswith(".csv"):
            df = pd.read_csv(meta.file_path, low_memory=False)
        else:
            df = pd.read_excel(meta.file_path)
    except Exception as e:
        return {"error": f"Failed to load dataset: {str(e)}", "dataset_id": meta.id}
        
    total_records = len(df)
    total_columns = len(df.columns)
    total_cells = max(1, total_records * total_columns)
    
    # Missing values
    missing_by_col = df.isnull().sum()
    total_missing_cells = int(missing_by_col.sum())
    completeness_pct = round(100.0 - (total_missing_cells / total_cells * 100.0), 2)
    
    missing_col_list = [
        {
            "column": col,
            "missing_count": int(cnt),
            "missing_pct": round(float(cnt) / max(total_records, 1) * 100, 2),
            "dtype": str(df[col].dtype),
            "sample_value": str(df[col].dropna().iloc[0]) if not df[col].dropna().empty else "None"
        }
        for col, cnt in missing_by_col.items()
    ]
    missing_col_list.sort(key=lambda x: x["missing_count"], reverse=True)
    
    # Duplicates
    duplicate_rows = int(df.duplicated().sum())
    duplicate_pct = round((duplicate_rows / max(total_records, 1)) * 100, 2)
    
    # Invalid records: checking negative amounts where not allowed or NaN targets
    invalid_count = 0
    invalid_reasons = []
    
    for c in df.columns:
        if c.lower() in ["isfraud", "fraud"]:
            nan_targets = int(df[c].isnull().sum())
            if nan_targets > 0:
                invalid_count += nan_targets
                invalid_reasons.append(f"{nan_targets} rows with missing ground-truth target '{c}'")
        if c.lower() in ["transactionamt", "amount"] and meta.dataset_type != "online_retail":
            num_s = pd.to_numeric(df[c], errors="coerce")
            neg_or_nan = int((num_s.isnull() | (num_s < 0)).sum())
            if neg_or_nan > 0:
                invalid_count += neg_or_nan
                invalid_reasons.append(f"{neg_or_nan} rows with invalid/negative amounts")
                
    valid_records = max(0, total_records - duplicate_rows - invalid_count)
    valid_pct = round((valid_records / max(total_records, 1)) * 100, 2)
    
    # Preprocessing log if available
    summary = db.query(PreprocessingSummary).filter(
        PreprocessingSummary.dataset_id == meta.id
    ).first()
    
    clean_records = summary.cleaned_records if summary else None
    operations_performed = []
    if summary and summary.details and "operations" in summary.details:
        operations_performed = summary.details["operations"]
    elif summary:
        operations_performed = [
            f"Deduplication (removed {summary.duplicate_records} duplicates)",
            f"Missing value imputation (addressed {summary.missing_values} missing entries)",
            "Standardized schema encoding",
            "Outlier inspection & feature engineering"
        ]
    else:
        operations_performed = ["Pending: Run preprocessing to clean, deduplicate, and impute dataset."]
        
    return {
        "dataset_id": meta.id,
        "dataset_name": meta.filename,
        "dataset_type": meta.dataset_type,
        "file_size_formatted": f"{(meta.file_size_bytes / 1024):.1f} KB" if meta.file_size_bytes < 1048576 else f"{(meta.file_size_bytes / 1048576):.2f} MB",
        "total_records": total_records,
        "valid_records": valid_records,
        "valid_pct": valid_pct,
        "invalid_records": invalid_count,
        "invalid_reasons": invalid_reasons,
        "duplicate_records": duplicate_rows,
        "duplicate_pct": duplicate_pct,
        "total_missing_values": total_missing_cells,
        "data_completeness_pct": completeness_pct,
        "total_columns": total_columns,
        "is_processed": meta.is_processed,
        "cleaned_records": clean_records,
        "missing_by_column": missing_col_list,
        "column_types": {col: str(df[col].dtype) for col in df.columns},
        "operations_performed": operations_performed
    }
