# ReturnIQ – E-Commerce Return & Fraud Pattern Analysis System

A comprehensive, production-grade fintech analytics and data mining platform designed to detect fraud patterns, provide explainable machine learning predictions, benchmark classification algorithms, simulate counterfactual what-if scenarios, analyze product return/cancellation indicators, segment customer cohorts, and audit data hygiene across multiple financial datasets.

---

## 1. System Overview & Key Enhancements

ReturnIQ features a premium dark glassmorphism fintech dashboard (`#070B14`, electric blue/cyan/purple glow, translucent cards) powered by a high-performance Python FastAPI service.

### Six Core Advanced Capabilities:
1. **Explainable Fraud Detection (XAI):** Powered by **SHAP (SHapley Additive exPlanations)** TreeExplainer. Decomposes predictions into exact positive and negative feature contributions with plain-language synthesis.
2. **Multiple Dataset Support & Strict Schema Isolation:** Ingests IEEE-CIS Fraud Detection, PaySim Mobile Money, and UCI Online Retail II datasets, plus custom CSV/Excel uploads with column mapping and schema isolation.
3. **Machine Learning Model Comparison:** Objective benchmarking of **Logistic Regression, Random Forest, XGBoost, and Isolation Forest** evaluated on the **exact same stratified test split** ($20\%$ default, configurable). Features Accuracy, Precision, Recall, F1-Score, ROC-AUC, PR-AUC, and Confusion Matrices.
4. **Fraud Pattern Heatmap:** Spatio-temporal intelligence spanning an interactive **7×24 Day-Hour matrix** (168 cells for activity volume vs fraud risk), category/channel vulnerability breakdowns, and geographic analysis with schema fallback notices.
5. **What-If Fraud Risk Simulator:** Interactive counterfactual sandbox allowing risk analysts and students to adjust transaction amount, time, velocity, and payment channels to observe real-time $\Delta$ Risk shifts while keeping underlying databases 100% untouched.
6. **Data Quality & Governance Dashboard:** Audits dataset hygiene, displaying completeness rate (%), duplicate rows, valid record percentage, missing values by column, and an automated preprocessing transformation audit trail.

---

## 2. Technology Stack

- **Frontend:** React 19, Tailwind CSS 4, Recharts, Lucide Icons, Axios, Vite
- **Backend:** Python 3.10+, FastAPI, Uvicorn, Pandas, NumPy, Scikit-learn, XGBoost, SHAP, MLxtend
- **Database & Storage:** SQLite, SQLAlchemy ORM with auto-schema migration
- **Data Mining & Analytics Modules:**
  - Data Cleaning, Deduplication, & Imputation
  - Feature Engineering (Cyclic Diurnal Hours, Balance Discrepancies, Log Amounts)
  - Supervised Ensembles & Linear Classifiers (Random Forest, XGBoost, Logistic Regression)
  - Unsupervised Anomaly Detection (Isolation Forest)
  - Explainable AI (SHAP TreeExplainer & Feature Attribution)
  - RFM Segmentation & K-Means Clustering ($k = 3 \text{ to } 6$)
  - Association Rule Mining (FP-Growth & Apriori)
  - Grounded Conversational Q&A Engine (Ask ReturnIQ)

---

## 3. Supported Datasets & Schema Isolation

ReturnIQ enforces **strict dataset isolation** to ensure line-item retail returns are never conflated with card-not-present fraud or mobile banking transactions:

1. **IEEE-CIS Fraud Detection**
   - Source: Kaggle IEEE-CIS Fraud Detection Benchmark
   - Target: Supervised `isFraud` $\in \{0, 1\}$
   - Key Features: `TransactionAmt`, `ProductCD`, `card1`-`card6`, `C1`-`C14`, `TransactionHour`, `TransactionDay`
2. **PaySim Mobile Money Fraud**
   - Source: Kaggle PaySim Synthetic Financial Mobile Dataset
   - Target: Supervised `isFraud` $\in \{0, 1\}$ (TRANSFER & CASH_OUT)
   - Key Features: `step`, `type`, `amount`, `oldbalanceOrg`, `newbalanceOrig`, `oldbalanceDest`, `newbalanceDest`, `errorBalanceOrg`
3. **UCI Online Retail II**
   - Source: UCI Machine Learning Repository
   - Target: Cancellation flags ('C' invoices) and negative return quantities
   - Key Features: `Invoice`, `StockCode`, `Description`, `Quantity`, `InvoiceDate`, `Price`, `Customer ID`, `Country`
4. **Custom CSV & Excel Uploads**
   - Flexible column mapping interface mapping user headers to canonical analytical fields.
   - Automatically isolated into separate storage spaces.

---

## 4. Dashboard Modules (11 Dedicated Pages)

| Page | Route ID | Description |
| :--- | :--- | :--- |
| **Overview** | `overview` | Executive KPI cards, Quick Action feature hub, 7 analytical graphs, Recent Transactions, and Ask ReturnIQ Q&A. |
| **Transactions** | `transactions` | Paginated dataset explorer with filters for status, cancellations, negative quantities, and fraud flags. |
| **Fraud Detection** | `fraud` | Classification training suite, SHAP TreeExplainer transaction drawer, "Explain This Prediction", and live predictor. |
| **Return Analysis** | `returns` | Negative quantity analysis, cancellation rate trends, and high-return product catalogue metrics. |
| **Pattern Mining** | `patterns` | Market basket association rules via FP-Growth & Apriori with Support, Confidence, and Lift metrics. |
| **Customer Analysis** | `customers` | RFM segmentation, dynamic K-Means clustering ($k = 3 \text{ to } 6$), and 2D PCA cluster projection. |
| **Model Comparison** | `model_comparison` | Stratified benchmarking of Logistic Regression, Random Forest, XGBoost, and Isolation Forest. |
| **Fraud Heatmap** | `heatmap` | 7×24 Day-Hour spatio-temporal matrix, category risk distributions, and geographic analysis. |
| **What-If Simulator** | `whatif` | Counterfactual scenario sandbox with preset scenarios, sliders, $\Delta$ Risk score, and sensitivity attribution. |
| **Data Quality** | `data_quality` | Dataset health audit, completeness %, duplicates, missing values bar chart, and transformation audit trail. |
| **Dataset Management**| `datasets` | Drag-and-drop file uploader, instant sample generators (IEEE-CIS, PaySim, Retail II), and schema inspector. |

---

## 5. Comprehensive Documentation

Detailed design, mathematical formulation, and architecture guides are available in `documentation/`:
- [`EXPLAINABLE_FRAUD_DETECTION.md`](file:///documentation/EXPLAINABLE_FRAUD_DETECTION.md): SHAP TreeExplainer, mathematical derivation, and explanation synthesis.
- [`MULTI_DATASET_SUPPORT.md`](file:///documentation/MULTI_DATASET_SUPPORT.md): Dataset specifications, schema isolation, and preprocessing feature engineering.
- [`MODEL_COMPARISON.md`](file:///documentation/MODEL_COMPARISON.md): Model architectures, stratified test methodology, and metric selection for imbalanced data.
- [`FRAUD_HEATMAP.md`](file:///documentation/FRAUD_HEATMAP.md): 7×24 temporal matrix aggregation, channel risk, and geographic fallback handling.
- [`WHAT_IF_SIMULATOR.md`](file:///documentation/WHAT_IF_SIMULATOR.md): Counterfactual risk formulation, sensitivity attribution, and safety guarantees.
- [`DATA_QUALITY.md`](file:///documentation/DATA_QUALITY.md): Quality metrics, completeness formulas, diagnostics, and preprocessing audit trails.

---

## 6. Setup & Execution Instructions

### Prerequisites
- Python 3.10 or higher
- Node.js 18+ and npm

### 1. Backend Setup
```bash
# From project root
pip install -r requirements.txt

# Start FastAPI server (via Python module)
python -m uvicorn backend.main:app --reload --port 8000
# Or simply double-click / run:
.\run_backend.bat
```
*API interactive documentation will be accessible at: `http://localhost:8000/docs`*

### 2. Frontend Setup
```bash
# From frontend directory
cd frontend
npm install
npm run dev
```
*The Dark Glassmorphism dashboard will open at: `http://localhost:3000` (or `http://localhost:5173`).*

---

## 7. Automated Testing & Verification

Run the end-to-end verification script covering all services, models, and endpoints:
```bash
python scratch/test_e2e_enhancements.py
```
To verify the React frontend build:
```bash
cd frontend
npm run build
```
*(Produces a production bundle with 0 errors.)*
