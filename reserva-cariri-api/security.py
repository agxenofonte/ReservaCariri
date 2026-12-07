import hashlib
import os
import secrets
from datetime import datetime, timezone

from fastapi import Cookie, Header, HTTPException, Request

from database import get_collection, parse_object_id

SESSION_COOKIE = "restaurant_session"
PLATFORM_ADMIN_SESSION_COOKIE = "platform_admin_session"
SESSION_DURATION_SECONDS = 12 * 60 * 60
PASSWORD_SCRYPT_N = 2**14


def require_api_key(x_api_key: str | None = Header(default=None)) -> None:
    """Exige a chave de API configurada no ambiente."""
    esperada = os.getenv("API_KEY")
    if not esperada:
        raise HTTPException(
            status_code=503,
            detail="API_KEY não configurada no servidor.",
        )
    if not x_api_key or not secrets.compare_digest(
        x_api_key.encode("utf-8"), esperada.encode("utf-8")
    ):
        raise HTTPException(status_code=401, detail="API key ausente ou inválida.")


def hash_password(password: str, salt: bytes | None = None) -> tuple[str, str]:
    salt = salt or secrets.token_bytes(16)
    password_hash = hashlib.scrypt(
        password.encode("utf-8"),
        salt=salt,
        n=PASSWORD_SCRYPT_N,
        r=8,
        p=1,
        dklen=64,
    )
    return salt.hex(), password_hash.hex()


def verify_password(password: str, salt_hex: str, password_hash_hex: str) -> bool:
    try:
        salt = bytes.fromhex(salt_hex)
        expected = bytes.fromhex(password_hash_hex)
        if not salt or not expected:
            return False
        _, actual_hex = hash_password(password, salt)
    except ValueError:
        return False
    return secrets.compare_digest(actual_hex, expected.hex())


def require_trusted_origin(request: Request) -> None:
    origin = request.headers.get("origin")
    same_origin = str(request.base_url).rstrip("/")
    allowed_origins = {
        value.strip()
        for value in os.getenv(
            "CORS_ORIGINS",
            "http://localhost:5173,http://127.0.0.1:5173,"
            "http://localhost:8000,http://127.0.0.1:8000",
        ).split(",")
        if value.strip()
    }
    if not origin or (origin != same_origin and origin not in allowed_origins):
        raise HTTPException(status_code=403, detail="Origem da solicitação não autorizada.")


def require_restaurant_owner(
    session_token: str | None = Cookie(default=None, alias=SESSION_COOKIE),
) -> dict:
    if not session_token:
        raise HTTPException(status_code=401, detail="Sessão do restaurante ausente ou expirada.")

    token_hash = hashlib.sha256(session_token.encode("utf-8")).hexdigest()
    now = datetime.now(timezone.utc)
    session = get_collection("restaurant_sessions").find_one(
        {"token_hash": token_hash, "expires_at": {"$gt": now}}
    )
    if session is None:
        raise HTTPException(status_code=401, detail="Sessão do restaurante ausente ou expirada.")

    account = get_collection("restaurant_accounts").find_one(
        {"_id": session["account_id"], "active": True}
    )
    if account is None:
        raise HTTPException(status_code=401, detail="Conta do restaurante desativada.")
    restaurant = get_collection("restaurantes").find_one(
        {
            "_id": parse_object_id(account["restaurant_id"], "Restaurante"),
            "active": {"$ne": False},
        }
    )
    if restaurant is None:
        raise HTTPException(status_code=401, detail="Restaurante desativado ou removido.")
    return {
        "account_id": str(account["_id"]),
        "email": account["email"],
        "restaurant_id": account["restaurant_id"],
    }


def require_platform_admin(
    session_token: str | None = Cookie(
        default=None, alias=PLATFORM_ADMIN_SESSION_COOKIE
    ),
) -> dict:
    if not session_token:
        raise HTTPException(status_code=401, detail="Sessão administrativa ausente ou expirada.")

    token_hash = hashlib.sha256(session_token.encode("utf-8")).hexdigest()
    now = datetime.now(timezone.utc)
    session = get_collection("platform_admin_sessions").find_one(
        {"token_hash": token_hash, "expires_at": {"$gt": now}}
    )
    if session is None:
        raise HTTPException(status_code=401, detail="Sessão administrativa ausente ou expirada.")

    admin = get_collection("platform_admins").find_one(
        {"_id": session["admin_id"], "active": True}
    )
    if admin is None:
        raise HTTPException(status_code=401, detail="Conta administrativa desativada.")
    return {"admin_id": str(admin["_id"]), "email": admin["email"]}


def session_cookie_options() -> dict:
    secure = os.getenv("SESSION_COOKIE_SECURE", "false").lower() in {"1", "true", "yes"}
    return {
        "httponly": True,
        "secure": secure,
        "samesite": "none" if secure else "lax",
        "path": "/",
        "max_age": SESSION_DURATION_SECONDS,
    }
