# CashOut Sentinel — Project Context (SIH26184)

## 1. Product & 4 Deliverables
CashOut Sentinel is a predictive analytics framework for cybercrime complaints (SIH26184, MHA / I4C) that forecasts likely cash-withdrawal locations in advance so law enforcement agencies and banks can intervene proactively.

Deliverables:
1. **Predictive Analytics Engine**: AI/ML scoring of candidate ATMs/areas (0–100 risk score with plain-language reason codes and hotspot clustering).
2. **GIS Risk Heatmap Dashboard**: Interactive map of real-time and potential risk zones with drill-down filters by time, location, and crime category.
3. **Law-Enforcement Interface**: Role-based case view, intelligence reports, evidence documentation/export with SHA-256 hash, and full audit log.
4. **Alert & Notification System**: Real-time alerts to LEAs, bank nodal officers, and I4C officers.

Spec: [SIH26184-Complete-Project-Details.pdf](file:///c:/Users/simpl/OneDrive/Documents/battleFeild/cashout-sentinel/docs/SIH26184-Complete-Project-Details.pdf)

## 2. Stage 1 Stack (Now)
- **Frontend**: React + Vite + TypeScript + Tailwind CSS + React Router + Leaflet/OpenStreetMap + Recharts, deployed on Firebase Hosting.
- **Database**: Cloud Firestore.
- **Authentication**: Firebase Authentication (email/password, Google optional) with custom-claim roles.
- **Backend Scoring Service**: Small stateless FastAPI scoring service ONLY for scoring, evaluation, and admin endpoints (verifies Firebase ID tokens, uses Firebase Admin SDK to access Firestore) — no other database.
- **Local Dev & Testing**: Firebase Emulator Suite for dev/tests; Vitest, `@firebase/rules-unit-testing`, pytest, and Playwright.

## 3. Directory Structure
- `frontend/src/lib/firebase.ts` — Firebase app, Auth, and Firestore initialization.
- `frontend/src/services/` — ALL Firestore and Auth calls live here, never in UI components/pages.
- `frontend/src/pages/` & `frontend/src/components/` — UI pages and components.
- `backend-scoring/app/` — Stateless FastAPI scoring, evaluation, and admin service.
- `scripts/set-admin-claim.mjs` — Trusted Admin SDK script for setting custom-claim roles.
- `firebase.json`, `firestore.rules`, `firestore.indexes.json` — Firebase configuration, Security Rules, and indexes.
- `docs/` — Project specifications and documentation.

## 4. Firestore Collections
`users`, `complaints`, `transactions`, `atmLocations`, `withdrawals`, `riskScores`, `alerts`, `alertNotes`, `imports`, `auditLogs`, `settings`, `apiKeys`

## 5. Stage 2 Note (After 2–3 Months)
Once Java, SQL, and Spring Boot are learned, rebuild the backend as Spring Boot + SQL, mapping Firestore collections to relational tables while keeping the same frontend, CSV schemas, risk rules, and checklists.
Design for Stage 2 now:
- Use stable IDs.
- Keep documents flat.
- Maintain strict service-layer isolation (`frontend/src/services/`).

## 6. Golden Rules
No dummy/seed/mock/sample/demo data - app starts empty, honest empty states. Every number/chart/score/hotspot computed from Firestore. No TODOs, no fake success (no pretend SMS/email). Accounts masked before storage, in UI and logs. Roles ONLY in custom claims via trusted Admin SDK script/endpoint, never client-writable. Security Rules enforce per-collection access. Service-account keys never in git. Small steps: one prompt, tests, report, stop.
