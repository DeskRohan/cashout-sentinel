# Firestore Data Model (Prompt 2 completes/verifies this)
Stable business IDs as document IDs (idempotent re-import); flat documents (Stage 2 SQL); money = INR number; createdAt/updatedAt via serverTimestamp(); accounts masked only; roles only in custom claims.
- users/{uid}: email, displayName, isActive, createdAt (NO role field)
- complaints/{complaintId}: reportedAt, crimeType, amount, victimCity, victimState, cityLower, status, importId, createdAt
- transactions/{txnId}: complaintId (nullable), fromAccountMasked, toAccountMasked, amount, channel, txnAt, city, cityLower
- atmLocations/{atmId}: bank, city, state, cityLower, latitude, longitude
- withdrawals/{withdrawalId}: atmId, accountMasked, amount, withdrawnAt, linkedComplaintId (nullable)
- riskScores/{runId_complaintId}: complaintId, runId, score 0-100, band, reasons[], hotspotCity, latitude, longitude, modelVersion, computedAt
- alerts/{alert_complaintId}: complaintId, hotspotCity, latitude, longitude, riskScore, band, status, assignedTo, slaDueAt, timestamps
- alertNotes/{autoId}: alertId, authorUid, text, createdAt
- imports/{autoId}: fileName, sha256, entity, row counts, importedBy, createdAt
- auditLogs/{autoId}: actorUid, actorEmail, action, entity, entityId, details, createdAt (append-only)
- settings/{docId}: global = thresholds/weights, integrations = webhook, statsGlobal = counters
- apiKeys/{autoId}: name, keyHash, createdBy, revokedAt, lastUsedAt
