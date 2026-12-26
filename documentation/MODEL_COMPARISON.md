# Machine Learning Model Comparison & Benchmarking

## 1. Overview & Methodological Rigor
Evaluating fraud models requires strict experimental control. Comparing algorithms trained or tested on different splits introduces severe selection bias.

ReturnIQ enforces **rigorous stratified evaluation**:
- Every algorithm is trained and evaluated on the **exact same held-out test split** ($20\%$ default, configurable).
- Random seeds are fixed (`random_state=42`) for 100% reproducible benchmarks.
- Evaluation spans four distinct machine learning paradigms.

---

## 2. Compared Algorithms

### 2.1 Logistic Regression (Linear Baseline)
- **Type:** Supervised Generalized Linear Model.
- **Strengths:** High inference speed, globally interpretable coefficients, minimal computational overhead.
- **Handling Imbalance:** Trained with `class_weight='balanced'` and `StandardScaler` normalization.
- **Limitations:** Cannot capture non-linear feature interactions or complex decision boundaries without manual polynomial feature expansion.

### 2.2 Random Forest (Ensemble Bagging)
- **Type:** Supervised Bagging Ensemble of De-correlated Decision Trees.
- **Strengths:** Highly resilient to overfitting, captures intricate non-linear relationships, computes robust feature importances.
- **Handling Imbalance:** Utilizes `class_weight='balanced_subsample'` and out-of-bag sampling.
- **Limitations:** High memory footprint for massive tree collections; slower prediction latency than simple linear models.

### 2.3 XGBoost (Gradient Boosted Decision Trees)
- **Type:** Supervised Gradient Tree Boosting.
- **Strengths:** State-of-the-art tabular accuracy; iteratively optimizes residual loss; handles missing features natively.
- **Handling Imbalance:** Parameterized with dynamic `scale_pos_weight = \frac{N_{\text{neg}}}{N_{\text{pos}}}`.
- **Limitations:** Hyperparameter sensitivity requires careful tuning to prevent overfitting on minority class noise.

### 2.4 Isolation Forest (Unsupervised Anomaly Detection)
- **Type:** Unsupervised Outlier Detection.
- **Strengths:** Does not require ground-truth fraud labels; isolates anomalies by random recursive partitioning (anomalies require fewer tree splits to isolate).
- **Application:** Ideal for unlabelled datasets or detecting novel zero-day fraud patterns not present in historical training sets.
- **Limitations:** Lower nominal precision on known fraud types compared to supervised models.

---

## 3. Evaluation Metrics & Class Imbalance

In fraud detection, where positive instances typically comprise only $2\%$ to $5\%$ of transactions, **Accuracy is an ineffective metric** (a naive baseline predicting 100% legitimate transactions achieves 98% accuracy while catching 0% of fraud).

ReturnIQ benchmarks models on comprehensive performance indicators:

$$\text{Precision} = \frac{TP}{TP + FP} \quad \text{(Minimizes false customer alarms)}$$

$$\text{Recall} = \frac{TP}{TP + FN} \quad \text{(Maximizes detected fraud losses)}$$

$$\text{F1-Score} = 2 \cdot \frac{\text{Precision} \cdot \text{Recall}}{\text{Precision} + \text{Recall}} \quad \text{(Harmonic mean of trade-off)}$$

$$\text{PR-AUC} = \int_{0}^{1} P(R) \, dR \quad \text{(Gold standard area under the Precision-Recall curve)}$$

---

## 4. API Endpoints
- `POST /api/fraud/compare-train`
  - Query Params: `dataset_type` (`ieee_fraud` or `paysim`), `test_size` (0.1 to 0.5), `random_state`.
  - Executes simultaneous training and returns the full comparison table and ROC points.
- `GET /api/fraud/comparison`
  - Retrieves the latest cached benchmark results and confusion matrices.
