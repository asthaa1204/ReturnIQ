import os
import shutil
import datetime
import numpy as np
import pandas as pd
from typing import Dict, Any, List, Optional
from sqlalchemy.orm import Session
from ..models import DatasetMeta
from ..database import DATA_DIR

RAW_DIR = os.path.join(DATA_DIR, "raw")
CLEANED_DIR = os.path.join(DATA_DIR, "cleaned")
os.makedirs(RAW_DIR, exist_ok=True)
os.makedirs(CLEANED_DIR, exist_ok=True)

def detect_dataset_type(df: pd.DataFrame) -> str:
    cols = [str(c).lower().strip() for c in df.columns]
    
    # Check for PaySim Mobile Money Fraud indicators
    if ("step" in cols or "nameorig" in cols) and ("oldbalanceorg" in cols or "newbalanceorig" in cols or "namedest" in cols):
        return "paysim"
    if "type" in cols and ("amount" in cols or "amt" in cols) and ("oldbalanceorg" in cols or "isflaggedfraud" in cols):
        return "paysim"
        
    # Check for IEEE-CIS Fraud Detection indicators
    if "isfraud" in cols or ("transactionid" in cols and "transactionamt" in cols):
        return "ieee_fraud"
        
    # Check for Online Retail II indicators
    if ("invoice" in cols or "invoiceno" in cols) and ("stockcode" in cols or "description" in cols or "quantity" in cols):
        return "online_retail"
        
    # Fallback checks
    if any("fraud" in c for c in cols):
        return "ieee_fraud"
    if any("price" in c or "retail" in c or "customer" in c for c in cols):
        return "online_retail"
        
    return "custom"

def save_uploaded_dataset(file_obj, filename: str, db: Session) -> DatasetMeta:
    file_path = os.path.join(RAW_DIR, filename)
    
    # Avoid truncating if source and destination are the same file
    src_path = getattr(file_obj, "name", None)
    if not (src_path and os.path.abspath(src_path) == os.path.abspath(file_path)):
        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(file_obj, buffer)
        
    file_size = os.path.getsize(file_path)
    
    # Read first chunk or entire file depending on extension
    if filename.endswith(".csv"):
        df_sample = pd.read_csv(file_path, nrows=500)
        # Count total rows safely
        total_rows = sum(1 for _ in open(file_path, "r", encoding="utf-8", errors="ignore")) - 1
    elif filename.endswith((".xlsx", ".xls")):
        df_sample = pd.read_excel(file_path, nrows=500)
        df_full = pd.read_excel(file_path)
        total_rows = len(df_full)
    else:
        raise ValueError("Unsupported file format. Please upload CSV or Excel (.xlsx, .xls) files.")
        
    dataset_type = detect_dataset_type(df_sample)
    columns_info = [{"name": str(c), "type": str(df_sample[c].dtype)} for c in df_sample.columns]
    
    # Check if a record already exists with same filename
    meta = db.query(DatasetMeta).filter(DatasetMeta.filename == filename).first()
    if not meta:
        meta = DatasetMeta(
            dataset_type=dataset_type,
            filename=filename,
            file_path=file_path,
            file_size_bytes=file_size,
            total_records=max(total_rows, 0),
            uploaded_at=datetime.datetime.now(datetime.timezone.utc),
            is_processed=False,
            columns_info=columns_info
        )
        db.add(meta)
    else:
        meta.dataset_type = dataset_type
        meta.file_path = file_path
        meta.file_size_bytes = file_size
        meta.total_records = max(total_rows, 0)
        meta.uploaded_at = datetime.datetime.now(datetime.timezone.utc)
        meta.is_processed = False
        meta.columns_info = columns_info
        
    db.commit()
    db.refresh(meta)
    return meta

def generate_sample_ieee_fraud(n_samples: int = 4000) -> str:
    """
    Generates a realistic sample dataset strictly adhering to IEEE-CIS Fraud Detection schema.
    Includes TransactionID, isFraud (target), TransactionDT, TransactionAmt, ProductCD,
    card1-card6, P_emaildomain, C1-C4, V1-V5.
    """
    np.random.seed(42)
    transaction_ids = np.arange(2987000, 2987000 + n_samples)
    
    # Fraud rate ~3.5%
    is_fraud = np.random.choice([0, 1], size=n_samples, p=[0.965, 0.035])
    
    # TransactionDT (seconds starting from 86400)
    transaction_dt = np.sort(np.random.randint(86400, 86400 * 90, size=n_samples))
    
    # TransactionAmt: standard e-commerce values, with fraud having higher variance/amounts
    base_amt = np.random.lognormal(mean=3.8, sigma=0.9, size=n_samples)
    base_amt = np.where(is_fraud == 1, base_amt * np.random.uniform(1.2, 2.5, size=n_samples), base_amt)
    transaction_amt = np.round(np.clip(base_amt, 5.0, 3500.0), 2)
    
    product_cds = np.random.choice(['W', 'C', 'R', 'H', 'S'], size=n_samples, p=[0.70, 0.15, 0.07, 0.05, 0.03])
    
    # Card information
    card1 = np.random.randint(1000, 18000, size=n_samples)
    card2 = np.random.choice([np.nan, 111.0, 174.0, 321.0, 490.0, 555.0], size=n_samples, p=[0.05, 0.2, 0.2, 0.2, 0.2, 0.15])
    card4 = np.random.choice(['visa', 'mastercard', 'american express', 'discover'], size=n_samples, p=[0.65, 0.28, 0.05, 0.02])
    card6 = np.random.choice(['debit', 'credit'], size=n_samples, p=[0.75, 0.25])
    
    email_domains = np.random.choice(
        ['gmail.com', 'yahoo.com', 'hotmail.com', 'anonymous.com', 'outlook.com', 'aol.com', np.nan],
        size=n_samples,
        p=[0.42, 0.22, 0.14, 0.08, 0.06, 0.03, 0.05]
    )
    
    # Counts C1-C4 (frequency features)
    c1 = np.random.poisson(lam=1.5, size=n_samples)
    c2 = np.random.poisson(lam=1.2, size=n_samples)
    c1 = np.where(is_fraud == 1, c1 + np.random.poisson(lam=3.0, size=n_samples), c1)
    
    # Vesta engineered features V1-V5
    v1 = np.random.choice([0.0, 1.0, np.nan], size=n_samples, p=[0.2, 0.7, 0.1])
    v2 = np.random.choice([0.0, 1.0, 2.0, np.nan], size=n_samples, p=[0.2, 0.6, 0.1, 0.1])
    v3 = np.random.normal(loc=1.0, scale=0.5, size=n_samples)
    v4 = np.random.normal(loc=0.0, scale=1.0, size=n_samples)
    
    df = pd.DataFrame({
        "TransactionID": transaction_ids,
        "isFraud": is_fraud,
        "TransactionDT": transaction_dt,
        "TransactionAmt": transaction_amt,
        "ProductCD": product_cds,
        "card1": card1,
        "card2": card2,
        "card4": card4,
        "card6": card6,
        "P_emaildomain": email_domains,
        "C1": c1,
        "C2": c2,
        "V1": v1,
        "V2": v2,
        "V3": np.round(v3, 2),
        "V4": np.round(v4, 2)
    })
    
    file_path = os.path.join(RAW_DIR, "sample_ieee_fraud.csv")
    df.to_csv(file_path, index=False)
    return file_path

def generate_sample_online_retail(n_samples: int = 5000) -> str:
    """
    Generates a realistic sample dataset strictly adhering to UCI Online Retail II schema.
    Invoice, StockCode, Description, Quantity, InvoiceDate, Price, Customer ID, Country.
    Includes negative quantities and 'C' cancellation invoice indicators.
    """
    np.random.seed(42)
    
    products = [
        ("85123A", "WHITE HANGING HEART T-LIGHT HOLDER", 2.55),
        ("71053", "WHITE METAL LANTERN", 3.39),
        ("84406B", "CREAM CUPID HEARTS COAT HANGER", 2.75),
        ("84029G", "KNITTED UNION FLAG HOT WATER BOTTLE", 3.39),
        ("84029E", "RED WOOLLY HOTTIE WHITE HEART.", 3.39),
        ("22752", "SET 7 BABUSHKA NESTING BOXES", 7.65),
        ("21730", "GLASS STAR FROSTED T-LIGHT HOLDER", 4.25),
        ("22632", "HAND WARMER RED RETROSPOT", 1.85),
        ("22633", "HAND WARMER UNION JACK", 1.85),
        ("22138", "BAKING SET 9 PIECE RETROSPOT", 4.95),
        ("22139", "RETROSPOT TEA SET CERAMIC 11 PC", 4.95),
        ("84879", "ASSORTED COLOUR BIRD ORNAMENT", 1.69),
        ("20725", "LUNCH BAG RED RETROSPOT", 1.65),
        ("20727", "LUNCH BAG BLACK SKULL.", 1.65),
        ("20728", "LUNCH BAG CARS BLUE", 1.65),
        ("22383", "LUNCH BAG SUKI  DESIGN", 1.65),
        ("22384", "LUNCH BAG PINK POLKADOT", 1.65),
        ("22423", "REGENCY CAKESTAND 3 TIER", 10.95),
        ("22086", "PAPER CHAIN KIT 50'S CHRISTMAS", 2.55),
        ("POST", "POSTAGE", 18.00)
    ]
    
    countries = ['United Kingdom', 'Germany', 'France', 'EIRE', 'Spain', 'Netherlands', 'Belgium', 'Switzerland', 'Portugal', 'Australia']
    country_weights = [0.82, 0.05, 0.04, 0.03, 0.02, 0.015, 0.01, 0.005, 0.005, 0.005]
    
    # 300 unique customer IDs, plus ~15% guest transactions (NaN customer ID)
    customer_pool = [np.random.randint(12000, 18500) for _ in range(300)]
    
    records = []
    base_date = datetime.datetime(2009, 12, 1, 8, 30, 0)
    
    invoice_num = 489434
    
    for i in range(n_samples):
        # Time increment
        date_offset = datetime.timedelta(
            days=int(i / 15),
            hours=int((i % 15) * 0.7),
            minutes=int((i % 60) * 1.5)
        )
        invoice_date = base_date + date_offset
        
        prod_idx = np.random.randint(0, len(products))
        stock_code, desc, base_price = products[prod_idx]
        
        # Decide if this is a cancellation or negative return indicator
        # ~8% total return/cancellation indicators
        rand_val = np.random.random()
        
        if rand_val < 0.05:
            # Cancellation: Invoice has 'C' prefix, Quantity is negative
            inv_str = f"C{invoice_num}"
            qty = -int(np.random.choice([1, 2, 3, 5, 10, 12]))
            price = base_price
        elif rand_val < 0.08:
            # Negative quantity adjustment (e.g. inventory write-off or returned item without 'C' prefix)
            inv_str = str(invoice_num)
            qty = -int(np.random.choice([1, 2, 4, 6]))
            price = base_price
        else:
            # Normal purchase
            inv_str = str(invoice_num)
            qty = int(np.random.choice([1, 2, 3, 4, 6, 12, 24], p=[0.35, 0.25, 0.15, 0.10, 0.08, 0.05, 0.02]))
            price = round(base_price * np.random.uniform(0.95, 1.05), 2)
            
        # Customer ID (~15% null)
        if np.random.random() < 0.15:
            cust_id = np.nan
        else:
            cust_id = np.random.choice(customer_pool)
            
        country = np.random.choice(countries, p=country_weights)
        
        records.append({
            "Invoice": inv_str,
            "StockCode": stock_code,
            "Description": desc,
            "Quantity": qty,
            "InvoiceDate": invoice_date.strftime("%Y-%m-%d %H:%M:%S"),
            "Price": price,
            "Customer ID": cust_id,
            "Country": country
        })
        
        # Increment invoice number periodically so multiple items share an invoice
        if np.random.random() < 0.4:
            invoice_num += 1

    df = pd.DataFrame(records)
    file_path = os.path.join(RAW_DIR, "sample_online_retail_ii.csv")
    df.to_csv(file_path, index=False)
    return file_path

def generate_sample_paysim(n_samples: int = 4000) -> str:
    """
    Generates a realistic sample dataset strictly adhering to PaySim Mobile Money Fraud schema.
    Columns: step, type, amount, nameOrig, oldbalanceOrg, newbalanceOrig,
             nameDest, oldbalanceDest, newbalanceDest, isFraud, isFlaggedFraud
    """
    np.random.seed(42)
    
    types = ["CASH_OUT", "PAYMENT", "CASH_IN", "TRANSFER", "DEBIT"]
    type_weights = [0.35, 0.32, 0.18, 0.13, 0.02]
    
    selected_types = np.random.choice(types, size=n_samples, p=type_weights)
    
    # Steps: 1 step = 1 hour, simulate over 30 days (720 hours)
    steps = np.random.randint(1, 721, size=n_samples)
    
    records = []
    for i in range(n_samples):
        ttype = selected_types[i]
        step = int(steps[i])
        
        # In PaySim, fraud occurs almost exclusively in TRANSFER and CASH_OUT
        is_fraud = 0
        if ttype in ["TRANSFER", "CASH_OUT"]:
            # Fraud rate ~4.2% in these transaction types
            if np.random.random() < 0.042:
                is_fraud = 1
                
        if is_fraud == 1:
            # Typical mobile fraud pattern: drain account
            amount = round(float(np.random.uniform(50000, 750000)), 2)
            oldbalanceOrg = amount
            newbalanceOrig = 0.0
            oldbalanceDest = round(float(np.random.uniform(0, 100000)), 2)
            newbalanceDest = oldbalanceDest + amount if ttype == "TRANSFER" else 0.0
        else:
            if ttype == "PAYMENT":
                amount = round(float(np.random.exponential(scale=150) + 5), 2)
            elif ttype in ["CASH_OUT", "TRANSFER"]:
                amount = round(float(np.random.exponential(scale=2500) + 100), 2)
            else:
                amount = round(float(np.random.exponential(scale=800) + 50), 2)
                
            oldbalanceOrg = round(float(np.random.uniform(amount * 0.8, amount * 3.5) + 100), 2)
            if ttype in ["CASH_OUT", "TRANSFER", "PAYMENT", "DEBIT"]:
                newbalanceOrig = max(0.0, round(oldbalanceOrg - amount, 2))
            else: # CASH_IN
                newbalanceOrig = round(oldbalanceOrg + amount, 2)
                
            oldbalanceDest = round(float(np.random.uniform(0, 50000)), 2)
            newbalanceDest = round(oldbalanceDest + (amount if ttype != "PAYMENT" else 0.0), 2)
            
        is_flagged = 1 if (is_fraud == 1 and amount > 200000) else 0
        
        records.append({
            "step": step,
            "type": ttype,
            "amount": amount,
            "nameOrig": f"C{np.random.randint(1000000, 9999999)}",
            "oldbalanceOrg": oldbalanceOrg,
            "newbalanceOrig": newbalanceOrig,
            "nameDest": f"{'M' if ttype == 'PAYMENT' else 'C'}{np.random.randint(1000000, 9999999)}",
            "oldbalanceDest": oldbalanceDest,
            "newbalanceDest": newbalanceDest,
            "isFraud": is_fraud,
            "isFlaggedFraud": is_flagged
        })
        
    df = pd.DataFrame(records)
    file_path = os.path.join(RAW_DIR, "sample_paysim.csv")
    df.to_csv(file_path, index=False)
    return file_path
