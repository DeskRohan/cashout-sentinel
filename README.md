# CashOut Sentinel (SIH26184)

Predictive cash-withdrawal hotspot intelligence for cybercrime complaints (MHA / I4C). CashOut Sentinel forecasts likely cash-withdrawal locations in advance so law enforcement agencies and banks can intervene proactively.

## Stage 1 Stack
- **Frontend**: React, Vite, TypeScript, Tailwind CSS, React Router, Leaflet/OpenStreetMap, Recharts (Firebase Hosting)
- **Database & Auth**: Cloud Firestore & Firebase Authentication (custom-claim roles)
- **Scoring Service**: Stateless Python FastAPI service (Firebase ID token verification + Admin SDK; no other database)
- **Testing & Local Dev**: Firebase Emulator Suite, Vitest, `@firebase/rules-unit-testing`, pytest, Playwright

## Stage 2 Note
After 2–3 months (once Java/SQL/Spring Boot are learned), the backend will be rebuilt as Spring Boot + SQL, mapping Firestore collections to SQL tables while keeping the same frontend, CSV schemas, risk rules, and checklists.

## How to Run (Local Development)
1. **Start Firebase Emulators** (from repo root):
   ```powershell
   firebase emulators:start
   ```
   - Emulator UI: `http://localhost:4000`
   - Hosting Emulator: `http://localhost:5000`
   - Firestore Emulator: `localhost:8080`
   - Auth Emulator: `localhost:9099`

2. **Start Scoring Service** (in `backend-scoring/`):
   ```powershell
   $env:FIRESTORE_EMULATOR_HOST="localhost:8080"
   $env:FIREBASE_PROJECT_ID="cashout-sentinel-dev"
   uvicorn app.main:app --reload --port 8000
   ```
   - Health endpoint: `http://localhost:8000/health`

3. **Start Frontend** (in `frontend/`):
   ```powershell
   npm install
   npm run dev
   ```
   - Frontend URL: `http://localhost:5173`

## First Admin Setup
1. Create your first user in **Firebase Console > Authentication** (or in the local Auth Emulator UI at `http://localhost:4000/auth`).
2. Run the trusted Admin SDK claim script (keep your service-account key outside the repo):
   ```powershell
   $env:GOOGLE_APPLICATION_CREDENTIALS="C:\path\to\service-account.json"
   node scripts/set-admin-claim.mjs <uid-or-email> admin
   ```
   (For local Auth Emulator: set `$env:FIREBASE_AUTH_EMULATOR_HOST="localhost:9099"` and `$env:FIREBASE_PROJECT_ID="cashout-sentinel"` instead of `GOOGLE_APPLICATION_CREDENTIALS`.)
3. Re-login in the web app so the new custom claim appears in your ID token.

## Honest Note
Live NCRP, bank, and ATM feeds require an official data-sharing agreement with I4C/banks/NPCI. In Stage 1, data is ingested via CSV upload and API connectors designed to plug into live feeds later.
