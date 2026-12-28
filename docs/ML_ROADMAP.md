# CashOut Sentinel — ML Roadmap (Scikit-Learn Path)

> **Current State**: Stage 1 uses a deterministic rule/feature engine (`rules-v1`). No ML model is trained or claimed until at least `MIN_LABELS = 30` labelled outcomes exist in Firestore.

## Path to Supervised ML (Inside `backend-scoring`)
1. **Feature Extraction**: Reuse the exact 8 rule features already computed by `app/risk/engine.py` (`rapid_layering`, `mule_hops`, `velocity`, `night_hours`, `amount_anomaly`, `repeat_beneficiary`, `geo_distance`, `complaint_linkage`) plus continuous values (hop count, min gap minutes, amount ratio).
2. **Time-Based Train/Test Split**: Split strictly by `reportedAt` timestamp (older 80% train, newest 20% hold-out test) to prevent future leakage.
3. **Model Registry & Versioning**: Save trained `scikit-learn` / `XGBoost` artifacts with `modelVersion` (e.g. `ml-logreg-v1`) and log training metrics to `auditLogs`.
4. **Shadow-Mode Comparison**: Run the ML model in shadow mode alongside `rules-v1`, comparing precision, recall, false-alarm rate, and lead time on `/evaluation` before switching production scoring.
