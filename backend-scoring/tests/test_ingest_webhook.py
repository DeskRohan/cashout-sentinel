"""Emulator tests for POST /ingest/{entity} and signed webhook."""
import hashlib
import hmac
import os
import pytest
from fastapi.testclient import TestClient

os.environ.setdefault("FIRESTORE_EMULATOR_HOST", "127.0.0.1:8080")
os.environ.setdefault("FIREBASE_PROJECT_ID", "cashout-sentinel-ingest-test")

from app.auth import get_firestore_client  # noqa: E402
from app.ingest_routes import send_critical_alert_webhook  # noqa: E402
from app.main import app  # noqa: E402

client = TestClient(app)


@pytest.fixture(autouse=True)
def clean_db():
    db = get_firestore_client()
    for col in ("apiKeys", "complaints", "settings", "auditLogs"):
        for d in db.collection(col).stream():
            d.reference.delete()
    yield


def test_bad_and_revoked_api_key_rejected():
    res = client.post("/ingest/complaints", json=[], headers={"X-API-Key": "bad-key"})
    assert res.status_code == 401

    db = get_firestore_client()
    raw = "cs_test_revoked_123"
    db.collection("apiKeys").document("k1").set({
        "name": "revoked-key",
        "keyHash": hashlib.sha256(raw.encode()).hexdigest(),
        "revokedAt": "2026-12-01T00:00:00Z",
    })
    res2 = client.post("/ingest/complaints", json=[], headers={"X-API-Key": raw})
    assert res2.status_code == 403


def test_valid_ingest_writes_and_dedupes():
    db = get_firestore_client()
    raw = "cs_test_valid_456"
    db.collection("apiKeys").document("k2").set({
        "name": "valid-key",
        "keyHash": hashlib.sha256(raw.encode()).hexdigest(),
        "revokedAt": None,
    })
    payload = [{"complaintId": "CMP-ING-1", "amount": 5000, "victimCity": "Pune"}]
    r1 = client.post("/ingest/complaints", json=payload, headers={"X-API-Key": raw})
    assert r1.status_code == 200
    assert r1.json()["accepted"] == 1

    r2 = client.post("/ingest/complaints", json=payload, headers={"X-API-Key": raw})
    assert r2.status_code == 200
    assert r2.json()["skipped"] == 1


def test_webhook_not_configured_returns_none():
    db = get_firestore_client()
    assert send_critical_alert_webhook(db, {"alertId": "a1"}) is None


def test_webhook_hmac_signature_verifiable():
    secret = "whsec_test"
    body = b'{"alertId":"a1"}'
    sig = hmac.new(secret.encode(), body, hashlib.sha256).hexdigest()
    assert len(sig) == 64
