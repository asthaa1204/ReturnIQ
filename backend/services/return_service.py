import os
import pandas as pd
import numpy as np
from typing import Dict, Any, List

class ReturnService:
    @staticmethod
    def get_analysis(file_path: str) -> Dict[str, Any]:
        df = pd.read_csv(file_path, low_memory=False)
        
        # Ensure indicator columns exist
        if "is_cancellation" not in df.columns:
            df["is_cancellation"] = df["Invoice"].astype(str).str.upper().str.startswith("C")
        if "is_negative_qty" not in df.columns:
            df["Quantity"] = pd.to_numeric(df["Quantity"], errors="coerce").fillna(0)
            df["is_negative_qty"] = df["Quantity"] < 0
        if "TotalAmount" not in df.columns and "Price" in df.columns:
            df["TotalAmount"] = df["Quantity"] * pd.to_numeric(df["Price"], errors="coerce").fillna(0.0)
            
        total_records = len(df)
        total_invoices = df["Invoice"].nunique()
        
        # Breakdown of transaction records
        cancellation_mask = df["is_cancellation"] == True
        negative_qty_mask = df["is_negative_qty"] == True
        
        cancellations_with_neg = df[cancellation_mask & negative_qty_mask]
        cancellations_only = df[cancellation_mask & ~negative_qty_mask]
        negative_qty_without_c = df[~cancellation_mask & negative_qty_mask]
        standard_purchases = df[~cancellation_mask & ~negative_qty_mask]
        
        cancellation_invoice_count = len(cancellations_with_neg) + len(cancellations_only)
        negative_qty_count = len(cancellations_with_neg) + len(negative_qty_without_c)
        
        # KPI statistics
        total_gross_revenue = round(float(standard_purchases["TotalAmount"].sum()), 2)
        total_inferred_deductions = round(float(abs(df[df["TotalAmount"] < 0]["TotalAmount"].sum())), 2)
        
        # 1. Product-level negative indicators (Top products by negative quantity / cancellation records)
        # Group by Description/StockCode for records with negative qty or cancellation
        problematic_records = df[cancellation_mask | negative_qty_mask].copy()
        
        top_products = []
        if not problematic_records.empty and "Description" in problematic_records.columns:
            prod_summary = problematic_records.groupby(["StockCode", "Description"]).agg(
                cancellation_count=("is_cancellation", "sum"),
                negative_qty_records=("is_negative_qty", "sum"),
                total_negative_units=("Quantity", lambda x: int(abs(x[x < 0].sum()))),
                inferred_lost_amount=("TotalAmount", lambda x: round(float(abs(x[x < 0].sum())), 2))
            ).reset_index()
            
            prod_summary["total_indicators"] = prod_summary["cancellation_count"] + prod_summary["negative_qty_records"]
            prod_summary = prod_summary.sort_values(by="total_indicators", ascending=False).head(15)
            
            top_products = prod_summary.to_dict(orient="records")
            
        # 2. Monthly / Temporal Trends
        monthly_trends = []
        if "InvoiceDate" in df.columns:
            df["InvoiceDate"] = pd.to_datetime(df["InvoiceDate"], errors="coerce")
            df["YearMonth"] = df["InvoiceDate"].dt.strftime("%Y-%m")
            
            grouped = df.groupby("YearMonth").agg(
                total_transactions=("Invoice", "count"),
                cancellation_invoices=("is_cancellation", "sum"),
                negative_qty_events=("is_negative_qty", "sum"),
                net_revenue=("TotalAmount", lambda x: round(float(x.sum()), 2))
            ).reset_index().dropna()
            
            # Filter valid year-months
            grouped = grouped[grouped["YearMonth"].str.len() == 7].sort_values("YearMonth")
            monthly_trends = grouped.to_dict(orient="records")
            
        # 3. Country-wise return/cancellation rate
        country_analysis = []
        if "Country" in df.columns:
            country_grp = df.groupby("Country").agg(
                total_transactions=("Invoice", "count"),
                cancellations=("is_cancellation", "sum"),
                negative_quantities=("is_negative_qty", "sum"),
                total_spend=("TotalAmount", lambda x: round(float(x[x > 0].sum()), 2))
            ).reset_index()
            
            country_grp["cancellation_rate_pct"] = np.round(
                (country_grp["cancellations"] / country_grp["total_transactions"]) * 100, 2
            )
            country_grp = country_grp.sort_values(by="total_transactions", ascending=False).head(10)
            country_analysis = country_grp.to_dict(orient="records")
            
        # 4. Reason / Indicator Classification distribution
        indicator_breakdown = [
            {
                "name": "Standard Purchases",
                "count": len(standard_purchases),
                "description": "Positive quantity, verified valid order checkout"
            },
            {
                "name": "Cancellation Invoices ('C')",
                "count": len(cancellations_with_neg) + len(cancellations_only),
                "description": "Explicit customer cancellation order indicated by 'C' prefix"
            },
            {
                "name": "Negative Adjustments (No 'C')",
                "count": len(negative_qty_without_c),
                "description": "Negative quantity without 'C' prefix (e.g. damaged stock, manual audit deduction)"
            }
        ]
        
        return {
            "summary": {
                "total_records": total_records,
                "total_invoices": total_invoices,
                "total_gross_revenue": total_gross_revenue,
                "total_inferred_deductions": total_inferred_deductions,
                "cancellation_invoice_count": int(cancellation_invoice_count),
                "negative_qty_count": int(negative_qty_count),
                "cancellation_rate_pct": round((cancellation_invoice_count / max(total_records, 1)) * 100, 2),
                "negative_qty_rate_pct": round((negative_qty_count / max(total_records, 1)) * 100, 2),
                "verified_return_caveat": "Negative quantities and 'C' invoices are operational indicators. They are analyzed distinctly from confirmed returns and are never automatically classified as fraud."
            },
            "indicator_breakdown": indicator_breakdown,
            "top_products": top_products,
            "monthly_trends": monthly_trends,
            "country_analysis": country_analysis
        }
