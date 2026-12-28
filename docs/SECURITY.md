# CashOut Sentinel — Security Hardening & Audit

## 1. Firestore Security Rules
- **Deny-by-default**: `match /{document=**} { allow read, write: if false; }`
- **RBAC**: Roles (`admin`, `investigator`, `bankOfficer`, `auditor`) are read exclusively from `request.auth.token.role` (Firebase Auth custom claims).
- **Immutable collections**: `auditLogs`, `imports`, and `alertNotes` are append-only (`update, delete: if false`).
- **Server-only writes**: `riskScores` denies all client writes (written only by FastAPI Admin SDK).
- **Alert state machine**: `alerts` enforces legal status transitions and restricted field diffs per role.

## 2. Firebase App Check
- Configured in `frontend/src/lib/firebase.ts` using `ReCaptchaV3Provider` when `VITE_RECAPTCHA_SITE_KEY` is set.
- **Rollout**: Run in **monitoring mode** in Firebase Console > App Check first; enforce for Firestore/Auth only after verifying legitimate traffic has no token errors.

## 3. Hosting & API Hardening
- `firebase.json` sets `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, and `Content-Security-Policy`.
- FastAPI scoring service: ID-token verification on all user/admin/scoring/evaluation endpoints, SHA-256 API key verification + per-key rate limiting (`60 req/min`) on `/ingest/{entity}`, and strict CORS.

## 4. Data & Export Safety
- **Account masking**: Bank/card accounts are masked (`****1234`) before Firestore storage, in UI, and in exports.
- **CSV formula injection**: Exported cells starting with `=`, `+`, `-`, `@`, `\t`, or `\r` are prefixed with `'` in `frontend/src/services/reporting.ts`.
- **Secrets**: Service-account keys are never committed (`.gitignore` excludes `*service-account*.json`, `.env`). Webhook secrets in `settings/integrations` should move to server environment variables as the product scales.

## 5. Audit Logs Trust Boundary (Honest Note)
- **Client-written entries** (login, logout, manual record create, alert transitions, CSV import/export) are enforced by Security Rules (`actorUid == request.auth.uid`, append-only), which prevents impersonation and tampering after write, but a modified client could omit logging an action.
- **Server-written entries** (scoring runs, API key ingestion, admin user management) are written by the trusted FastAPI Admin SDK and are tamper-resistant.
