# Multi-Dataset Support & Strict Schema Isolation

## 1. Overview
ReturnIQ supports multi-source e-commerce, banking, and retail dataset ingestion with **strict schema isolation**. Because retail transaction line-items (e.g. items, invoices, negative cancellation quantities) have fundamentally different semantics from mobile wallet transfers or online card payment fraud logs, mixing schemas causes severe data contamination.

ReturnIQ manages each dataset with dedicated schema validators, column mappers, and isolated preprocessing pipelines.

---

## 2. Supported Standard Dataset Schemas

| Dataset Source | Target Domain | Core Columns & Semantics | Fraud / Anomaly Target |
| :--- | :--- | :--- | :--- |
| **IEEE-CIS Fraud Detection** | Card Payment E-Commerce | `TransactionID`, `isFraud`, `TransactionAmt`, `ProductCD`, `card1`-`card6`, `C1`-`C14`, `D1`-`D15`, `V1`-`V339` | Binary Supervised (`isFraud` $\in \{0, 1\}$) |
| **PaySim Mobile Money** | Synthetic Mobile Banking | `step`, `type` (TRANSFER, CASH_OUT, PAYMENT), `amount`, `nameOrig`, `oldbalanceOrg`, `newbalanceOrig`, `nameDest`, `oldbalanceDest`, `newbalanceDest`, `isFraud` | Binary Supervised (`isFraud` $\in \{0, 1\}$) |
| **UCI Online Retail II** | E-Commerce Invoicing & Returns | `Invoice`, `StockCode`, `Description`, `Quantity`, `InvoiceDate`, `Price`, `Customer ID`, `Country` | Unsupervised / Cancellation Indicator (Invoice starting with 'C', Negative `Quantity`) |
| **Custom CSV / Excel Uploads** | User Defined | Dynamic column mapping interface with automatic heuristic type detection | Supervised if mapped, otherwise Unsupervised Anomaly Detection (Isolation Forest) |

---

## 3. Preprocessing Pipelines & Feature Engineering

### 3.1 IEEE-CIS Pipeline (`preprocess_ieee_fraud`)
- Removes unmapped identity artifacts and high-null density columns.
- Generates temporal features: `TransactionHour` ($DT \pmod{24}$) and `TransactionDay` ($DT // 24 \pmod{7}$).
- Imputes missing numerical attributes using feature medians.
- Performs frequency and label encoding on categorical variables (`ProductCD`, `card4`, `card6`).

### 3.2 PaySim Mobile Money Pipeline (`preprocess_paysim`)
- Transforms step-based simulation timeline into cyclic diurnal features:
  $$\text{TransactionHour} = \text{step} \pmod{24}$$
  $$\text{TransactionDay} = (\text{step} // 24) \pmod{7}$$
- Computes origin and destination balance discrepancies (classic indicators of mobile account takeover):
  $$\text{errorBalanceOrg} = \text{newbalanceOrig} + \text{amount} - \text{oldbalanceOrg}$$
  $$\text{errorBalanceDest} = \text{oldbalanceDest} + \text{amount} - \text{newbalanceDest}$$
- Applies logarithmic compression $\log_{10}(1 + \text{amount})$ to handle exponential financial amounts.

### 3.3 Online Retail II Pipeline (`preprocess_online_retail`)
- Segregates cancellations and return events: flags records where `Invoice` starts with `C` or `Quantity < 0`.
- Derives `TotalAmount = Quantity \times Price`.
- Cleans missing `Customer ID` entries (~15% null) and standardizes datetime formats into Year, Month, Day, and Hour.

---

## 4. Column Mapping & Schema Validation

When a user uploads a bespoke CSV or Excel file, the system validates required attributes:
- `POST /api/datasets/{dataset_id}/column-mapping`: Allows mapping custom column headers (e.g., mapping `transaction_amount` $\to$ `amount`, `label` $\to$ `isFraud`).
- `GET /api/datasets/{dataset_id}/validate`: Validates presence of critical fields, verifies data type compatibility, and returns actionable feedback.
- **Strict Isolation Guarantee:** Cleaned datasets and feature stores are saved with namespaced metadata IDs, ensuring machine learning training routines never blend incompatible retail and fraud records.
