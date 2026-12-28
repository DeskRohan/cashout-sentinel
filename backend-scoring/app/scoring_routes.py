"""Scoring pipeline endpoint: POST /scoring/run."""
from datetime import datetime, timedelta, timezone
from uuid import uuid4
from fastapi import APIRouter, Depends
from google.cloud import firestore as gcp_firestore

from .auth import get_firestore_client, require_staff
from .risk.engine import score_complaint
from .risk.settings_loader import load_weights_from_firestore

router = APIRouter(prefix="/scoring", tags=["scoring"])

DEFAULT_ALERT_THRESHOLD = 70


@router.post("/run")
def run_scoring(actor: dict = Depends(require_staff)):
    db = get_firestore_client()

    complaints = [
        {"complaintId": d.id, **(d.to_dict() or {})}
        for d in db.collection("complaints").where("status", "==", "open").stream()
    ]
    if not complaints:
        return {
            "status": "nothing_to_score",
            "scored": 0,
            "alertsCreated": 0,
            "alertsUpdated": 0,
        }

    weights, using_defaults = load_weights_from_firestore(db)
    threshold = DEFAULT_ALERT_THRESHOLD
    if not using_defaults:
        snap = db.collection("settings").document("global").get()
        if snap.exists:
            threshold = int((snap.to_dict() or {}).get("alertThreshold", DEFAULT_ALERT_THRESHOLD))

    # Load ATMs keyed by cityLower for hotspot coordinates
    atm_by_city: dict[str, dict] = {}
    for d in db.collection("atmLocations").stream():
        data = d.to_dict() or {}
        cl = str(data.get("cityLower") or data.get("city") or "").strip().lower()
        if cl and cl not in atm_by_city:
            atm_by_city[cl] = data

    # Load transactions grouped by complaintId
    txns_by_complaint: dict[str, list[dict]] = {}
    beneficiary_complaints: dict[str, set[str]] = {}
    for d in db.collection("transactions").stream():
        t = d.to_dict() or {}
        cid = t.get("complaintId")
        if cid:
            txns_by_complaint.setdefault(str(cid), []).append(t)
            to_acct = str(t.get("toAccountMasked") or "")
            if to_acct:
                beneficiary_complaints.setdefault(to_acct, set()).add(str(cid))

    beneficiary_counts = {k: len(v) for k, v in beneficiary_complaints.items()}
    run_id = f"run-{uuid4().hex[:12]}"

    score_writes: list[tuple[str, dict]] = []
    alert_ops: list[tuple[str, dict, bool]] = []
    alerts_created = 0
    alerts_updated = 0

    for c in complaints:
        cid = c["complaintId"]
        c_txns = txns_by_complaint.get(cid, [])
        res = score_complaint(
            c,
            c_txns,
            context={"beneficiary_complaint_counts": beneficiary_counts},
            weights=weights,
        )

        # Resolve hotspotCity + coordinates from matching transaction/ATM city
        hotspot_city = str(c.get("victimCity") or "")
        for t in reversed(c_txns):
            if t.get("city"):
                hotspot_city = str(t["city"])
                break
        atm = atm_by_city.get(hotspot_city.strip().lower(), {})
        lat = float(atm.get("latitude", 0.0))
        lng = float(atm.get("longitude", 0.0))

        score_doc_id = f"{run_id}_{cid}"
        score_writes.append((
            score_doc_id,
            {
                "complaintId": cid,
                "runId": run_id,
                "score": res["score"],
                "band": res["band"],
                "reasons": res["reasons"],
                "hotspotCity": hotspot_city,
                "latitude": lat,
                "longitude": lng,
                "modelVersion": res["modelVersion"],
                "computedAt": gcp_firestore.SERVER_TIMESTAMP,
            },
        ))

        if res["score"] >= threshold:
            alert_id = f"alert_{cid}"
            alert_ref = db.collection("alerts").document(alert_id)
            exists = alert_ref.get().exists
            if exists:
                alerts_updated += 1
            else:
                alerts_created += 1
            sla_due = datetime.now(timezone.utc) + timedelta(hours=4)
            payload = {
                "complaintId": cid,
                "hotspotCity": hotspot_city,
                "latitude": lat,
                "longitude": lng,
                "riskScore": res["score"],
                "band": res["band"],
                "status": "open",
                "slaDueAt": sla_due,
                "updatedAt": gcp_firestore.SERVER_TIMESTAMP,
            }
            if not exists:
                payload["assignedTo"] = None
                payload["createdAt"] = gcp_firestore.SERVER_TIMESTAMP
            alert_ops.append((alert_id, payload, exists))

    # Write riskScores in chunks of 400
    for i in range(0, len(score_writes), 400):
        batch = db.batch()
        for doc_id, data in score_writes[i : i + 400]:
            batch.set(db.collection("riskScores").document(doc_id), data)
        batch.commit()

    # Write alerts in chunks of 400
    for i in range(0, len(alert_ops), 400):
        batch = db.batch()
        for doc_id, data, exists in alert_ops[i : i + 400]:
            ref = db.collection("alerts").document(doc_id)
            if exists:
                batch.set(ref, data, merge=True)
            else:
                batch.set(ref, data)
        batch.commit()

    db.collection("auditLogs").add({
        "actorUid": actor.get("uid", ""),
        "actorEmail": actor.get("email", ""),
        "action": "scoring.run",
        "entity": "riskScores",
        "entityId": run_id,
        "details": {
            "scored": len(score_writes),
            "alertsCreated": alerts_created,
            "alertsUpdated": alerts_updated,
            "usingDefaultSettings": using_defaults,
        },
        "createdAt": gcp_firestore.SERVER_TIMESTAMP,
    })

    return {
        "status": "ok",
        "runId": run_id,
        "scored": len(score_writes),
        "alertsCreated": alerts_created,
        "alertsUpdated": alerts_updated,
        "usingDefaultSettings": using_defaults,
    }


@router.post("/case/{complaint_id}")
def rescore_case(complaint_id: str, actor: dict = Depends(require_staff)):
    db = get_firestore_client()
    comp_snap = db.collection("complaints").document(complaint_id).get()
    if not comp_snap.exists:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Complaint not found")

    c = {"complaintId": complaint_id, **(comp_snap.to_dict() or {})}
    c_txns = [
        d.to_dict() or {}
        for d in db.collection("transactions").where("complaintId", "==", complaint_id).stream()
    ]
    weights, _ = load_weights_from_firestore(db)
    res = score_complaint(c, c_txns, weights=weights)

    hotspot_city = str(c.get("victimCity") or "")
    for t in reversed(c_txns):
        if t.get("city"):
            hotspot_city = str(t["city"])
            break

    lat, lng = 0.0, 0.0
    if hotspot_city:
        for d in db.collection("atmLocations").where("cityLower", "==", hotspot_city.strip().lower()).limit(1).stream():
            atm = d.to_dict() or {}
            lat = float(atm.get("latitude", 0.0))
            lng = float(atm.get("longitude", 0.0))

    run_id = f"run-{uuid4().hex[:12]}"
    db.collection("riskScores").document(f"{run_id}_{complaint_id}").set({
        "complaintId": complaint_id,
        "runId": run_id,
        "score": res["score"],
        "band": res["band"],
        "reasons": res["reasons"],
        "hotspotCity": hotspot_city,
        "latitude": lat,
        "longitude": lng,
        "modelVersion": res["modelVersion"],
        "computedAt": gcp_firestore.SERVER_TIMESTAMP,
    })

    db.collection("auditLogs").add({
        "actorUid": actor.get("uid", ""),
        "actorEmail": actor.get("email", ""),
        "action": "scoring.case",
        "entity": "complaints",
        "entityId": complaint_id,
        "details": {"runId": run_id, "score": res["score"], "band": res["band"]},
        "createdAt": gcp_firestore.SERVER_TIMESTAMP,
    })

    return {
        "status": "ok",
        "runId": run_id,
        "complaintId": complaint_id,
        "score": res["score"],
        "band": res["band"],
        "reasons": res["reasons"],
    }
