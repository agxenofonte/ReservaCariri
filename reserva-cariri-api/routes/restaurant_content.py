import hashlib
import secrets
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, Request, Response
from pymongo import ReturnDocument

from database import get_collection, parse_object_id
from schemas import (
    RestaurantContent,
    RestaurantContentOut,
    RestaurantLoginIn,
    RestaurantOwnerOut,
)
from security import (
    SESSION_COOKIE,
    SESSION_DURATION_SECONDS,
    require_restaurant_owner,
    require_trusted_origin,
    session_cookie_options,
    verify_password,
)

router = APIRouter(tags=["Conteúdo dos restaurantes"])


def _owner_response(owner: dict) -> RestaurantOwnerOut:
    restaurant_id = owner["restaurant_id"]
    restaurant = get_collection("restaurantes").find_one(
        {"_id": parse_object_id(restaurant_id, "Restaurante")}
    )
    slug_mapping = get_collection("restaurant_slugs").find_one(
        {"restaurant_id": restaurant_id}
    )
    if restaurant is None or slug_mapping is None:
        raise HTTPException(
            status_code=409,
            detail="Conta sem restaurante ou endereço público configurado.",
        )
    if restaurant.get("active", True) is False:
        raise HTTPException(status_code=403, detail="Restaurante desativado.")
    return RestaurantOwnerOut(
        email=owner["email"],
        restaurant_id=restaurant_id,
        restaurant_slug=slug_mapping["slug"],
        restaurant_name=restaurant["nome"],
    )


def _stored_content(restaurant_id: str) -> dict:
    document = get_collection("restaurant_contents").find_one(
        {"restaurant_id": restaurant_id}
    )
    if document is None:
        return {
            **RestaurantContent().model_dump(mode="json"),
            "configured": False,
        }
    return {
        **RestaurantContent.model_validate(document).model_dump(mode="json"),
        "configured": True,
    }


@router.post("/auth/login", response_model=RestaurantOwnerOut)
def login(
    payload: RestaurantLoginIn,
    response: Response,
    _: None = Depends(require_trusted_origin),
):
    account = get_collection("restaurant_accounts").find_one(
        {"email": payload.email, "active": True}
    )
    if account is None or not verify_password(
        payload.password,
        account.get("password_salt", ""),
        account.get("password_hash", ""),
    ):
        raise HTTPException(status_code=401, detail="E-mail ou senha inválidos.")

    owner = _owner_response(account)
    token = secrets.token_urlsafe(32)
    token_hash = hashlib.sha256(token.encode("utf-8")).hexdigest()
    now = datetime.now(timezone.utc)
    get_collection("restaurant_sessions").insert_one(
        {
            "token_hash": token_hash,
            "account_id": account["_id"],
            "restaurant_id": account["restaurant_id"],
            "created_at": now,
            "expires_at": now + timedelta(seconds=SESSION_DURATION_SECONDS),
        }
    )
    response.set_cookie(
        key=SESSION_COOKIE,
        value=token,
        **session_cookie_options(),
    )
    return owner


@router.get("/auth/me", response_model=RestaurantOwnerOut)
def current_owner(owner: dict = Depends(require_restaurant_owner)):
    return _owner_response(owner)


@router.post("/auth/logout", status_code=204)
def logout(
    request: Request,
    response: Response,
    owner: dict = Depends(require_restaurant_owner),
    _: None = Depends(require_trusted_origin),
):
    token = request.cookies.get(SESSION_COOKIE)
    if token:
        token_hash = hashlib.sha256(token.encode("utf-8")).hexdigest()
        get_collection("restaurant_sessions").delete_one({"token_hash": token_hash})
    response.delete_cookie(
        key=SESSION_COOKIE,
        path="/",
        httponly=True,
        secure=session_cookie_options()["secure"],
        samesite=session_cookie_options()["samesite"],
    )
    response.status_code = 204
    return response


@router.get("/owner/content", response_model=RestaurantContentOut)
def get_owner_content(owner: dict = Depends(require_restaurant_owner)):
    return _stored_content(owner["restaurant_id"])


@router.put("/owner/content", response_model=RestaurantContentOut)
def save_owner_content(
    payload: RestaurantContent,
    owner: dict = Depends(require_restaurant_owner),
    _: None = Depends(require_trusted_origin),
):
    content = payload.model_dump(mode="json")
    get_collection("restaurant_contents").find_one_and_update(
        {"restaurant_id": owner["restaurant_id"]},
        {
            "$set": {
                "restaurant_id": owner["restaurant_id"],
                **content,
                "updated_at": datetime.now(timezone.utc),
            }
        },
        upsert=True,
        return_document=ReturnDocument.AFTER,
    )
    return {**content, "configured": True}


@router.get(
    "/public/restaurants/{slug}/content",
    response_model=RestaurantContentOut,
)
def get_public_restaurant_content(slug: str):
    mapping = get_collection("restaurant_slugs").find_one({"slug": slug})
    if mapping is None:
        raise HTTPException(status_code=404, detail="Restaurante sem conteúdo publicado.")
    restaurant = get_collection("restaurantes").find_one(
        {
            "_id": parse_object_id(mapping["restaurant_id"], "Restaurante"),
            "active": {"$ne": False},
        }
    )
    if restaurant is None:
        raise HTTPException(status_code=404, detail="Restaurante não encontrado.")
    return _stored_content(mapping["restaurant_id"])
