import hashlib
import re
import secrets
import unicodedata
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, Request, Response
from pymongo import ReturnDocument
from pymongo.errors import DuplicateKeyError, PyMongoError

from database import get_collection, parse_object_id
from schemas import (
    RestaurantContent,
    RestaurantContentOut,
    RestaurantLoginIn,
    RestaurantOwnerOut,
    RestaurantRegistrationIn,
)
from security import (
    SESSION_COOKIE,
    SESSION_DURATION_SECONDS,
    hash_password,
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


def _create_restaurant_session(account: dict, response: Response) -> None:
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


def _create_restaurant_slug(name: str, restaurant_id: str) -> str:
    normalized_name = unicodedata.normalize("NFKD", name)
    ascii_name = normalized_name.encode("ascii", "ignore").decode("ascii")
    base_slug = re.sub(r"[^a-z0-9]+", "-", ascii_name.lower()).strip("-")
    base_slug = base_slug[:60].strip("-") or "restaurante"
    slug_collection = get_collection("restaurant_slugs")

    for suffix in range(1, 1000):
        suffix_text = "" if suffix == 1 else f"-{suffix}"
        slug = f"{base_slug[:60 - len(suffix_text)].rstrip('-')}{suffix_text}"
        try:
            slug_collection.insert_one(
                {"slug": slug, "restaurant_id": restaurant_id}
            )
            return slug
        except DuplicateKeyError:
            continue

    raise HTTPException(
        status_code=409,
        detail="Não foi possível gerar um endereço público exclusivo para o restaurante.",
    )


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
    _create_restaurant_session(account, response)
    return owner


@router.post(
    "/auth/register",
    response_model=RestaurantOwnerOut,
    status_code=201,
)
def register_restaurant(
    payload: RestaurantRegistrationIn,
    response: Response,
    _: None = Depends(require_trusted_origin),
):
    restaurants = get_collection("restaurantes")
    accounts = get_collection("restaurant_accounts")
    slugs = get_collection("restaurant_slugs")

    if accounts.find_one({"email": payload.email}):
        raise HTTPException(
            status_code=409,
            detail="Esse e-mail já possui uma conta. Entre ou use outro e-mail.",
        )

    salt, password_hash = hash_password(payload.password)
    restaurant_document = payload.model_dump(exclude={"email", "password"})
    restaurant_document["active"] = True
    try:
        restaurant_result = restaurants.insert_one(restaurant_document)
    except DuplicateKeyError:
        raise HTTPException(
            status_code=409,
            detail="Já existe um restaurante com esse nome e endereço.",
        )

    restaurant_id = str(restaurant_result.inserted_id)
    slug = None
    try:
        slug = _create_restaurant_slug(payload.nome, restaurant_id)
        account = {
            "email": payload.email,
            "password_salt": salt,
            "password_hash": password_hash,
            "restaurant_id": restaurant_id,
            "active": True,
        }
        account_result = accounts.insert_one(account)
        account["_id"] = account_result.inserted_id
    except DuplicateKeyError:
        if slug is not None:
            slugs.delete_one({"restaurant_id": restaurant_id})
        restaurants.delete_one({"_id": restaurant_result.inserted_id})
        raise HTTPException(
            status_code=409,
            detail="Esse e-mail já possui uma conta. Entre ou use outro e-mail.",
        )
    except HTTPException:
        if slug is not None:
            slugs.delete_one({"restaurant_id": restaurant_id})
        restaurants.delete_one({"_id": restaurant_result.inserted_id})
        raise
    except PyMongoError:
        if slug is not None:
            slugs.delete_one({"restaurant_id": restaurant_id})
        restaurants.delete_one({"_id": restaurant_result.inserted_id})
        raise

    owner = _owner_response(account)
    _create_restaurant_session(account, response)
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
