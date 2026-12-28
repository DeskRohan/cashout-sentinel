"""Admin-only user management endpoints (custom claims & user lifecycle)."""
from fastapi import APIRouter, Depends, HTTPException
from firebase_admin import auth as fb_auth
from google.cloud import firestore as gcp_firestore
from pydantic import BaseModel

from .auth import ALLOWED_ROLES, ensure_firebase_app, get_firestore_client, require_admin

router = APIRouter(prefix="/admin", tags=["admin"])


class CreateUserRequest(BaseModel):
    email: str
    password: str
    displayName: str
    role: str


class SetRoleRequest(BaseModel):
    role: str


class SetStatusRequest(BaseModel):
    disabled: bool


def _append_audit(actor: dict, action: str, entity_id: str, details: dict):
    db = get_firestore_client()
    db.collection("auditLogs").add(
        {
            "actorUid": actor.get("uid", ""),
            "actorEmail": actor.get("email", ""),
            "action": action,
            "entity": "users",
            "entityId": entity_id,
            "details": details,
            "createdAt": gcp_firestore.SERVER_TIMESTAMP,
        }
    )


@router.get("/users")
def list_users(_admin: dict = Depends(require_admin)):
    ensure_firebase_app()
    users = []
    page = fb_auth.list_users()
    for u in page.users:
        claims = u.custom_claims or {}
        users.append(
            {
                "uid": u.uid,
                "email": u.email,
                "displayName": u.display_name or "",
                "role": claims.get("role", ""),
                "disabled": u.disabled,
            }
        )
    return {"users": users}


@router.post("/users")
def create_user(body: CreateUserRequest, admin: dict = Depends(require_admin)):
    if body.role not in ALLOWED_ROLES:
        raise HTTPException(status_code=400, detail="Invalid role")
    ensure_firebase_app()
    user = fb_auth.create_user(
        email=body.email,
        password=body.password,
        display_name=body.displayName,
    )
    fb_auth.set_custom_user_claims(user.uid, {"role": body.role})
    db = get_firestore_client()
    db.collection("users").document(user.uid).set(
        {
            "email": body.email,
            "displayName": body.displayName,
            "isActive": True,
            "createdAt": gcp_firestore.SERVER_TIMESTAMP,
        }
    )
    _append_audit(admin, "user.create", user.uid, {"email": body.email, "role": body.role})
    return {
        "uid": user.uid,
        "email": user.email,
        "displayName": body.displayName,
        "role": body.role,
        "disabled": False,
    }


@router.post("/users/{uid}/role")
def set_user_role(uid: str, body: SetRoleRequest, admin: dict = Depends(require_admin)):
    if body.role not in ALLOWED_ROLES:
        raise HTTPException(status_code=400, detail="Invalid role")
    ensure_firebase_app()
    fb_auth.set_custom_user_claims(uid, {"role": body.role})
    _append_audit(admin, "user.role.update", uid, {"role": body.role})
    return {"uid": uid, "role": body.role}


@router.post("/users/{uid}/status")
def set_user_status(uid: str, body: SetStatusRequest, admin: dict = Depends(require_admin)):
    ensure_firebase_app()
    fb_auth.update_user(uid, disabled=body.disabled)
    db = get_firestore_client()
    db.collection("users").document(uid).set(
        {"isActive": not body.disabled}, merge=True
    )
    _append_audit(admin, "user.status.update", uid, {"disabled": body.disabled})
    return {"uid": uid, "disabled": body.disabled}
