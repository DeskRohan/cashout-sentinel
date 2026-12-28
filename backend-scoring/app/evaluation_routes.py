"""Evaluation metrics endpoint: GET /evaluation/metrics."""
from fastapi import APIRouter, Depends

from .auth import get_current_user, get_firestore_client

router = APIRouter(prefix="/evaluation", tags=["evaluation"])

MIN_LABELS = 30


@router.get("/metrics")
def get_evaluation_metrics(_user: dict = Depends(get_current_user)):
    db = get_firestore_client()

    # Gather linked withdrawals by complaintId
    wd_by_complaint: dict[str, list[dict]] = {}
    for d in db.collection("withdrawals").stream():
        w = d.to_dict() or {}
        cid = w.get("linkedComplaintId")
        if cid:
            wd_by_complaint.setdefault(str(cid), []).append(w)

    tp = fp = fn = tn = 0
    lead_minutes: list[float] = []
    band_stats: dict[str, dict[str, int]] = {}

    for d in db.collection("alerts").stream():
        a = d.to_dict() or {}
        cid = str(a.get("complaintId") or "")
        band = str(a.get("band") or "unknown")
        label = a.get("outcomeLabel")
        has_wd = cid in wd_by_complaint

        if not label and not has_wd:
            continue

        confirmed = label == "confirmed" or has_wd
        predicted_pos = True  # alert was raised

        if predicted_pos and confirmed:
            tp += 1
            band_stats.setdefault(band, {"total": 0, "hits": 0})
            band_stats[band]["total"] += 1
            band_stats[band]["hits"] += 1
        elif predicted_pos and not confirmed:
            fp += 1
            band_stats.setdefault(band, {"total": 0, "hits": 0})
            band_stats[band]["total"] += 1

        # Lead time: alert createdAt to first linked withdrawal withdrawnAt
        created_at = a.get("createdAt")
        if has_wd and created_at and hasattr(created_at, "timestamp"):
            for w in wd_by_complaint[cid]:
                w_at = w.get("withdrawnAt")
                if w_at and hasattr(w_at, "timestamp"):
                    diff_min = (w_at.timestamp() - created_at.timestamp()) / 60.0
                    lead_minutes.append(diff_min)
                    break

    total_labels = tp + fp + fn + tn
    if total_labels < MIN_LABELS:
        return {
            "status": "insufficient_data",
            "totalLabels": total_labels,
            "minRequired": MIN_LABELS,
            "confusion": {"tp": tp, "fp": fp, "fn": fn, "tn": tn},
        }

    precision = tp / (tp + fp) if (tp + fp) > 0 else 0.0
    recall = tp / (tp + fn) if (tp + fn) > 0 else 0.0
    false_alarm_rate = fp / (fp + tn) if (fp + tn) > 0 else (fp / total_labels)
    avg_lead = sum(lead_minutes) / len(lead_minutes) if lead_minutes else None
    per_band = {
        b: round(v["hits"] / v["total"], 4) if v["total"] > 0 else 0.0
        for b, v in band_stats.items()
    }

    return {
        "status": "ok",
        "totalLabels": total_labels,
        "minRequired": MIN_LABELS,
        "precision": round(precision, 4),
        "recall": round(recall, 4),
        "falseAlarmRate": round(false_alarm_rate, 4),
        "avgLeadTimeMinutes": round(avg_lead, 2) if avg_lead is not None else None,
        "confusion": {"tp": tp, "fp": fp, "fn": fn, "tn": tn},
        "perBandHitRate": per_band,
    }
