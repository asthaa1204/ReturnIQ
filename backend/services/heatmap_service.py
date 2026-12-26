import os
import numpy as np
import pandas as pd
from typing import Dict, Any, List, Optional
from sqlalchemy.orm import Session
from ..models import DatasetMeta, PreprocessingSummary

class HeatmapService:
    @classmethod
    def get_pattern_analysis(cls, dataset_id: Optional[int], dataset_type: Optional[str], db: Session) -> Dict[str, Any]:
        """
        Computes multi-dimensional pattern analysis:
        1. 7x24 Hour vs Day Heatmap Matrix
        2. Category-wise distribution & fraud rates
        3. Country-wise geographic distribution (or explicit unavailable flag if no country column)
        """
        summary = None
        if dataset_id:
            summary = db.query(PreprocessingSummary).filter(PreprocessingSummary.dataset_id == dataset_id).first()
            if not summary:
                meta = db.query(DatasetMeta).filter(DatasetMeta.id == dataset_id).first()
                if meta:
                    dataset_type = meta.dataset_type
                    
        if not summary and dataset_type:
            summary = db.query(PreprocessingSummary).filter(
                PreprocessingSummary.dataset_type == dataset_type
            ).order_by(PreprocessingSummary.created_at.desc()).first()
            
        if not summary or not summary.cleaned_file_path or not os.path.exists(summary.cleaned_file_path):
            return {
                "available": False,
                "message": "Dataset must be preprocessed first to compute fraud pattern heatmaps.",
                "dataset_type": dataset_type or "unknown",
                "hour_day_matrix": [],
                "category_analysis": [],
                "country_analysis": [],
                "country_available": False
            }
            
        df = pd.read_csv(summary.cleaned_file_path, low_memory=False)
        dtype = summary.dataset_type
        
        # Check target fraud column
        target_col = None
        for c in df.columns:
            if c.lower() in ["isfraud", "fraud"]:
                target_col = c
                break
                
        has_fraud_label = target_col is not None
        
        # 1. Hour vs Day matrix (7 days x 24 hours)
        # Check hour & day columns
        hour_col = None
        day_col = None
        for c in df.columns:
            if c.lower() in ["transactionhour", "hour"]:
                hour_col = c
            if c.lower() in ["transactionday", "day", "dayindex"]:
                day_col = c
                
        hour_day_matrix = []
        days_labels = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]
        
        if hour_col:
            df[hour_col] = pd.to_numeric(df[hour_col], errors="coerce").fillna(0).astype(int) % 24
            if day_col:
                df[day_col] = pd.to_numeric(df[day_col], errors="coerce").fillna(0).astype(int) % 7
            else:
                df["synthetic_day"] = (df.index // max(1, len(df) // 7)) % 7
                day_col = "synthetic_day"
                
            grouped = df.groupby([day_col, hour_col])
            
            # Aggregate stats
            cell_stats = {}
            max_count = 1
            max_fraud_rate = 0.0
            
            for (d, h), sub in grouped:
                cnt = len(sub)
                f_cnt = int(sub[target_col].sum()) if has_fraud_label else 0
                f_rate = round((f_cnt / max(1, cnt)) * 100, 2)
                cell_stats[(int(d), int(h))] = {
                    "total_transactions": cnt,
                    "fraud_transactions": f_cnt,
                    "fraud_rate_pct": f_rate
                }
                if cnt > max_count:
                    max_count = cnt
                if f_rate > max_fraud_rate:
                    max_fraud_rate = f_rate
                    
            for day_idx in range(7):
                for hour_idx in range(24):
                    stats = cell_stats.get((day_idx, hour_idx), {
                        "total_transactions": 0,
                        "fraud_transactions": 0,
                        "fraud_rate_pct": 0.0
                    })
                    norm_intensity = round(stats["total_transactions"] / max(1, max_count), 3)
                    fraud_intensity = round(stats["fraud_rate_pct"] / max(0.01, max_fraud_rate), 3) if max_fraud_rate > 0 else 0.0
                    
                    hour_day_matrix.append({
                        "day": day_idx,
                        "day_name": days_labels[day_idx],
                        "hour": hour_idx,
                        "hour_label": f"{hour_idx:02d}:00",
                        "total_transactions": stats["total_transactions"],
                        "fraud_transactions": stats["fraud_transactions"],
                        "fraud_rate_pct": stats["fraud_rate_pct"],
                        "activity_intensity": norm_intensity,
                        "risk_intensity": fraud_intensity
                    })
                    
        # 2. Category-wise analysis
        cat_col = None
        for c in df.columns:
            if c.lower() in ["productcd", "type", "category", "product_category"]:
                cat_col = c
                break
                
        category_analysis = []
        if cat_col:
            cat_grouped = df.groupby(cat_col)
            for c_name, sub in cat_grouped:
                cnt = len(sub)
                f_cnt = int(sub[target_col].sum()) if has_fraud_label else 0
                f_rate = round((f_cnt / max(1, cnt)) * 100, 2)
                amt_sum = round(float(sub["TransactionAmt"].sum()), 2) if "TransactionAmt" in sub.columns else (
                    round(float(sub["amount"].sum()), 2) if "amount" in sub.columns else 0.0
                )
                category_analysis.append({
                    "category": str(c_name),
                    "total_transactions": cnt,
                    "fraud_transactions": f_cnt,
                    "fraud_rate_pct": f_rate,
                    "total_amount": amt_sum
                })
            category_analysis.sort(key=lambda x: x["fraud_transactions"] if has_fraud_label else x["total_transactions"], reverse=True)
            
        # 3. Country-wise analysis
        country_col = None
        for c in df.columns:
            if c.lower() in ["country", "nation", "country_code", "addr2"]:
                country_col = c
                break
                
        country_analysis = []
        country_available = country_col is not None and not df[country_col].dropna().empty
        
        if country_available:
            ctry_grouped = df.groupby(country_col)
            for c_name, sub in ctry_grouped:
                # Filter out unspecified
                if str(c_name).strip() in ["", "nan", "None", "Unspecified"]:
                    continue
                cnt = len(sub)
                f_cnt = int(sub[target_col].sum()) if has_fraud_label else 0
                # In retail, cancellations serve as return indicators
                ret_cnt = int(sub["is_cancellation"].sum()) if "is_cancellation" in sub.columns else 0
                f_rate = round((f_cnt / max(1, cnt)) * 100, 2)
                country_analysis.append({
                    "country": str(c_name),
                    "total_transactions": cnt,
                    "fraud_transactions": f_cnt,
                    "return_indicators": ret_cnt,
                    "fraud_rate_pct": f_rate
                })
            country_analysis.sort(key=lambda x: x["total_transactions"], reverse=True)
            country_analysis = country_analysis[:15]
            
        return {
            "available": True,
            "dataset_name": summary.dataset_type,
            "has_fraud_label": has_fraud_label,
            "total_records_analyzed": len(df),
            "hour_day_matrix": hour_day_matrix,
            "category_analysis": category_analysis,
            "category_field": cat_col,
            "country_available": country_available,
            "country_field": country_col,
            "country_analysis": country_analysis,
            "summary_insights": {
                "peak_transaction_hour": max(hour_day_matrix, key=lambda x: x["total_transactions"])["hour_label"] if hour_day_matrix else "N/A",
                "peak_risk_hour": max(hour_day_matrix, key=lambda x: x["fraud_rate_pct"])["hour_label"] if hour_day_matrix and has_fraud_label else "N/A",
                "peak_category": category_analysis[0]["category"] if category_analysis else "N/A"
            }
        }