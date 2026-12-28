"""Emulator integration tests for POST /scoring/run."""
import os
import pytest
from fastapi.testclient import TestClient

os.environ.setdefault("FIRESTORE_EMULATOR_HOST", "127.0.0.1:8080")
os.environ.setdefault("FIREBASE_PROJECT_ID", "cashout-sentinel-scoring-test")

from app.auth import get_current_user, get_firestore_client  # noqa: E402
from app.main import app  # noqa: E402

client = TestClient(app)


def _clear_collections():
    db = get_firestore_client()
    for col in ("complaints", "transactions", "atmLocations", "riskScores", "alerts", "auditLogs"):
        for d in db.collection(col).stream():
            d.reference.delete()


@pytest.fixture(autouse=True)
def clean_db():
    _clear_collections()
    app.dependency_overrides.clear()
    yield
    app.dependency_overrides.clear()
    _clear_collections()


def test_unauthenticated_rejected():
    res = client.post("/scoring/run")
    assert res.status_code == 401


def test_auditor_role_rejected():
    app.dependency_overrides[get_current_user] = lambda: {
        "uid": "aud-1",
        "email": "aud@test.local",
        "role": "auditor",
    }
    res = client.post("/scoring/run")
    assert res.status_code == 403


def test_empty_firestore_honest():
    app.dependency_overrides[get_current_user] = lambda: {
        "uid": "inv-1",
        "email": "inv@test.local",
        "role": "investigator",
    }
    res = client.post("/scoring/run")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "nothing_to_score"
    assert body["scored"] == 0


def test_scoring_creates_scores_and_idempotent_alerts():
    db = get_firestore_client()
    db.collection("atmLocations").document("ATM-1").set({
        "bank": "SBI",
        "city": "Delhi",
        "cityLower": "delhi",
        "latitude": 28.61,
        "longitude": 77.20,
    })
    # High-risk complaint (rapid_layering + mule_hops + velocity + night_hours + geo_distance >= 70)
    db.collection("complaints").document("CMP-HIGH").set({
        "status": "open",
        "victimCity": "Pune",
        "cityLower": "pune",
        "amount": 50000,
    })
    for i, ts in enumerate(["2026-12-01T18:30:00Z", "2026-12-01T18:45:00Z", "2026-12-01T19:00:00Z"]):
        db.collection("transactions").document(f"TXN-H-{i}").set({
            "complaintId": "CMP-HIGH",
            "fromAccountMasked": "****1111",
            "toAccountMasked": "****9999",
            "amount": 15000,
            "txnAt": ts,
            "city": "Delhi",
            "cityLower": "delhi",
        })

    # Low-risk complaint (no transactions -> score 0 < 70)
    db.collection("complaints").document("CMP-LOW").set({
        "status": "open",
        "victimCity": "Pune",
        "cityLower": "pune",
        "amount": 1000,
    })

    app.dependency_overrides[get_current_user] = lambda: {
        "uid": "inv-1",
        "email": "inv@test.local",
        "role": "investigator",
    }

    r1 = client.post("/scoring/run")
    assert r1.status_code == 200
    b1 = r1.json()
    assert b1["scored"] == 2
    assert b1["alertsCreated"] == 1
    assert b1["alertsUpdated"] == 0
    assert db.collection("alerts").document("alert_CMP-HIGH").get().exists
    assert not db.collection("alerts").document("alert_CMP-LOW").get().exists

    # Second run: zero duplicate alerts
    r2 = client.post("/scoring/run")
    assert r2.status_code == 200
    b2 = r2.json()
    assert b2["alertsCreated"] == 0
    assert b2["alertsUpdated"] == 1
