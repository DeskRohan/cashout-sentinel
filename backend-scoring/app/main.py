"""CashOut Sentinel scoring service.
Stateless compute only: verifies Firebase ID tokens, reads/writes Firestore
via Admin SDK. No separate database."""
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from .admin_routes import router as admin_router
from .auth import get_firestore_client
from .evaluation_routes import router as evaluation_router
from .ingest_routes import router as ingest_router
from .scoring_routes import router as scoring_router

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

app.include_router(admin_router)
app.include_router(scoring_router)
app.include_router(evaluation_router)
app.include_router(ingest_router)


@app.get("/health")
def health():
    try:
        db = get_firestore_client()
        list(db.collection("_health").limit(1).stream())
        return {"status": "ok", "firestore": "connected"}
    except Exception as exc:
        raise HTTPException(
            status_code=503,
            detail={"status": "error", "firestore": "unreachable", "message": str(exc)},
        ) from exc
