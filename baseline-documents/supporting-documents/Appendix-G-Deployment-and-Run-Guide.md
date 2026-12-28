# Appendix G Deployment and Run Guide

Extracted from the 44-page SIH26184 spec PDF in this baseline folder. The PDF remains the master copy.

```text
Appendix G · Deployment and run guide
Run Stage 1 locally (free)

  # 1) ML service
  cd ml-service
  python -m venv .venv && source .venv/bin/activate
  pip install -r requirements.txt
  python training/generate_synthetic.py   # or use data/sample
  python training/train.py                # prints hold-out metrics
  uvicorn app.main:app --reload --port 8000

  # 2) Frontend (new terminal)
  cd frontend
  npm install
  npm run dev        # http://localhost:5173

  # 3) Firebase: create project, enable Auth + Firestore,
  #    paste web config into frontend/.env (see below),
  #    set role custom claims for demo users.




Environment variables (names only — never commit real secrets)

  VITE_FIREBASE_API_KEY=      VITE_FIREBASE_AUTH_DOMAIN=
  VITE_FIREBASE_PROJECT_ID=   VITE_API_BASE_URL=
  ML_SERVICE_URL=             DATABASE_URL=   (Stage 2)
  JWT_SECRET=                 REDIS_URL=      (Stage 2)
  SMTP_HOST= SMTP_USER= SMTP_PASS=   ALERT_FROM_EMAIL=




Stage 2 / Docker

  docker compose up --build
  # frontend :5173 backend(Spring) :8080
  # ml-service :8000 postgres :5432 redis :6379



Deploy free: frontend → Firebase Hosting/Vercel; ML service → Render free tier or local Docker for demo
day. Verify the deployment guide on a clean machine before the demo (Week 4 exit criterion).
```
