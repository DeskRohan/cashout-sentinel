"""Emulator tests for GET /evaluation/metrics."""
import os
import pytest
from fastapi.testclient import TestClient

os.environ.setdefault("FIRESTORE_EMULATOR_HOST", "127.0.0.1:8080")
os.environ.setdefault("FIREBASE_PROJECT_ID", "cashout-sentinel-eval-test")

from app.auth import get_current_user, get_firestore_client  # noqa: E402
from app.main import app  # noqa: E402

client = TestClient(app)


def _clear():
    db = get_firestore_client()
    for col in ("alerts", "withdrawals"):
        for d in db.collection(col).stream():
            d.reference.delete()


@pytest.fixture(autouse=True)
def clean_db():
    _clear()
    app.dependency_overrides.clear()
    yield
    app.dependency_overrides.clear()
    _clear()


def test_unauthenticated_evaluation_rejected():
    res = client.get("/evaluation/metrics")
    assert res.status_code == 401


def test_insufficient_data_below_threshold():
    db = get_firestore_client()
    db.collection("alerts").document("alert_1").set({
        "complaintId": "C1",
        "band": "high",
        "outcomeLabel": "confirmed",
    })
    app.dependency_overrides[get_current_user] = lambda: {"uid": "u1", "role": "auditor"}
    res = client.get("/evaluation/metrics")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "insufficient_data"
    assert body["totalLabels"] == 1
    assert body["minRequired"] == 30
    assert "precision" not in body


def test_metrics_computed_when_enough_labels():
    db = get_firestore_client()
    for i in range(30):
        db.collection("alerts").document(f"alert_{i}").set({
            "complaintId": f"C{i}",
            "band": "high",
            "outcomeLabel": "confirmed" if i < 24 else "false_alarm",
        })
    app.dependency_overrides[get_current_user] = lambda: {"uid": "u1", "role": "investigator"}
    res = client.get("/evaluation/metrics")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "ok"
    assert body["totalLabels"] == 30
    assert body["confusion"]["tp"] == 24
    assert body["confusion"]["fp"] == 6
    assert body["precision"] == 0.8
