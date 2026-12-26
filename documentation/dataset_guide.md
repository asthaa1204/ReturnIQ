# Dataset Ingestion & Preprocessing Guide

ReturnIQ is built to analyze two foundational e-commerce datasets:

---

## 1. IEEE-CIS Fraud Detection Dataset
- **Source**: [Kaggle IEEE-CIS Fraud Detection](https://www.kaggle.com/competitions/ieee-fraud-detection/data)
- **Target Column**: `isFraud` (Binary: 0 = Legitimate, 1 = Fraudulent)
- **Key Columns**:
  - `TransactionID`: Unique identifier for each purchase transaction.
  - `isFraud`: Ground-truth binary target label.
  - `TransactionDT`: Timedelta from a reference datetime (seconds).
  - `TransactionAmt`: Transaction payment amount in USD.
  - `ProductCD`: Product category code (`W`, `C`, `R`, `H`, `S`).
  - `card1` - `card6`: Payment card metadata (card issuer bank, card network, credit/debit).
  - `P_emaildomain`: Purchaser email domain name.
  - `C1` - `C14`: Frequency counts of associated phone numbers, addresses, emails.
  - `V1` - `V339`: Vesta engineered rich feature vectors.

### Preprocessing Pipeline:
1. **Deduplication**: Identification and elimination of duplicate records.
2. **Missing Value Imputation**: Median imputation for numerical features; `'Unknown'` token imputation for categorical features.
3. **Feature Engineering**:
   - `TransactionHour = (TransactionDT % 86400) // 3600` (time-of-day behavioral pattern)
   - `TransactionDay = (TransactionDT // 86400) % 7` (day-of-week pattern)
   - `log_TransactionAmt = np.log1p(TransactionAmt)` (stabilize variance for linear models)
4. **Outlier Identification**: Interquartile range (IQR) detection on transaction amounts.

---

## 2. UCI Online Retail II Dataset
- **Source**: [UCI Machine Learning Repository – Online Retail II](https://archive.ics.uci.edu/dataset/502/online+retail+ii)
- **Key Columns**:
  - `Invoice`: 6-digit invoice number. If the code begins with the letter `'C'`, it indicates an order cancellation.
  - `StockCode`: 5-digit product item code.
  - `Description`: Nominal product name.
  - `Quantity`: Quantities of each product per transaction (numeric; negative quantities represent cancellation or return adjustments).
  - `InvoiceDate`: The date and time when the transaction was generated.
  - `Price`: Unit price of each item in sterling (£).
  - `Customer ID`: 5-digit integral customer identifier (missing for guest checkouts).
  - `Country`: Customer residence country.

### Preprocessing Pipeline:
1. **Standardization**: Case-insensitive matching and normalization of column headers.
2. **Indicator Separation**:
   - `is_cancellation`: Boolean flag for invoices beginning with `'C'`.
   - `is_negative_qty`: Boolean flag for `Quantity < 0`.
   - Categorized into:
     - *Cancellation Invoice*: Invoices with `'C'` prefix.
     - *Negative Quantity Adjustment*: Negative quantity without `'C'` prefix (inventory correction, audit deduction, damaged stock).
     - *Standard Purchase*: Positive quantity and positive price.
3. **Missing Value Handling**: Missing `Customer ID` counts are tallied and isolated without inventing fake customer IDs.
4. **Feature Engineering**:
   - `TotalAmount = Quantity * Price`
   - `Year`, `Month`, `YearMonth`, `Hour`, `DayOfWeek`
