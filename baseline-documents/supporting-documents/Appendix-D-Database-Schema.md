# Appendix D Database Schema

Extracted from the 44-page SIH26184 spec PDF in this baseline folder. The PDF remains the master copy.

```text
Appendix D · Database schema document
 Table               Columns (type) — PK underlined in design, FK noted

 users               id (text PK), name, email unique, role enum, jurisdiction, bank_id FK nullable, active bool

 banks               id PK, name, code unique, nodal_email

 complaints          id PK, ncrp_ref unique, category, amount_inr numeric, channel, fraud_at timestamptz, reported_at,
                     city, status

 accounts            id PK, masked_number, bank_id FK, account_age_days int, kyc_cluster_hash, flag_count int

 transactions        id PK, complaint_id FK, from_account FK, to_account FK, amount_inr, channel, txn_at, hop_index
                     int

 atm_locations       id PK, bank_id FK, name, city, lat/lng (PostGIS point in Stage 2), is_24x7 bool, terminal_type
                     ATM/AEPS

 withdrawals         id PK, complaint_id FK, atm_id FK, amount_inr, withdrawn_at, confirmed bool

 predictions         id PK, complaint_id FK, version int, model_version, created_at, status

 prediction_items    id PK, prediction_id FK, atm_id FK, rank int, risk_score int, window_start/end, reasons text[]

 alerts              id PK, prediction_id FK, target_role, target_id, severity, status, created_at, ack_at, closed_at

 feedback            id PK, prediction_id FK, outcome enum, officer_id FK, note, created_at

 audit_log           id PK, user_id FK, action, entity, entity_id, created_at, ip_hash


Indexes: transactions(complaint_id, hop_index); predictions(complaint_id, version); alerts(status, severity);
atm_locations GiST geography index (Stage 2); audit_log(entity, entity_id). Constraints: risk_score 0-100
check; amounts positive; unique (complaint_id, version) on predictions.
```
