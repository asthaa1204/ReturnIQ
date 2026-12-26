import os
import pandas as pd
import numpy as np
from typing import Dict, Any, List
from sklearn.cluster import KMeans
from sklearn.preprocessing import StandardScaler
from sklearn.decomposition import PCA

class CustomerService:
    @staticmethod
    def get_rfm_segmentation(file_path: str, n_clusters: int = 4) -> Dict[str, Any]:
        df = pd.read_csv(file_path, low_memory=False)
        
        # Check customer ID
        cust_col = None
        for c in df.columns:
            if c.lower() in ["customer id", "customerid", "customer"]:
                cust_col = c
                break
                
        if not cust_col:
            raise ValueError("Dataset does not contain a Customer ID column.")
            
        total_records = len(df)
        missing_customers_count = int(df[cust_col].isnull().sum())
        
        # Rule: Do not invent customer information when Customer ID is missing.
        df_valid = df.dropna(subset=[cust_col]).copy()
        
        # Filter to purchases (Quantity > 0, Price > 0)
        df_valid["Quantity"] = pd.to_numeric(df_valid["Quantity"], errors="coerce").fillna(0)
        price_col = "Price" if "Price" in df_valid.columns else "UnitPrice"
        df_valid["Price"] = pd.to_numeric(df_valid.get(price_col, 0), errors="coerce").fillna(0.0)
        
        valid_purchases = df_valid[(df_valid["Quantity"] > 0) & (df_valid["Price"] > 0)].copy()
        if "TotalAmount" not in valid_purchases.columns:
            valid_purchases["TotalAmount"] = valid_purchases["Quantity"] * valid_purchases["Price"]
            
        # Parse dates
        date_col = "InvoiceDate" if "InvoiceDate" in valid_purchases.columns else "Date"
        valid_purchases["InvoiceDate"] = pd.to_datetime(valid_purchases[date_col], errors="coerce")
        valid_purchases = valid_purchases.dropna(subset=["InvoiceDate"])
        
        if valid_purchases.empty:
            raise ValueError("No valid customer transactions found for RFM calculation.")
            
        # Reference date is max date in dataset + 1 day
        max_date = valid_purchases["InvoiceDate"].max() + pd.Timedelta(days=1)
        
        # RFM Aggregation
        rfm = valid_purchases.groupby(cust_col).agg(
            Recency=("InvoiceDate", lambda dates: (max_date - dates.max()).days),
            Frequency=("Invoice", "nunique"),
            Monetary=("TotalAmount", "sum")
        ).reset_index()
        
        # Ensure positive values for log scaling
        rfm["Recency"] = rfm["Recency"].clip(lower=1)
        rfm["Frequency"] = rfm["Frequency"].clip(lower=1)
        rfm["Monetary"] = rfm["Monetary"].clip(lower=0.01)
        
        # Feature transformation for clustering (log + standard scaling)
        rfm_log = np.log1p(rfm[["Recency", "Frequency", "Monetary"]])
        scaler = StandardScaler()
        rfm_scaled = scaler.fit_transform(rfm_log)
        
        n_clusters = max(2, min(n_clusters, len(rfm)))
        kmeans = KMeans(n_clusters=n_clusters, random_state=42, n_init=10)
        rfm["Cluster"] = kmeans.fit_predict(rfm_scaled)
        
        # 2D Projection using PCA for scatter visualization
        pca = PCA(n_components=2, random_state=42)
        coords = pca.fit_transform(rfm_scaled)
        rfm["pca_x"] = np.round(coords[:, 0], 2)
        rfm["pca_y"] = np.round(coords[:, 1], 2)
        
        # Compute cluster centroids and assign meaningful segment names
        cluster_stats = rfm.groupby("Cluster").agg(
            count=(cust_col, "count"),
            avg_recency=("Recency", "mean"),
            avg_frequency=("Frequency", "mean"),
            avg_monetary=("Monetary", "mean"),
            total_spend=("Monetary", "sum")
        ).reset_index()
        
        # Sort clusters by a composite value score: high F & M, low R
        cluster_stats["composite_score"] = (
            cluster_stats["avg_monetary"] * 0.4 +
            cluster_stats["avg_frequency"] * 30 -
            cluster_stats["avg_recency"] * 0.5
        )
        sorted_ranks = cluster_stats.sort_values(by="composite_score", ascending=False)["Cluster"].tolist()
        
        segment_labels = [
            "Champions / VIP",
            "Loyal Regulars",
            "At Risk / Slipping",
            "Hibernating / One-Time",
            "Promising Newcomers",
            "Needs Attention"
        ]
        
        cluster_label_map = {}
        for rank, c_id in enumerate(sorted_ranks):
            label = segment_labels[rank] if rank < len(segment_labels) else f"Segment {rank+1}"
            cluster_label_map[c_id] = label
            
        rfm["Segment"] = rfm["Cluster"].map(cluster_label_map)
        
        # Segment summary cards / pie distribution
        segment_summary = []
        for c_id, row in cluster_stats.iterrows():
            segment_summary.append({
                "cluster_id": int(row["Cluster"]),
                "segment_name": cluster_label_map[row["Cluster"]],
                "customer_count": int(row["count"]),
                "percentage": round(float(row["count"] / len(rfm)) * 100, 2),
                "avg_recency_days": round(float(row["avg_recency"]), 1),
                "avg_frequency_orders": round(float(row["avg_frequency"]), 1),
                "avg_monetary_spend": round(float(row["avg_monetary"]), 2),
                "total_spend": round(float(row["total_spend"]), 2)
            })
            
        segment_summary.sort(key=lambda x: x["customer_count"], reverse=True)
        
        # Sample points for scatter plot (up to 200 points to keep payload snappy)
        scatter_points = rfm.sample(n=min(len(rfm), 200), random_state=42)[[
            cust_col, "Recency", "Frequency", "Monetary", "Cluster", "Segment", "pca_x", "pca_y"
        ]].to_dict(orient="records")
        
        return {
            "summary": {
                "total_unique_customers": len(rfm),
                "missing_customer_records": missing_customers_count,
                "missing_customer_note": "Transactions with missing Customer ID represent guest checkouts and are excluded from RFM analysis to prevent fabricating customer profiles.",
                "total_customer_spend": round(float(rfm["Monetary"].sum()), 2),
                "avg_spend_per_customer": round(float(rfm["Monetary"].mean()), 2)
            },
            "segments": segment_summary,
            "scatter_points": scatter_points
        }
