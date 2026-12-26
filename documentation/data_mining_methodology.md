# ReturnIQ Data Mining Methodology

## 1. Classification & Anomaly Detection

### Supervised Classification (IEEE-CIS Fraud Detection)
- **Algorithms**:
  1. **Logistic Regression**: Linear decision boundary model with standard scaling and balanced class weighting. Provides interpretability through feature coefficients.
  2. **Random Forest Classifier**: Ensemble of 100 decision trees with subsample balanced class weighting. Captures non-linear feature interactions and outputs Gini feature importances.
- **Evaluation Protocol**:
  - Stratified 80/20 train/test split.
  - Metrics computed strictly on holdout test set:
    - **Accuracy**: Overall fraction of correct predictions.
    - **Precision**: \( \frac{TP}{TP + FP} \) – minimization of false accusations.
    - **Recall**: \( \frac{TP}{TP + FN} \) – fraud detection coverage.
    - **F1-Score**: Harmonic mean of precision and recall.
    - **ROC-AUC**: Area under the receiver operating characteristic curve across thresholds.
    - **Confusion Matrix**: `[[TN, FP], [FN, TP]]` explicit representation.

### Unsupervised Anomaly Detection
- **Algorithm**: **Isolation Forest**
  - Isolates anomalies by randomly selecting a feature and randomly selecting a split value between the maximum and minimum values.
  - Anomalies require fewer random splits to isolate, resulting in shorter path lengths in the isolation trees.
  - Generates anomaly scores independent of `isFraud` labels.

---

## 2. Customer Segmentation (RFM Analysis & K-Means)

### RFM Feature Construction:
- **Recency (R)**: Number of days between the customer's last purchase and the dataset's reference date (\( \max(\text{InvoiceDate}) + 1 \)).
- **Frequency (F)**: Count of unique positive purchase invoices per customer.
- **Monetary (M)**: Total spend sum (\( \sum \text{Quantity} \times \text{Price} \)).

### Transformation & Clustering:
1. Logarithmic transformation: \( \log(1 + x) \) to stabilize right-skewed revenue and transaction counts.
2. Z-Score Standardization: \( \frac{x - \mu}{\sigma} \).
3. **K-Means Clustering**: Partitioning into \( k \) clusters (default \( k = 4 \)).
4. **Principal Component Analysis (PCA)**: Projects the 3D RFM vector space to 2D for interactive scatter visualization.
5. Cohort Labeling: Centroid ranking maps clusters to intuitive names:
   - *Champions / VIP*: High monetary, high frequency, recent purchases.
   - *Loyal Regulars*: Steady purchases, moderate spend, consistent recency.
   - *At Risk / Slipping*: Formerly active, high recency (haven't purchased recently).
   - *Hibernating / One-Time*: Low frequency, low spend, high recency.

---

## 3. Association Rule Mining (Market Basket Analysis)

- **Algorithms**: **FP-Growth** and **Apriori** via `mlxtend`
- **Transaction Representation**:
  - Baskets formed by grouping purchases by `Invoice`.
  - One-hot binary matrix indicating item presence/absence.
- **Rule Metrics**:
  - **Support**: Frequency of itemset occurrence in total transactions:
    \[ \text{Support}(A \rightarrow B) = P(A \cup B) \]
  - **Confidence**: Conditional probability of purchasing \( B \) given \( A \):
    \[ \text{Confidence}(A \rightarrow B) = \frac{\text{Support}(A \cup B)}{\text{Support}(A)} \]
  - **Lift**: Ratio of observed support to expected support if \( A \) and \( B \) were independent:
    \[ \text{Lift}(A \rightarrow B) = \frac{\text{Confidence}(A \rightarrow B)}{\text{Support}(B)} \]
  - **Leverage**: Difference between observed frequency of \( A \) and \( B \) appearing together and the frequency expected if they were independent.
