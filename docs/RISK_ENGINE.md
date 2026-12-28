# CashOut Sentinel — Explainable Risk Engine

> **Note**: This is a deterministic **rule/feature engine** (`rules-v1`). A trained ML model is introduced only when labelled outcome data exists (Prompt 15).

## Architecture
- Implemented as a pure function `score_complaint(complaint, transactions, context, weights)` in `backend-scoring/app/risk/engine.py`.
- Zero Firestore dependency inside `score_complaint`, making it unit-testable in isolation and portable to Java (Stage 2) unchanged.
- Weights are loaded from `settings/global` in Firestore via `load_weights_from_firestore(db)`; if `settings/global` does not exist yet, documented defaults are used.

## Weighted Rules
| Rule Code | Default Weight | Condition |
|---|---:|---|
| `rapid_layering` | 20 | Funds moved onward within 60 minutes of receipt |
| `mule_hops` | 20 | 3 or more account-to-account hops in the chain |
| `velocity` | 15 | 3+ transactions from one account within 120 minutes |
| `night_hours` | 10 | Transfer between 23:00 and 05:00 IST |
| `amount_anomaly` | 15 | Amount >= 3x account's own median (0 pts & `"insufficient history"` if no history) |
| `repeat_beneficiary` | 15 | Destination account appears across >= 2 complaints |
| `geo_distance` | 15 | Transaction city differs from victim city or previous hop city |
| `complaint_linkage` | 20 | Destination account already named in another complaint |

## Score & Bands
- Total score is capped to `0–100`.
- Bands:
  - `low`: `< 40`
  - `medium`: `40–69`
  - `high`: `70–84`
  - `critical`: `>= 85`
