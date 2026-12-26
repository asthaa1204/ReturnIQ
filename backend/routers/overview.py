import os
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import Dict, Any, List, Optional
import pandas as pd
import numpy as np

from ..database import get_db
from ..models import DatasetMeta, PreprocessingSummary, FraudModelResult
from ..services.return_service import ReturnService
from ..services.customer_service import CustomerService
from ..services.pattern_service import PatternService

router = APIRouter(prefix="/api/overview", tags=["Overview Dashboard"])

@router.get("/dashboard")
def get_overview_dashboard(db: Session = Depends(get_db)):
    """
    Returns exact data for the 7 Graph Analyses specified in the requirements:
    Graph 1: Fraud vs Non-Fraud Transactions (Bar/Pie chart)
    Graph 2: Fraud Transactions Over Time (Line chart)
    Graph 3: Return and Cancellation Trends (Line chart)
    Graph 4: Top Products by Return/Cancellation Indicators (Horizontal Bar)
    Graph 5: Country-wise Transaction Analysis (Bar chart)
    Graph 6: Customer Segmentation (Pie/Doughnut chart)
    Graph 7: Association Rule Analysis (Chart/Table)
    """
    fraud_summary = db.query(PreprocessingSummary).filter(
        PreprocessingSummary.dataset_type == "ieee_fraud"
    ).order_by(PreprocessingSummary.created_at.desc()).first()
    
    retail_summary = db.query(PreprocessingSummary).filter(
        PreprocessingSummary.dataset_type == "online_retail"
    ).order_by(PreprocessingSummary.created_at.desc()).first()
    
    has_ieee_fraud = fraud_summary is not None and fraud_summary.cleaned_file_path and os.path.exists(fraud_summary.cleaned_file_path)
    has_online_retail = retail_summary is not None and retail_summary.cleaned_file_path and os.path.exists(retail_summary.cleaned_file_path)
    
    # KPI metrics initialization
    kpis = {
        "total_ieee_transactions": 0,
        "fraud_transactions_count": 0,
        "fraud_rate_pct": 0.0,
        "total_retail_transactions": 0,
        "total_cancellation_invoices": 0,
        "total_negative_qty_events": 0,
        "unique_retail_customers": 0,
        "retail_revenue": 0.0,
        "total_products_analysed": 0
    }
    
    # ------------------ GRAPH 1 & 2: IEEE-CIS FRAUD ------------------
    graph1_fraud_distribution = []
    graph2_fraud_over_time = []
    graph3_category_fraud = []
    
    if has_ieee_fraud:
        df_fraud = pd.read_csv(fraud_summary.cleaned_file_path)
        target_col = [c for c in df_fraud.columns if c.lower() == "isfraud"][0]
        
        non_fraud_cnt = int((df_fraud[target_col] == 0).sum())
        fraud_cnt = int((df_fraud[target_col] == 1).sum())
        total_cnt = non_fraud_cnt + fraud_cnt
        
        kpis["total_ieee_transactions"] = total_cnt
        kpis["fraud_transactions_count"] = fraud_cnt
        kpis["fraud_rate_pct"] = round((fraud_cnt / max(total_cnt, 1)) * 100, 2)
        
        graph1_fraud_distribution = [
            {"name": "Legitimate (Non-Fraud)", "value": non_fraud_cnt, "percentage": round((non_fraud_cnt / total_cnt) * 100, 1)},
            {"name": "Fraudulent", "value": fraud_cnt, "percentage": round((fraud_cnt / total_cnt) * 100, 1)}
        ]
        
        # Fraud Over Time
        # TransactionDT is seconds; we can bin by day (86400 sec) or use TransactionHour
        dt_col = [c for c in df_fraud.columns if c.lower() in ["transactiondt", "timestamp"] or c == "TransactionDT"]
        if dt_col:
            dt_name = dt_col[0]
            # Convert seconds to days relative to min
            min_sec = df_fraud[dt_name].min()
            df_fraud["DayIndex"] = ((df_fraud[dt_name] - min_sec) // 86400).astype(int)
            
            # Aggregate by 3-day or 5-day intervals if dataset is long
            max_day = df_fraud["DayIndex"].max()
            bin_size = max(1, max_day // 20)
            df_fraud["TimeBin"] = (df_fraud["DayIndex"] // bin_size) * bin_size
            
            time_grp = df_fraud.groupby("TimeBin").agg(
                total_transactions=(target_col, "count"),
                fraud_count=(target_col, "sum")
            ).reset_index().sort_values("TimeBin")
            
            for _, r in time_grp.iterrows():
                f_count = int(r["fraud_count"])
                t_count = int(r["total_transactions"])
                graph2_fraud_over_time.append({
                    "time_label": f"Day {int(r['TimeBin'])}",
                    "fraud_count": f_count,
                    "total_transactions": t_count,
                    "fraud_rate_pct": round((f_count / max(t_count, 1)) * 100, 2)
                })
        else:
            # Fallback to TransactionHour
            hour_grp = df_fraud.groupby("TransactionHour").agg(
                total_transactions=(target_col, "count"),
                fraud_count=(target_col, "sum")
            ).reset_index().sort_values("TransactionHour")
            for _, r in hour_grp.iterrows():
                f_count = int(r["fraud_count"])
                t_count = int(r["total_transactions"])
                graph2_fraud_over_time.append({
                    "time_label": f"{int(r['TransactionHour'])}:00",
                    "fraud_count": f_count,
                    "total_transactions": t_count,
                    "fraud_rate_pct": round((f_count / max(t_count, 1)) * 100, 2)
                })

        # Category Breakdown (e.g. ProductCD)
        cat_cols = [c for c in df_fraud.columns if c.lower() in ["productcd", "category", "transaction_category"] or c == "ProductCD"]
        if cat_cols:
            cat_name = cat_cols[0]
            cat_grp = df_fraud.groupby(cat_name).agg(
                total_transactions=(target_col, "count"),
                fraud_count=(target_col, "sum")
            ).reset_index()
            cat_grp["fraud_rate_pct"] = np.round((cat_grp["fraud_count"] / cat_grp["total_transactions"].replace(0, 1)) * 100, 2)
            cat_grp = cat_grp.sort_values(by="total_transactions", ascending=False).head(8)
            for _, r in cat_grp.iterrows():
                graph3_category_fraud.append({
                    "category": f"Product {r[cat_name]}" if len(str(r[cat_name])) <= 2 else str(r[cat_name]),
                    "code": str(r[cat_name]),
                    "total_transactions": int(r["total_transactions"]),
                    "fraud_count": int(r["fraud_count"]),
                    "fraud_rate_pct": float(r["fraud_rate_pct"])
                })
                
    # ------------------ GRAPHS 3, 4, 5: RETURN & CANCELLATION ------------------
    graph3_return_trends = []
    graph4_top_products = []
    graph5_country_analysis = []
    
    if has_online_retail:
        return_data = ReturnService.get_analysis(retail_summary.cleaned_file_path)
        
        # Graph 3: Return and Cancellation Trends over time
        for m in return_data.get("monthly_trends", []):
            graph3_return_trends.append({
                "period": m.get("YearMonth"),
                "cancellation_invoices": m.get("cancellation_invoices", 0),
                "negative_qty_events": m.get("negative_qty_events", 0),
                "total_transactions": m.get("total_transactions", 0),
                "net_revenue": m.get("net_revenue", 0.0)
            })
            
        # Graph 4: Top Products by Return/Cancellation Indicators
        for p in return_data.get("top_products", [])[:8]:
            short_name = p.get("Description", "")[:26] + "..." if len(p.get("Description", "")) > 26 else p.get("Description", "")
            graph4_top_products.append({
                "product_name": short_name,
                "stock_code": p.get("StockCode"),
                "cancellations": p.get("cancellation_count", 0),
                "negative_qty_events": p.get("negative_qty_records", 0),
                "total_indicators": p.get("total_indicators", 0),
                "lost_amount": p.get("inferred_lost_amount", 0.0)
            })
            
        # Graph 5: Country-wise Transaction Analysis
        for c in return_data.get("country_analysis", [])[:8]:
            graph5_country_analysis.append({
                "country": c.get("Country"),
                "total_transactions": c.get("total_transactions", 0),
                "cancellations": c.get("cancellations", 0),
                "cancellation_rate_pct": c.get("cancellation_rate_pct", 0.0),
                "total_spend": c.get("total_spend", 0.0)
            })
            
        kpis["total_retail_transactions"] = return_data["summary"]["total_records"]
        kpis["total_cancellation_invoices"] = return_data["summary"]["cancellation_invoice_count"]
        kpis["total_negative_qty_events"] = return_data["summary"]["negative_qty_count"]
        kpis["retail_revenue"] = return_data["summary"]["total_gross_revenue"]
        try:
            df_ret_temp = pd.read_csv(retail_summary.cleaned_file_path, usecols=lambda c: c in ["StockCode", "Description"])
            if "StockCode" in df_ret_temp.columns:
                kpis["total_products_analysed"] = int(df_ret_temp["StockCode"].nunique())
            elif "Description" in df_ret_temp.columns:
                kpis["total_products_analysed"] = int(df_ret_temp["Description"].nunique())
        except Exception:
            kpis["total_products_analysed"] = len(return_data.get("top_products", []))

    # ------------------ GRAPH 6: CUSTOMER SEGMENTATION (RFM K-MEANS) ------------------
    graph6_customer_segmentation = []
    if has_online_retail:
        try:
            cust_data = CustomerService.get_rfm_segmentation(retail_summary.cleaned_file_path, n_clusters=4)
            for seg in cust_data.get("segments", []):
                graph6_customer_segmentation.append({
                    "segment_name": seg.get("segment_name"),
                    "customer_count": seg.get("customer_count"),
                    "percentage": seg.get("percentage"),
                    "avg_recency": seg.get("avg_recency_days"),
                    "avg_frequency": seg.get("avg_frequency_orders"),
                    "avg_monetary": seg.get("avg_monetary_spend")
                })
            kpis["unique_retail_customers"] = cust_data["summary"]["total_unique_customers"]
        except Exception:
            pass

    # ------------------ GRAPH 7: ASSOCIATION RULE ANALYSIS ------------------
    graph7_association_rules = []
    if has_online_retail:
        try:
            pattern_data = PatternService.get_association_rules(
                retail_summary.cleaned_file_path,
                algorithm="fpgrowth",
                min_support=0.012,
                min_confidence=0.15,
                max_rules=7
            )
            graph7_association_rules = pattern_data.get("chart_data", [])
        except Exception:
            pass

    return {
        "status": {
            "has_ieee_fraud": has_ieee_fraud,
            "has_online_retail": has_online_retail,
            "fraud_dataset_name": fraud_summary.dataset_type if fraud_summary else None,
            "retail_dataset_name": retail_summary.dataset_type if retail_summary else None
        },
        "kpis": kpis,
        "graphs": {
            "graph1_fraud_distribution": graph1_fraud_distribution,
            "graph2_fraud_over_time": graph2_fraud_over_time,
            "graph3_category_fraud": graph3_category_fraud,
            "graph3_return_trends": graph3_return_trends,
            "graph4_top_products": graph4_top_products,
            "graph5_country_analysis": graph5_country_analysis,
            "graph6_customer_segmentation": graph6_customer_segmentation,
            "graph7_association_rules": graph7_association_rules
        }
    }

@router.get("/transactions")
def list_transactions(
    dataset_type: str = Query("online_retail"),
    dataset_id: Optional[int] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(25, ge=5, le=100),
    search: Optional[str] = None,
    filter_type: Optional[str] = None,
    db: Session = Depends(get_db)
):
    summary = None
    if dataset_id:
        summary = db.query(PreprocessingSummary).filter(
            PreprocessingSummary.dataset_id == dataset_id
        ).first()
        if summary:
            dataset_type = summary.dataset_type
            
    if not summary:
        summary = db.query(PreprocessingSummary).filter(
            PreprocessingSummary.dataset_type == dataset_type
        ).order_by(PreprocessingSummary.created_at.desc()).first()
    
    if not summary or not summary.cleaned_file_path or not os.path.exists(summary.cleaned_file_path):
        return {"total": 0, "page": page, "page_size": page_size, "records": []}
        
    df = pd.read_csv(summary.cleaned_file_path, low_memory=False)
    
    if search:
        search_lower = search.lower()
        mask = df.astype(str).apply(lambda row: row.str.lower().str.contains(search_lower).any(), axis=1)
        df = df[mask]
        
    if filter_type:
        if dataset_type == "online_retail":
            if filter_type == "cancellation" and "is_cancellation" in df.columns:
                df = df[df["is_cancellation"] == True]
            elif filter_type == "negative_qty" and "is_negative_qty" in df.columns:
                df = df[df["is_negative_qty"] == True]
            elif filter_type == "standard" and "indicator_type" in df.columns:
                df = df[df["indicator_type"] == "Standard Purchase"]
        elif dataset_type == "ieee_fraud":
            target_col = [c for c in df.columns if c.lower() == "isfraud"][0]
            if filter_type == "fraud":
                df = df[df[target_col] == 1]
            elif filter_type == "normal":
                df = df[df[target_col] == 0]
                
    total_records = len(df)
    start_idx = (page - 1) * page_size
    end_idx = start_idx + page_size
    
    page_df = df.iloc[start_idx:end_idx].fillna("").to_dict(orient="records")
    
    return {
        "total": total_records,
        "page": page,
        "page_size": page_size,
        "columns": df.columns.tolist()[:12],
        "records": page_df
    }
