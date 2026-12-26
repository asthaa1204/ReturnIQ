import os
import pandas as pd
import numpy as np
from typing import Dict, Any, List
from mlxtend.frequent_patterns import apriori, fpgrowth, association_rules

class PatternService:
    @staticmethod
    def get_association_rules(
        file_path: str,
        algorithm: str = "fpgrowth",
        min_support: float = 0.02,
        min_confidence: float = 0.2,
        max_rules: int = 25
    ) -> Dict[str, Any]:
        df = pd.read_csv(file_path, low_memory=False)
        
        # Ensure required columns
        inv_col = "Invoice" if "Invoice" in df.columns else None
        desc_col = "Description" if "Description" in df.columns else "StockCode"
        qty_col = "Quantity" if "Quantity" in df.columns else None
        
        if not inv_col or not desc_col:
            raise ValueError("Dataset does not have Invoice and Description/StockCode columns.")
            
        # Filter to normal purchases with positive quantity and valid description
        df_clean = df.dropna(subset=[inv_col, desc_col]).copy()
        if qty_col:
            df_clean[qty_col] = pd.to_numeric(df_clean[qty_col], errors="coerce").fillna(0)
            df_clean = df_clean[df_clean[qty_col] > 0]
            
        # Clean description
        df_clean[desc_col] = df_clean[desc_col].astype(str).str.strip()
        # Filter out administrative codes like POSTAGE, MANUAL, DISCOUNT
        ignore_items = ["POSTAGE", "POST", "MANUAL", "M", "DISCOUNT", "DOTCOM POSTAGE", "UNKNOWN ITEM", "PADS TO MATCH ALL CUSHIONS"]
        df_clean = df_clean[~df_clean[desc_col].str.upper().isin(ignore_items)]
        df_clean = df_clean[df_clean[desc_col].str.len() > 3]
        
        # Get top 150 most frequent items to keep computation fast and memory-efficient
        top_items = df_clean[desc_col].value_counts().head(120).index
        df_top = df_clean[df_clean[desc_col].isin(top_items)]
        
        # Build one-hot transaction basket
        basket = (
            df_top.groupby([inv_col, desc_col])[desc_col]
            .count()
            .unstack()
            .fillna(0)
        )
        basket = (basket > 0).astype(bool)
        
        if basket.empty or basket.shape[1] < 2:
            return {
                "summary": {"total_transactions": len(basket), "unique_items": basket.shape[1], "rules_count": 0},
                "rules": [],
                "chart_data": []
            }
            
        # Adjust min_support if matrix is sparse
        try:
            if algorithm.lower() == "apriori":
                frequent_itemsets = apriori(basket, min_support=min_support, use_colnames=True)
            else:
                frequent_itemsets = fpgrowth(basket, min_support=min_support, use_colnames=True)
        except Exception:
            # Fallback with slightly lower support
            frequent_itemsets = fpgrowth(basket, min_support=0.01, use_colnames=True)
            
        if frequent_itemsets.empty:
            # Fallback with lower support
            frequent_itemsets = fpgrowth(basket, min_support=0.008, use_colnames=True)
            
        if frequent_itemsets.empty:
            return {
                "summary": {"total_transactions": len(basket), "unique_items": basket.shape[1], "rules_count": 0},
                "rules": [],
                "chart_data": []
            }
            
        # Generate association rules
        try:
            rules_df = association_rules(frequent_itemsets, metric="confidence", min_threshold=min_confidence)
        except Exception:
            rules_df = pd.DataFrame()
            
        if rules_df.empty:
            try:
                rules_df = association_rules(frequent_itemsets, metric="support", min_threshold=0.005)
            except Exception:
                rules_df = pd.DataFrame()
                
        if rules_df.empty:
            return {
                "summary": {"total_transactions": len(basket), "unique_items": basket.shape[1], "rules_count": 0},
                "rules": [],
                "chart_data": []
            }
            
        rules_df = rules_df.sort_values(by="lift", ascending=False).head(max_rules)
        
        formatted_rules = []
        chart_data = []
        
        for idx, row in rules_df.iterrows():
            ant = ", ".join(list(row["antecedents"]))
            con = ", ".join(list(row["consequents"]))
            supp = round(float(row["support"]), 4)
            conf = round(float(row["confidence"]), 4)
            lift = round(float(row["lift"]), 4)
            leverage = round(float(row.get("leverage", 0.0)), 4)
            
            rule_entry = {
                "id": idx,
                "antecedents": ant,
                "consequents": con,
                "rule_label": f"{ant}  ➔  {con}",
                "support": supp,
                "confidence": conf,
                "lift": lift,
                "leverage": leverage
            }
            formatted_rules.append(rule_entry)
            
            # Shorter label for chart
            short_ant = ant[:20] + "..." if len(ant) > 20 else ant
            short_con = con[:20] + "..." if len(con) > 20 else con
            chart_data.append({
                "rule": f"{short_ant} ➔ {short_con}",
                "lift": lift,
                "confidence_pct": round(conf * 100, 1),
                "support_pct": round(supp * 100, 2)
            })
            
        return {
            "summary": {
                "total_transactions": int(len(basket)),
                "unique_items_analyzed": int(basket.shape[1]),
                "frequent_itemsets_count": int(len(frequent_itemsets)),
                "rules_found": int(len(formatted_rules)),
                "algorithm_used": algorithm.upper(),
                "min_support": min_support,
                "min_confidence": min_confidence
            },
            "rules": formatted_rules,
            "chart_data": chart_data[:10]
        }
