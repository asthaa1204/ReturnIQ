# Fraud Pattern Heatmap & Spatio-Temporal Intelligence

## 1. Overview
Fraud patterns frequently manifest as velocity surges clustered across specific temporal windows (e.g. overnight testing attacks) or specific payment channels.

The **Fraud Pattern Heatmap** module provides multi-dimensional spatio-temporal intelligence across three core analytical views:
1. **7×24 Day-Hour Matrix:** 168 time-slot cells mapping fraud risk rate and activity density.
2. **Category / Channel Distribution:** Breakdown of transaction volumes and vulnerability rates by channel.
3. **Geographic Origin Analysis:** Regional concentration metrics with explicit schema fallback handling.

---

## 2. 7×24 Day-Hour Matrix Analysis

The temporal engine aggregates transactions across 7 days (Sunday through Saturday) and 24 hours of the day (00:00 to 23:00):

- **Fraud Risk Rate Mode:** Cell intensity reflects the percentage of fraudulent transactions:
  $$\text{Risk Rate}(d, h) = \frac{\text{Fraud Count}(d, h)}{\text{Total Count}(d, h)}$$
  High-risk clusters (e.g. 02:00–04:00 AM on weekends) highlight automated scripting and credential stuffing windows.
- **Activity Volume Mode:** Cell intensity reflects raw transaction throughput, indicating peak legitimate commercial activity (typically 12:00–16:00 PM).

---

## 3. Categorical & Channel Risk Distribution

Visualizes vulnerability across transaction product codes and payment types:
- **IEEE-CIS:** Compares channels `W` (Web e-commerce), `C` (Cross-border / high velocity), `R` (Refund/Return), `H` (High-value transfers), and `S` (Subscriptions).
- **PaySim:** Distinguishes high-risk `TRANSFER` and `CASH_OUT` flows from low-risk `PAYMENT` and `CASH_IN` merchant operations.

---

## 4. Geographic Analysis & Fallback Notice

Where country or regional metadata exists (e.g. `Country` in Online Retail II or `addr2` in IEEE-CIS), the dashboard charts geographic risk.

### Informative Fallback Guarantee
When inspecting datasets lacking geographic attributes (such as PaySim or anonymous mobile wallet ledgers), ReturnIQ does not fabricate arbitrary locations. Instead, the UI displays an informative alert explaining that geographic metadata is omitted by design in the dataset schema, and directs focus to the Day-Hour temporal vectors.

---

## 5. API Endpoint
- `GET /api/heatmap/patterns`
  - Query Params: `dataset_id` (optional), `dataset_type` (default: `ieee_fraud`).
  - Returns: `hour_day_matrix`, `category_analysis`, `country_analysis`, `country_available`, and `summary_insights`.
