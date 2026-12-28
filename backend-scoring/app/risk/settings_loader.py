"""Load risk weights from settings/global in Firestore, with documented defaults."""
from typing import Any
from .engine import DEFAULT_WEIGHTS


def load_weights_from_firestore(db: Any) -> tuple[dict[str, int], bool]:
    """Returns (weights_dict, using_defaults)."""
    try:
        snap = db.collection("settings").document("global").get()
        if snap.exists:
            data = snap.to_dict() or {}
            w = data.get("weights")
            if isinstance(w, dict):
                merged = {**DEFAULT_WEIGHTS}
                for k, v in w.items():
                    if k in merged and isinstance(v, (int, float)):
                        merged[k] = int(v)
                return merged, False
    except Exception:
        pass
    return dict(DEFAULT_WEIGHTS), True
