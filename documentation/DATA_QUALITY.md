# Data Quality Dashboard & Audit Trail Guide

## 1. Overview
Machine learning models are only as reliable as the data used to train them. In real-world data mining and fintech pipelines, datasets suffer from missing values, duplicate entries, schema drifts, and malformed inputs.

The **Data Quality Dashboard** delivers comprehensive data governance and hygiene auditing for any dataset registered in ReturnIQ.

---

## 2. Core Quality Metrics

The dashboard evaluates four primary key performance indicators:

1. **Total Records:** Total count of raw physical rows stored on disk.
2. **Data Completeness Rate (%):** Ratio of populated, non-null cells across the entire feature matrix:
   $$\text{Completeness} = 100 \cdot \left( 1 - \frac{\sum \text{Null Cells}}{\text{Total Rows} \times \text{Total Columns}} \right)$$
3. **Duplicate Records:** Exact multi-column identical rows identified via full-tuple hashing.
4. **Valid Records (%):** Percentage of rows that satisfy domain integrity constraints (e.g., non-negative financial amounts, valid target values, non-corrupt timestamps).

---

## 3. Visual Diagnostics & Analytics

### 3.1 Missing Values by Column
- Displays a horizontal ranking of columns exhibiting missing entries.
- Flags high-sparsity features for median imputation, categorical mode filling, or pipeline exclusion.

### 3.2 Record Health Donut Chart
- Visualizes the proportion of **Valid Records**, **Invalid / Incomplete Records**, and **Duplicate Rows**.

### 3.3 Column Schema & Null Diagnostics Table
- Lists every column with its inferred NumPy/Pandas data type (`float64`, `int64`, `object`, `datetime64`).
- Shows non-null count, missing count, completeness percentage, and operational status (`Complete` vs `Imputed`).

### 3.4 Preprocessing Transformation Audit Trail
- An immutable, step-by-step chronological audit trail recording every automated data cleaning operation applied to the dataset:
  - Deduplication
  - Imputation strategy (median vs mode)
  - Winsorization and log scaling
  - Categorical label encoding
  - Target extraction and temporal parsing

---

## 4. API Endpoints
- `GET /api/datasets/{dataset_id}/data-quality`
  - Returns complete quality audit report including `total_records`, `completeness_percentage`, `duplicate_records`, `missing_by_column`, `column_types`, and `operations_performed`.
