# ReturnIQ System Architecture

## Overview
**ReturnIQ** is an intermediate-level college Data Mining platform designed for e-commerce return pattern analysis and fraud detection. It couples a Python/FastAPI data mining backend with a React/Tailwind/Recharts analytics dashboard.

```
+---------------------------------------------------------------------------------+
|                                 ReturnIQ Platform                               |
+---------------------------------------------------------------------------------+
                                         |
         +-------------------------------+-------------------------------+
         |                                                               |
+------------------+                                            +------------------+
| React.js (Vite)  | <======== REST API / JSON ========>        | Python FastAPI   |
| Tailwind CSS     |                                            | Scikit-learn     |
| Recharts Graph   |                                            | MLxtend / Pandas |
+------------------+                                            +------------------+
         |                                                               |
         v                                                               v
  7 Analytical Pages                                           Analytical Engines
  1. Executive Overview                                        - Classification (RF, LR)
  2. Transaction Records                                       - Anomaly Detection (IF)
  3. Fraud Detection (IEEE-CIS)                                - Returns & Cancellations
  4. Return Analysis (Retail II)                               - RFM K-Means Clustering
  5. Pattern Mining (Apriori/FP)                               - Market Basket (Apriori/FP)
  6. Customer Segmentation                                               |
  7. Dataset Management                                                  v
                                                                 SQLite + SQLAlchemy
                                                                 (Datasets & Models)
```

## Directory Structure
```
returniq/
├── backend/
│   ├── main.py                  # FastAPI entry point, CORS, routers inclusion
│   ├── database.py              # SQLite engine and SessionLocal provider
│   ├── models.py                # SQLAlchemy ORM models
│   ├── schemas.py               # Pydantic validation schemas
│   ├── services/
│   │   ├── dataset_service.py   # Ingestion, schema check, demo generators
│   │   ├── preprocessing_service.py # Cleaning, imputation, feature engineering
│   │   ├── fraud_service.py     # LR, RF, Isolation Forest models & metrics
│   │   ├── return_service.py    # Cancellation & negative qty analytics
│   │   ├── customer_service.py  # RFM score calculation & K-Means clustering
│   │   └── pattern_service.py   # Apriori & FP-Growth association rule mining
│   └── routers/
│       ├── overview.py          # 7 Graph analyses & KPI aggregation
│       ├── datasets.py          # File upload & metadata CRUD
│       ├── preprocessing.py     # Preprocessing execution & summary
│       ├── fraud.py             # Model training & live predictor
│       ├── returns.py           # Return patterns & product metrics
│       ├── customers.py         # RFM segments & PCA scatter coordinates
│       └── patterns.py          # Association rule mining endpoints
├── frontend/
│   ├── src/
│   │   ├── components/          # Sidebar, Navbar, LoadingSpinner, EmptyState
│   │   ├── pages/               # 7 Analytical Pages
│   │   ├── api.js               # Centralized Axios REST client
│   │   ├── App.jsx              # Main dashboard application shell
│   │   └── main.jsx             # React entry point
│   ├── package.json
│   ├── vite.config.js
│   └── tailwind.config.js
├── datasets/
│   ├── raw/                     # Original uploaded files (untouched)
│   ├── cleaned/                 # Standardized, imputed, feature-engineered data
│   └── returniq.db              # SQLite database storage
├── models/                      # Joblib serialized machine learning models
├── documentation/               # System and data mining documentation
├── requirements.txt
└── README.md
```

## Core Design Principles
1. **Separation of Raw vs Cleaned Data**: Original uploaded datasets are preserved bit-for-bit in `datasets/raw/`. Preprocessing transforms, imputes, and cleans data into `datasets/cleaned/`.
2. **Methodological Integrity**:
   - Supervised classification is trained on ground truth (`isFraud` from IEEE-CIS).
   - Unsupervised anomaly detection (Isolation Forest) is distinguished from supervised classification.
   - Negative quantities and 'C' invoices are recognized as operational indicators and never conflated with confirmed returns or fraud.
   - Missing Customer IDs are treated as anonymous guest transactions and excluded from RFM to prevent fabricated profiles.
3. **No Hardcoded Fakes**: When datasets are absent, clear informative empty states prompt the user. When datasets are present, all 7 graphs reflect real processed values.
