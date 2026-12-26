# Explainable Fraud Detection (XAI) Guide

## 1. Overview & Motivation
In production fintech and anti-fraud systems, "black-box" predictions are often unacceptable. Compliance regulators, forensic auditors, customer dispute agents, and risk analysts require clear, transparent reasoning for every flagged transaction.

ReturnIQ implements **Explainable AI (XAI)** powered by **SHAP (SHapley Additive exPlanations)**, grounded in cooperative game theory. Every fraud prediction is decomposed into mathematical contributions from individual features, explaining precisely how each attribute shifted the baseline risk score.

---

## 2. Theoretical Foundation: SHAP & TreeExplainer

### Shapley Values
A Shapley value represents the marginal contribution of a feature value across all possible subsets (coalitions) of features:
$$\phi_i = \sum_{S \subseteq F \setminus \{i\}} \frac{|S|!(|F| - |S| - 1)!}{|F|!} \left[ f(S \cup \{i\}) - f(S) \right]$$

Where:
- $F$ is the total set of features.
- $S$ is a feature subset excluding feature $i$.
- $f(S)$ is the model prediction using subset $S$.

### TreeExplainer
For tree-based ensemble models (Random Forest and XGBoost), ReturnIQ utilizes `shap.TreeExplainer`. TreeExplainer evaluates exact Shapley values in polynomial time $\mathcal{O}(TLD^2)$ (where $T$ is the number of trees, $L$ is the number of leaves, and $D$ is maximum tree depth), making real-time sub-second explanation generation feasible for interactive user inspection.

---

## 3. Architecture & API Pipeline

```
[Transaction Record / Input Vector]
               │
               ▼
   [Trained Model: RF / XGB] ──► [Predicted Probability & Risk Score]
               │
               ▼
     [shap.TreeExplainer]
               │
     ┌─────────┴─────────┐
     ▼                   ▼
[Positive Shifts]   [Negative Shifts]
 (Elevates Risk)     (Reduces Risk)
     └─────────┬─────────┘
               ▼
 [Top 5 Feature Attributions]
               │
               ▼
 [Plain-Language Synthesis Engine]
```

### Endpoints
- `POST /api/fraud/explain`
  - Body: `{"features": { ... }}`
  - Query Param: `algorithm` (default: `Random Forest`), `transaction_id` (optional)
  - Returns: Full attribution breakdown, baseline risk, model version, and natural language explanation.
- `GET /api/fraud/explain-transaction/{id}`
  - Fetches the row from the active dataset, passes it through TreeExplainer, and appends the ground-truth status.
- `GET /api/fraud/flagged-transactions`
  - Retrieves the top suspicious transactions with embedded SHAP attribution vectors.

---

## 4. Understanding Feature Contributions

Feature contributions are partitioned into two distinct categories:

1. **Positive Contributions (Risk Escalators):**
   - Features that push the transaction score **towards fraudulent classification**.
   - *Example:* High Transaction Amount ($2,500), late-night timing (03:00 AM), or velocity surge ($C_1 = 15$).
2. **Negative Contributions (Risk Mitigators):**
   - Features that pull the prediction score **towards legitimate classification**.
   - *Example:* Domestic card network (`visa`), standard e-commerce product code (`W`), historical repeat card usage.

> **Important Caution on Causality:**
> ReturnIQ's explanations strictly describe the **statistical influence** on the machine learning model's output. The system never claims that an attribute "caused" fraud or proves criminal intent; it explains why the model arrived at its risk classification.

---

## 5. UI Presentation & User Experience

In the **Fraud Detection** and **Overview** pages, users can:
1. Click **"Explain This Prediction"** on any flagged transaction.
2. View an interactive **horizontal divergence bar chart** displaying the top 5 positive and negative feature contributions.
3. Read an automated **Plain-Language Summary**:
   > *"Transaction TXN-2987050 was classified as Fraudulent with an estimated risk score of 71.7% using Random Forest v1.0. The primary factors elevating the risk score were transaction velocity C1 (+0.18), transaction timing (+0.12), and V2 counter (+0.09)."*
4. Inspect the exact ground-truth label (if present in the dataset) side-by-side with the model's recommendation.
