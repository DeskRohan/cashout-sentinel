"""Unit tests for the pure-function risk engine (no Firestore required)."""
from app.risk.engine import score_complaint


def _base_complaint():
    return {"complaintId": "CMP-1", "victimCity": "Pune", "cityLower": "pune"}


def _txn(
    txn_at: str,
    from_acct: str = "****1111",
    to_acct: str = "****2222",
    amount: float = 1000.0,
    city: str = "Pune",
):
    return {
        "txnAt": txn_at,
        "fromAccountMasked": from_acct,
        "toAccountMasked": to_acct,
        "amount": amount,
        "city": city,
        "cityLower": city.lower(),
    }


def _rule(res, code):
    return next(r for r in res["rules"] if r["code"] == code)


def test_rapid_layering_fires_and_does_not_fire():
    fired = score_complaint(
        _base_complaint(),
        [_txn("2026-12-01T10:00:00Z"), _txn("2026-12-01T10:30:00Z")],
    )
    assert _rule(fired, "rapid_layering")["fired"] is True

    not_fired = score_complaint(
        _base_complaint(),
        [_txn("2026-12-01T10:00:00Z"), _txn("2026-12-01T14:00:00Z")],
    )
    assert _rule(not_fired, "rapid_layering")["fired"] is False


def test_mule_hops_fires_and_does_not_fire():
    fired = score_complaint(
        _base_complaint(),
        [
            _txn("2026-12-01T10:00:00Z"),
            _txn("2026-12-01T12:00:00Z"),
            _txn("2026-12-01T14:00:00Z"),
        ],
    )
    assert _rule(fired, "mule_hops")["fired"] is True

    not_fired = score_complaint(_base_complaint(), [_txn("2026-12-01T10:00:00Z")])
    assert _rule(not_fired, "mule_hops")["fired"] is False


def test_velocity_fires_and_does_not_fire():
    fired = score_complaint(
        _base_complaint(),
        [
            _txn("2026-12-01T10:00:00Z", from_acct="****1111"),
            _txn("2026-12-01T10:30:00Z", from_acct="****1111"),
            _txn("2026-12-01T11:00:00Z", from_acct="****1111"),
        ],
    )
    assert _rule(fired, "velocity")["fired"] is True

    not_fired = score_complaint(
        _base_complaint(),
        [
            _txn("2026-12-01T10:00:00Z", from_acct="****1111"),
            _txn("2026-12-01T15:00:00Z", from_acct="****1111"),
            _txn("2026-12-01T20:00:00Z", from_acct="****1111"),
        ],
    )
    assert _rule(not_fired, "velocity")["fired"] is False


def test_night_hours_ist_fires_and_does_not_fire():
    # 18:30 UTC = 00:00 IST (night)
    fired = score_complaint(_base_complaint(), [_txn("2026-12-01T18:30:00Z")])
    assert _rule(fired, "night_hours")["fired"] is True

    # 06:00 UTC = 11:30 IST (day)
    not_fired = score_complaint(_base_complaint(), [_txn("2026-12-01T06:00:00Z")])
    assert _rule(not_fired, "night_hours")["fired"] is False


def test_amount_anomaly_insufficient_history_and_fires():
    no_hist = score_complaint(_base_complaint(), [_txn("2026-12-01T06:00:00Z", amount=90000)])
    r_no = _rule(no_hist, "amount_anomaly")
    assert r_no["fired"] is False
    assert r_no["points"] == 0
    assert "insufficient history" in r_no["explanation"]

    fired = score_complaint(
        _base_complaint(),
        [_txn("2026-12-01T06:00:00Z", from_acct="****1111", amount=30000)],
        context={"account_medians": {"****1111": 5000.0}},
    )
    assert _rule(fired, "amount_anomaly")["fired"] is True


def test_repeat_beneficiary_fires_and_does_not_fire():
    fired = score_complaint(
        _base_complaint(),
        [_txn("2026-12-01T06:00:00Z", to_acct="****9999")],
        context={"beneficiary_complaint_counts": {"****9999": 3}},
    )
    assert _rule(fired, "repeat_beneficiary")["fired"] is True

    not_fired = score_complaint(
        _base_complaint(),
        [_txn("2026-12-01T06:00:00Z", to_acct="****9999")],
        context={"beneficiary_complaint_counts": {"****9999": 1}},
    )
    assert _rule(not_fired, "repeat_beneficiary")["fired"] is False


def test_geo_distance_fires_and_does_not_fire():
    fired = score_complaint(
        _base_complaint(),
        [_txn("2026-12-01T06:00:00Z", city="Delhi")],
    )
    assert _rule(fired, "geo_distance")["fired"] is True

    not_fired = score_complaint(
        _base_complaint(),
        [_txn("2026-12-01T06:00:00Z", city="Pune")],
    )
    assert _rule(not_fired, "geo_distance")["fired"] is False


def test_complaint_linkage_fires_and_does_not_fire():
    fired = score_complaint(
        _base_complaint(),
        [_txn("2026-12-01T06:00:00Z", to_acct="****8888")],
        context={"known_complaint_accounts": {"****8888"}},
    )
    assert _rule(fired, "complaint_linkage")["fired"] is True

    not_fired = score_complaint(
        _base_complaint(),
        [_txn("2026-12-01T06:00:00Z", to_acct="****8888")],
        context={"known_complaint_accounts": set()},
    )
    assert _rule(not_fired, "complaint_linkage")["fired"] is False


def test_score_capped_at_100_and_deterministic():
    txns = [
        _txn("2026-12-01T18:30:00Z", from_acct="****1111", to_acct="****9999", amount=50000, city="Delhi"),
        _txn("2026-12-01T18:45:00Z", from_acct="****1111", to_acct="****9999", amount=50000, city="Mumbai"),
        _txn("2026-12-01T19:00:00Z", from_acct="****1111", to_acct="****9999", amount=50000, city="Jaipur"),
    ]
    ctx = {
        "account_medians": {"****1111": 1000.0},
        "beneficiary_complaint_counts": {"****9999": 4},
        "known_complaint_accounts": {"****9999"},
    }
    res1 = score_complaint(_base_complaint(), txns, context=ctx)
    res2 = score_complaint(_base_complaint(), txns, context=ctx)
    assert res1["score"] == 100
    assert res1["band"] == "critical"
    assert res1 == res2


def test_changed_weight_changes_score_by_expected_amount():
    txns = [_txn("2026-12-01T10:00:00Z"), _txn("2026-12-01T10:30:00Z")]
    base = score_complaint(_base_complaint(), txns)
    boosted = score_complaint(
        _base_complaint(),
        txns,
        weights={"rapid_layering": 35},
    )
    assert boosted["score"] - base["score"] == 15
