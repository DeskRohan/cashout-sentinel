"""Firebase ID token verification and RBAC dependencies for FastAPI."""
import os
import firebase_admin
from firebase_admin import auth as fb_auth
from firebase_admin import firestore
from google.auth.credentials import AnonymousCredentials
from google.cloud import firestore as gcp_firestore
from fastapi import Depends, Header, HTTPException

ALLOWED_ROLES = {"admin", "investigator", "bankOfficer", "auditor"}


def ensure_firebase_app():
    if not firebase_admin._apps:
        project_id = os.environ.get("FIREBASE_PROJECT_ID") or os.environ.get(
            "GOOGLE_CLOUD_PROJECT"
        )
        if os.environ.get("FIRESTORE_EMULATOR_HOST") or os.environ.get(
            "FIREBASE_AUTH_EMULATOR_HOST"
        ):
            firebase_admin.initialize_app(
                options={"projectId": project_id or "cashout-sentinel"}
            )
        else:
            options = {"projectId": project_id} if project_id else None
            firebase_admin.initialize_app(options=options)


def get_firestore_client():
    project_id = os.environ.get("FIREBASE_PROJECT_ID") or os.environ.get(
        "GOOGLE_CLOUD_PROJECT"
    )
    if os.environ.get("FIRESTORE_EMULATOR_HOST"):
        return gcp_firestore.Client(
            project=project_id or "cashout-sentinel",
            credentials=AnonymousCredentials(),
        )
    ensure_firebase_app()
    return firestore.client()


def get_current_user(authorization: str | None = Header(default=None)) -> dict:
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing Bearer token")
    token = authorization.split(" ", 1)[1].strip()
    if not token:
        raise HTTPException(status_code=401, detail="Empty Bearer token")
    ensure_firebase_app()
    try:
        decoded = fb_auth.verify_id_token(token)
        return decoded
    except Exception as exc:
        raise HTTPException(status_code=401, detail="Invalid or expired token") from exc


def require_admin(user: dict = Depends(get_current_user)) -> dict:
    if user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin role required")
    return user


def require_staff(user: dict = Depends(get_current_user)) -> dict:
    if user.get("role") not in {"admin", "investigator"}:
        raise HTTPException(status_code=403, detail="Admin or investigator role required")
    return user
