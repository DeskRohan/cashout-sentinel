"""Machine ingestion endpoint (POST /ingest/{entity}) and signed webhook helper."""
import hashlib
import hmac
import json
import time
from fastapi import APIRouter, Header, HTTPException
from google.cloud import firestore as gcp_firestore
import httpx

from .auth import get_firestore_client

router = APIRouter(prefix="/ingest", tags=["ingest"])

ALLOWED_ENTITIES = {"complaints", "transactions", "atmLocations", "withdrawals"}
ID_FIELD = {
    "complaints": "complaintId",
    "transactions": "txnId",
    "atmLocations": "atmId",
    "withdrawals": "withdrawalId",
}
_RATE_WINDOW: dict[str, list[float]] = {}
RATE_LIMIT_PER_MIN = 60


def _mask_account(val: str) -> str:
    digits = "".join(c for c in str(val) if c.isdigit())
    return "****" if len(digits) <= 4 else f"****{digits[-4:]}"


def _verify_api_key(db, raw_key: str | None) -> tuple[str, str]:
    if not raw_key:
        raise HTTPException(status_code=401, detail="Missing X-API-Key")
    key_hash = hashlib.sha256(raw_key.encode("utf-8")).hexdigest()
    docs = list(db.collection("apiKeys").where("keyHash", "==", key_hash).limit(1).stream())
    if not docs:
        raise HTTPException(status_code=401, detail="Invalid API key")
    doc_snap = docs[0]
    data = doc_snap.to_dict() or {}
    if data.get("revokedAt") is not None:
        raise HTTPException(status_code=403, detail="API key revoked")

    now = time.time()
    hits = [t for t in _RATE_WINDOW.get(doc_snap.id, []) if now - t < 60]
    if len(hits) >= RATE_LIMIT_PER_MIN:
        raise HTTPException(status_code=429, detail="Rate limit exceeded")
    hits.append(now)
    _RATE_WINDOW[doc_snap.id] = hits

    doc_snap.reference.update({"lastUsedAt": gcp_firestore.SERVER_TIMESTAMP})
    return doc_snap.id, str(data.get("name") or doc_snap.id)


@router.post("/{entity}")
def ingest_entity(
    entity: str,
    records: list[dict],
    x_api_key: str | None = Header(default=None, alias="X-API-Key"),
):
    if entity not in ALLOWED_ENTITIES:
        raise HTTPException(status_code=400, detail="Unsupported entity")

    db = get_firestore_client()
    key_id, key_name = _verify_api_key(db, x_api_key)
    id_field = ID_FIELD[entity]

    accepted = 0
    skipped = 0
    rejected: list[dict] = []
    writes: list[tuple[str, dict]] = []

    for idx, rec in enumerate(records):
        doc_id = str(rec.get(id_field) or "").strip()
        if not doc_id:
            rejected.append({"index": idx, "reason": f"Missing {id_field}"})
            continue
        if db.collection(entity).document(doc_id).get().exists:
            skipped += 1
            continue

        clean = dict(rec)
        if entity == "transactions":
            clean["fromAccountMasked"] = _mask_account(clean.pop("fromAccount", clean.get("fromAccountMasked", "")))
            clean["toAccountMasked"] = _mask_account(clean.pop("toAccount", clean.get("toAccountMasked", "")))
        elif entity == "withdrawals":
            clean["accountMasked"] = _mask_account(clean.pop("account", clean.get("accountMasked", "")))
        if "city" in clean:
            clean["cityLower"] = str(clean["city"]).strip().lower()
        if "victimCity" in clean:
            clean["cityLower"] = str(clean["victimCity"]).strip().lower()
        clean["createdAt"] = gcp_firestore.SERVER_TIMESTAMP

        writes.append((doc_id, clean))
        accepted += 1

    for i in range(0, len(writes), 400):
        batch = db.batch()
        for doc_id, data in writes[i : i + 400]:
            batch.set(db.collection(entity).document(doc_id), data)
        batch.commit()

    db.collection("auditLogs").add({
        "actorUid": f"apikey:{key_id}",
        "actorEmail": key_name,
        "action": f"ingest.{entity}",
        "entity": entity,
        "entityId": key_name,
        "details": {"accepted": accepted, "skipped": skipped, "rejected": len(rejected)},
        "createdAt": gcp_firestore.SERVER_TIMESTAMP,
    })

    return {"accepted": accepted, "skipped": skipped, "rejected": rejected}


def send_critical_alert_webhook(db, payload: dict) -> int | None:
    """POST signed JSON to settings/integrations webhookUrl if configured."""
    snap = db.collection("settings").document("integrations").get()
    if not snap.exists:
        return None
    cfg = snap.to_dict() or {}
    url = str(cfg.get("webhookUrl") or "").strip()
    if not url:
        return None
    secret = str(cfg.get("webhookSecret") or "")
    body = json.dumps(payload, sort_keys=True).encode("utf-8")
    sig = hmac.new(secret.encode("utf-8"), body, hashlib.sha256).hexdigest()
    resp = httpx.post(
        url,
        content=body,
        headers={"Content-Type": "application/json", "X-CashOut-Signature": sig},
        timeout=5.0,
    )
    return resp.status_code
