# What-If Fraud Simulator & Counterfactual Sandbox

## 1. Overview
The **What-If Fraud Simulator** provides an interactive sensitivity sandbox for fraud analysts and data science students to explore model decision boundaries without altering underlying databases.

By tweaking individual parameters—such as transaction amount, time of day, velocity counts, or payment channel—users observe in real time how the trained machine learning model adjusts its fraud risk probability.

---

## 2. Counterfactual Analysis Methodology

### Mathematical Formulation
Given a baseline feature vector $\mathbf{x}_{\text{base}}$ and a user-modified counterfactual vector $\mathbf{x}_{\text{mod}}$, the simulator evaluates model $f$:
$$\hat{p}_{\text{base}} = f(\mathbf{x}_{\text{base}}), \quad \hat{p}_{\text{mod}} = f(\mathbf{x}_{\text{mod}})$$
$$\Delta \text{Risk} = 100 \cdot (\hat{p}_{\text{mod}} - \hat{p}_{\text{base}})$$

The system computes:
1. **Delta Risk Score ($\Delta \text{Risk}$):** Net percentage shift in estimated fraud likelihood.
2. **Classification Verdict Shift:** Whether the probability crossed the decision threshold (e.g., shifting from `Legitimate` to `Fraudulent`).
3. **Attribute Sensitivity Attribution:** Pinpointing which altered parameters exerted the strongest directional pressure on the model's score.

---

## 3. Presets & Interactive Controls

The simulator provides 4 built-in realistic fintech presets:
1. **Standard Baseline (Low Risk):** Typical daytime purchase ($45, 14:00, Visa, Velocity $C_1=1$).
2. **Overnight High-Value Surge:** Suspicious late-night cross-border transaction ($2,850, 03:00, Discover, $C_1=14$).
3. **Velocity Rapid-Fire Attack:** Moderate amount with high velocity spikes indicating card-testing scripts ($C_1=48, C_2=52$).
4. **Large Mobile Money Transfer:** Sudden high-value wallet transfer draining total balance.

---

## 4. Safety & Data Hygiene Guarantees
- **100% Hypothetical:** Every simulation executes purely in-memory.
- **Original Data Untouched:** No records are inserted, modified, or deleted in the production database.
- **Prominent UI Badge:** The interface clearly displays a `"Hypothetical Simulation – Original Data Untouched"` notification to eliminate any ambiguity.

---

## 5. API Endpoint
- `POST /api/fraud/what-if`
  - Body:
    ```json
    {
      "algorithm": "Random Forest",
      "baseline_features": { "TransactionAmt": 50.0, "TransactionHour": 14, "C1": 1 },
      "modified_features": { "TransactionAmt": 3500.0, "TransactionHour": 3, "C1": 25 }
    }
    ```
  - Returns: `baseline`, `modified`, `delta_risk_score`, `changed_attributes`, and `plain_language_impact`.
