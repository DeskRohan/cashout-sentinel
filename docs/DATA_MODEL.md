# CashOut Sentinel — Firestore Data Model (Stage 1)

## Model Rules
- **Stable business IDs** as document IDs where applicable (enables idempotent re-imports).
- **Flat documents** (maps cleanly 1:1 to Stage 2 SQL tables).
- **Money** stored as INR `number`.
- **Timestamps**: `createdAt` / `updatedAt` written via `serverTimestamp()`.
- **Account masking**: All bank/card/wallet accounts masked before storage (e.g. `XXXX1234`), never raw.
- **Roles**: Stored ONLY in Firebase Auth custom claims (`request.auth.token.role`), never in Firestore `users/{uid}` documents.

---

## Collections (12)

### 1. `users/{uid}`
- **Document ID**: Firebase Auth `uid`
- **Fields**: `email` (`string`), `displayName` (`string`), `isActive` (`boolean`), `createdAt` (`timestamp`)
- **Note**: NO `role` field. Role is a custom claim.
- **Example format**: `{ "email": "<email>", "displayName": "<name>", "isActive": true, "createdAt": "<serverTimestamp>" }`

### 2. `complaints/{complaintId}`
- **Document ID**: `complaintId` (business ID, e.g. NCRP complaint ID)
- **Fields**: `reportedAt` (`timestamp`), `crimeType` (`string`), `amount` (`number`, INR), `victimCity` (`string`), `victimState` (`string`), `cityLower` (`string`), `status` (`string`), `importId` (`string`), `createdAt` (`timestamp`)
- **Example format**: `{ "reportedAt": "<timestamp>", "crimeType": "<type>", "amount": 0, "victimCity": "<city>", "victimState": "<state>", "cityLower": "<city_lower>", "status": "<status>", "importId": "<importId>", "createdAt": "<serverTimestamp>" }`

### 3. `transactions/{txnId}`
- **Document ID**: `txnId` (business transaction ID)
- **Fields**: `complaintId` (`string | null`), `fromAccountMasked` (`string`), `toAccountMasked` (`string`), `amount` (`number`, INR), `channel` (`string`), `txnAt` (`timestamp`), `city` (`string`), `cityLower` (`string`)
- **Example format**: `{ "complaintId": "<complaintId|null>", "fromAccountMasked": "XXXX0000", "toAccountMasked": "XXXX0000", "amount": 0, "channel": "<channel>", "txnAt": "<timestamp>", "city": "<city>", "cityLower": "<city_lower>" }`

### 4. `atmLocations/{atmId}`
- **Document ID**: `atmId` (business ATM terminal ID)
- **Fields**: `bank` (`string`), `city` (`string`), `state` (`string`), `cityLower` (`string`), `latitude` (`number`), `longitude` (`number`)
- **Example format**: `{ "bank": "<bank>", "city": "<city>", "state": "<state>", "cityLower": "<city_lower>", "latitude": 0.0, "longitude": 0.0 }`

### 5. `withdrawals/{withdrawalId}`
- **Document ID**: `withdrawalId` (business withdrawal ID)
- **Fields**: `atmId` (`string`), `accountMasked` (`string`), `amount` (`number`, INR), `withdrawnAt` (`timestamp`), `linkedComplaintId` (`string | null`)
- **Example format**: `{ "atmId": "<atmId>", "accountMasked": "XXXX0000", "amount": 0, "withdrawnAt": "<timestamp>", "linkedComplaintId": "<complaintId|null>" }`

### 6. `riskScores/{runId_complaintId}`
- **Document ID**: `{runId}_{complaintId}`
- **Fields**: `complaintId` (`string`), `runId` (`string`), `score` (`number`, 0–100), `band` (`string`), `reasons` (`array<string>`), `hotspotCity` (`string`), `latitude` (`number`), `longitude` (`number`), `modelVersion` (`string`), `computedAt` (`timestamp`)
- **Example format**: `{ "complaintId": "<complaintId>", "runId": "<runId>", "score": 0, "band": "<low|medium|high|critical>", "reasons": ["<reason>"], "hotspotCity": "<city>", "latitude": 0.0, "longitude": 0.0, "modelVersion": "<version>", "computedAt": "<serverTimestamp>" }`

### 7. `alerts/{alert_complaintId}`
- **Document ID**: `alert_{complaintId}`
- **Fields**: `complaintId` (`string`), `hotspotCity` (`string`), `latitude` (`number`), `longitude` (`number`), `riskScore` (`number`), `band` (`string`), `status` (`string`), `assignedTo` (`string | null`), `slaDueAt` (`timestamp`), `createdAt` (`timestamp`), `updatedAt` (`timestamp`)
- **Example format**: `{ "complaintId": "<complaintId>", "hotspotCity": "<city>", "latitude": 0.0, "longitude": 0.0, "riskScore": 0, "band": "<band>", "status": "<open|acknowledged|resolved>", "assignedTo": "<uid|null>", "slaDueAt": "<timestamp>", "createdAt": "<serverTimestamp>", "updatedAt": "<serverTimestamp>" }`

### 8. `alertNotes/{autoId}`
- **Document ID**: Firestore auto-ID
- **Fields**: `alertId` (`string`), `authorUid` (`string`), `text` (`string`), `createdAt` (`timestamp`)
- **Example format**: `{ "alertId": "alert_<complaintId>", "authorUid": "<uid>", "text": "<note>", "createdAt": "<serverTimestamp>" }`

### 9. `imports/{autoId}`
- **Document ID**: Firestore auto-ID
- **Fields**: `fileName` (`string`), `sha256` (`string`), `entity` (`string`), `totalRows` (`number`), `insertedRows` (`number`), `skippedRows` (`number`), `importedBy` (`string`), `createdAt` (`timestamp`)
- **Example format**: `{ "fileName": "<file.csv>", "sha256": "<hex>", "entity": "<complaints|transactions|atmLocations|withdrawals>", "totalRows": 0, "insertedRows": 0, "skippedRows": 0, "importedBy": "<uid>", "createdAt": "<serverTimestamp>" }`

### 10. `auditLogs/{autoId}` (append-only)
- **Document ID**: Firestore auto-ID
- **Fields**: `actorUid` (`string`), `actorEmail` (`string`), `action` (`string`), `entity` (`string`), `entityId` (`string`), `details` (`map`), `createdAt` (`timestamp`)
- **Example format**: `{ "actorUid": "<uid>", "actorEmail": "<email>", "action": "<action>", "entity": "<collection>", "entityId": "<docId>", "details": {}, "createdAt": "<serverTimestamp>" }`

### 11. `settings/{docId}`
- **Document ID**: `global` (thresholds/weights), `integrations` (webhook config), `statsGlobal` (computed counters)
- **Example format**: `{ "updatedAt": "<serverTimestamp>" }`

### 12. `apiKeys/{autoId}`
- **Document ID**: Firestore auto-ID
- **Fields**: `name` (`string`), `keyHash` (`string`), `createdBy` (`string`), `revokedAt` (`timestamp | null`), `lastUsedAt` (`timestamp | null`)
- **Example format**: `{ "name": "<key_name>", "keyHash": "<sha256>", "createdBy": "<uid>", "revokedAt": null, "lastUsedAt": null }`

---

## Composite Indexes (`firestore.indexes.json`)
1. `complaints`: `status` (ASC) + `reportedAt` (DESC) — filter complaints by status, newest first.
2. `transactions`: `complaintId` (ASC) + `txnAt` (ASC) — chronological transaction trail per complaint.
3. `alerts`: `status` (ASC) + `riskScore` (DESC) — open/active alerts ranked by highest risk score.
4. `alerts`: `assignedTo` (ASC) + `status` (ASC) — investigator's assigned alerts by status.
5. `riskScores`: `runId` (ASC) + `score` (DESC) — top-scored hotspots for a scoring run.
6. `withdrawals`: `linkedComplaintId` (ASC) + `withdrawnAt` (ASC) — chronological withdrawals linked to a complaint.
7. `auditLogs`: `entity` (ASC) + `createdAt` (DESC) — audit trail per entity type, newest first.
