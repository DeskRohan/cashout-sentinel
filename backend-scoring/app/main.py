"""CashOut Sentinel scoring service — starter (Prompt 1: health only).
Stateless compute only: verifies Firebase ID tokens, reads/writes Firestore
via Admin SDK. No separate database."""
import os
import firebase_admin
from firebase_admin import firestore
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(title="CashOut Sentinel Scoring Service")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:5000",
        "http://127.0.0.1:5000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def _get_firestore_client():
    if not firebase_admin._apps:
        project_id = os.environ.get("FIREBASE_PROJECT_ID") or os.environ.get(
            "GOOGLE_CLOUD_PROJECT"
        )
        options = {"projectId": project_id} if project_id else None
        firebase_admin.initialize_app(options=options)
    return firestore.client()


@app.get("/health")
def health():
    try:
        db = _get_firestore_client()
        # Real Firestore round-trip (emulator when FIRESTORE_EMULATOR_HOST is set)
        list(db.collection("_health").limit(1).stream())
        return {"status": "ok", "firestore": "connected"}
    except Exception as exc:
        raise HTTPException(
            status_code=503,
            detail={"status": "error", "firestore": "unreachable", "message": str(exc)},
        ) from exc
