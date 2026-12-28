"""Explainable rule/feature risk engine for CashOut Sentinel.

Pure function over plain data (complaint + transactions + optional context + weights)
so it is unit-testable without Firestore and portable to Java in Stage 2.

Note: This is a deterministic rule/feature engine; a trained ML model comes
only when labelled outcome data exists (Prompt 15).
"""
from datetime import datetime, timedelta, timezone
from typing import Any

IST = timezone(timedelta(hours=5, minutes=30))

DEFAULT_WEIGHTS: dict[str, int] = {
    "rapid_layering": 20,
    "mule_hops": 20,
    "velocity": 15,
    "night_hours": 10,
    "amount_anomaly": 15,
    "repeat_beneficiary": 15,
    "geo_distance": 15,
    "complaint_linkage": 20,
}


def _parse_dt(val: Any) -> datetime | None:
    if isinstance(val, datetime):
        return val if val.tzinfo else val.replace(tzinfo=timezone.utc)
    if isinstance(val, str) and val:
        s = val.replace("Z", "+00:00")
        try:
            dt = datetime.fromisoformat(s)
            return dt if dt.tzinfo else dt.replace(tzinfo=timezone.utc)
        except ValueError:
            return None
    return None


def _band(score: int) -> str:
    if score >= 85:
        return "critical"
    if score >= 70:
        return "high"
    if score >= 40:
        return "medium"
    return "low"


def score_complaint(
    complaint: dict[str, Any],
    transactions: list[dict[str, Any]],
    context: dict[str, Any] | None = None,
    weights: dict[str, int] | None = None,
) -> dict[str, Any]:
    w = {**DEFAULT_WEIGHTS, **(weights or {})}
    ctx = context or {}
    txns = sorted(
        transactions,
        key=lambda t: _parse_dt(t.get("txnAt")) or datetime.min.replace(tzinfo=timezone.utc),
    )

    rules: list[dict[str, Any]] = []

    # 1. rapid_layering: funds moved onward within 60 minutes of receipt
    rapid = False
    for i in range(1, len(txns)):
        t_prev = _parse_dt(txns[i - 1].get("txnAt"))
        t_curr = _parse_dt(txns[i].get("txnAt"))
        if t_prev and t_curr and timedelta(0) <= (t_curr - t_prev) <= timedelta(minutes=60):
            rapid = True
            break
    rules.append({
        "code": "rapid_layering",
        "fired": rapid,
        "points": w["rapid_layering"] if rapid else 0,
        "explanation": (
            "Funds moved onward within 60 minutes of receipt."
            if rapid
            else "No onward transfer within 60 minutes."
        ),
    })

    # 2. mule_hops: 3 or more account-to-account hops in the chain
    hops_fired = len(txns) >= 3
    rules.append({
        "code": "mule_hops",
        "fired": hops_fired,
        "points": w["mule_hops"] if hops_fired else 0,
        "explanation": (
            f"Chain has {len(txns)} account-to-account hops (>= 3)."
            if hops_fired
            else f"Chain has {len(txns)} hop(s) (< 3)."
        ),
    })

    # 3. velocity: many transactions (>= 3) from one account in a short window (<= 120 min)
    vel_fired = False
    by_from: dict[str, list[datetime]] = {}
    for t in txns:
        acct = str(t.get("fromAccountMasked") or "")
        dt = _parse_dt(t.get("txnAt"))
        if acct and dt:
            by_from.setdefault(acct, []).append(dt)
    for dts in by_from.values():
        dts.sort()
        for i in range(len(dts) - 2):
            if (dts[i + 2] - dts[i]) <= timedelta(minutes=120):
                vel_fired = True
                break
        if vel_fired:
            break
    rules.append({
        "code": "velocity",
        "fired": vel_fired,
        "points": w["velocity"] if vel_fired else 0,
        "explanation": (
            "High transaction velocity (>= 3 transfers from one account within 2 hours)."
            if vel_fired
            else "Normal transaction velocity."
        ),
    })

    # 4. night_hours: transfers between 23:00 and 05:00 IST
    night_fired = False
    for t in txns:
        dt = _parse_dt(t.get("txnAt"))
        if dt:
            hr = dt.astimezone(IST).hour
            if hr >= 23 or hr < 5:
                night_fired = True
                break
    rules.append({
        "code": "night_hours",
        "fired": night_fired,
        "points": w["night_hours"] if night_fired else 0,
        "explanation": (
            "Transfer occurred during night hours (23:00–05:00 IST)."
            if night_fired
            else "No transfers during 23:00–05:00 IST."
        ),
    })

    # 5. amount_anomaly: amount far above (>= 3x) the account's own median
    medians: dict[str, float] = ctx.get("account_medians") or {}
    if not medians:
        rules.append({
            "code": "amount_anomaly",
            "fired": False,
            "points": 0,
            "explanation": "insufficient history",
        })
    else:
        anom_fired = False
        for t in txns:
            acct = str(t.get("fromAccountMasked") or "")
            amt = float(t.get("amount") or 0)
            med = medians.get(acct)
            if med and med > 0 and amt >= 3.0 * med:
                anom_fired = True
                break
        rules.append({
            "code": "amount_anomaly",
            "fired": anom_fired,
            "points": w["amount_anomaly"] if anom_fired else 0,
            "explanation": (
                "Transfer amount is >= 3x the account's historical median."
                if anom_fired
                else "Transfer amounts within normal range of account median."
            ),
        })

    # 6. repeat_beneficiary: same destination account appearing across multiple complaints
    ben_counts: dict[str, int] = ctx.get("beneficiary_complaint_counts") or {}
    rep_fired = any(
        ben_counts.get(str(t.get("toAccountMasked") or ""), 0) >= 2 for t in txns
    )
    rules.append({
        "code": "repeat_beneficiary",
        "fired": rep_fired,
        "points": w["repeat_beneficiary"] if rep_fired else 0,
        "explanation": (
            "Destination account appears across multiple complaints."
            if rep_fired
            else "Destination account not seen across multiple complaints."
        ),
    })

    # 7. geo_distance: transaction city differs from victim city / previous hop city
    victim_city = str(complaint.get("cityLower") or complaint.get("victimCity") or "").strip().lower()
    cities = [str(t.get("cityLower") or t.get("city") or "").strip().lower() for t in txns if (t.get("cityLower") or t.get("city"))]
    geo_fired = bool(victim_city and any(c != victim_city for c in cities)) or len(set(cities)) > 1
    rules.append({
        "code": "geo_distance",
        "fired": geo_fired,
        "points": w["geo_distance"] if geo_fired else 0,
        "explanation": (
            "Transaction city differs from victim city or previous hop city."
            if geo_fired
            else "Transaction cities match victim city."
        ),
    })

    # 8. complaint_linkage: destination account already named in another complaint
    known_accts: set[str] = set(ctx.get("known_complaint_accounts") or [])
    link_fired = any(
        str(t.get("toAccountMasked") or "") in known_accts for t in txns
    )
    rules.append({
        "code": "complaint_linkage",
        "fired": link_fired,
        "points": w["complaint_linkage"] if link_fired else 0,
        "explanation": (
            "Destination account is already linked to another complaint."
            if link_fired
            else "No destination account linkage to prior complaints."
        ),
    })

    raw_total = sum(r["points"] for r in rules)
    score = min(100, max(0, raw_total))
    reasons = [r["explanation"] for r in rules if r["fired"]]

    return {
        "score": score,
        "band": _band(score),
        "reasons": reasons,
        "rules": rules,
        "modelVersion": "rules-v1",
    }
