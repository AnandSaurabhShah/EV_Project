from __future__ import annotations

import base64
import json
from datetime import datetime, timedelta, timezone
from typing import Annotated

from fastapi import Depends, Header, HTTPException

from core.config import get_settings
from data_store import store
from domain import ROLE_MODULES


def create_token(user: dict, minutes: int | None = None) -> str:
    expires = datetime.now(timezone.utc) + timedelta(minutes=minutes or get_settings().access_token_minutes)
    payload = {"sub": user["email"], "role": user["role"], "exp": expires.isoformat()}
    raw = json.dumps(payload, separators=(",", ":")).encode()
    return base64.urlsafe_b64encode(raw).decode().rstrip("=")


def decode_token(token: str) -> dict:
    try:
        padded = token + "=" * (-len(token) % 4)
        payload = json.loads(base64.urlsafe_b64decode(padded.encode()))
        if datetime.fromisoformat(payload["exp"]) < datetime.now(timezone.utc):
            raise ValueError("expired")
        return payload
    except Exception as exc:
        raise HTTPException(status_code=401, detail="Invalid or expired token") from exc


def current_user(authorization: Annotated[str | None, Header()] = None) -> dict:
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Bearer token required")
    payload = decode_token(authorization.removeprefix("Bearer ").strip())
    state = store.load()
    for user in state["users"]:
        if user["email"] == payload["sub"]:
            return user
    raise HTTPException(status_code=401, detail="User not found")


def require_module(module: str):
    def dependency(user: dict = Depends(current_user)) -> dict:
        if module not in ROLE_MODULES.get(user["role"], []):
            raise HTTPException(status_code=403, detail=f"Role {user['role']} cannot access {module}")
        return user

    return dependency

