import hashlib
import re
import secrets
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, Request, Response
from pymongo import ReturnDocument
from pymongo.errors import DuplicateKeyError

from database import get_collection, parse_object_id, serialize_document
from schemas import (
    PlatformAccountCreateIn,
    PlatformAccountOut,
    PlatformAccountUpdateIn,
    PlatformAdminLoginIn,
    PlatformAdminOut,
    PlatformAdminSetupIn,
    PlatformRestaurantIn,
    PlatformRestaurantOut,
    PublicRestaurantOut,
)
from security import (
    PLATFORM_ADMIN_SESSION_COOKIE,
    SESSION_DURATION_SECONDS,
    hash_password,
    require_platform_admin,
    require_trusted_origin,
    session_cookie_options,
    verify_password,
)

router = APIRouter(tags=["Administração da plataforma"])
SLUG_PATTERN = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")
ADMIN_KEY = "plataforma"


def _admin_exists() -> bool:
    return get_collection("platform_admins").find_one(
        {"singleton_key": ADMIN_KEY}
    ) is not None


def _create_admin_session(admin: dict, response: Response) -> None:
    token = secrets.token_urlsafe(32)
    token_hash = hashlib.sha256(token.encode("utf-8")).hexdigest()
    now = datetime.now(timezone.utc)
    get_collection("platform_admin_sessions").insert_one(
        {
            "token_hash": token_hash,
            "admin_id": admin["_id"],
            "created_at": now,
            "expires_at": now + timedelta(seconds=SESSION_DURATION_SECONDS),
        }
    )
    response.set_cookie(
        key=PLATFORM_ADMIN_SESSION_COOKIE,
        value=token,
        **session_cookie_options(),
    )


def _restaurant_out(restaurant: dict) -> dict:
    restaurant_id = str(restaurant["_id"])
    slug_mapping = get_collection("restaurant_slugs").find_one(
        {"restaurant_id": restaurant_id}
    )
    return {
        **serialize_document(restaurant),
        "slug": slug_mapping["slug"] if slug_mapping else None,
        "active": restaurant.get("active", True),
        "manager_count": get_collection("restaurant_accounts").count_documents(
            {"restaurant_id": restaurant_id}
        ),
    }


def _account_out(account: dict) -> dict:
    restaurant = get_collection("restaurantes").find_one(
        {"_id": parse_object_id(account["restaurant_id"], "Restaurante")}
    )
    return {
        "id": str(account["_id"]),
        "email": account["email"],
        "restaurant_id": account["restaurant_id"],
        "restaurant_name": restaurant["nome"] if restaurant else "Restaurante removido",
        "active": account.get("active", False),
    }


def _validate_slug(slug: str) -> None:
    if not SLUG_PATTERN.fullmatch(slug):
        raise HTTPException(
            status_code=422,
            detail="Use somente letras minúsculas, números e hífens no slug.",
        )


def _set_restaurant_slug(restaurant_id: str, slug: str) -> dict | None:
    slug_collection = get_collection("restaurant_slugs")
    previous_mapping = slug_collection.find_one({"restaurant_id": restaurant_id})
    slug_owner = slug_collection.find_one({"slug": slug})
    if slug_owner and slug_owner["restaurant_id"] != restaurant_id:
        raise HTTPException(status_code=409, detail="Esse slug já está associado a outro restaurante.")

    try:
        if previous_mapping:
            slug_collection.update_one(
                {"restaurant_id": restaurant_id}, {"$set": {"slug": slug}}
            )
        else:
            slug_collection.insert_one(
                {"slug": slug, "restaurant_id": restaurant_id}
            )
    except DuplicateKeyError:
        raise HTTPException(status_code=409, detail="Esse slug já está associado a outro restaurante.")
    return previous_mapping


def _restore_restaurant_slug(restaurant_id: str, previous_mapping: dict | None) -> None:
    slug_collection = get_collection("restaurant_slugs")
    if previous_mapping:
        slug_collection.update_one(
            {"restaurant_id": restaurant_id},
            {"$set": {"slug": previous_mapping["slug"]}},
        )
    else:
        slug_collection.delete_one({"restaurant_id": restaurant_id})


@router.get("/public/restaurants", response_model=list[PublicRestaurantOut])
def list_public_restaurants():
    slug_mappings = list(get_collection("restaurant_slugs").find().sort("slug", 1))
    restaurants = get_collection("restaurantes")
    result = []
    for mapping in slug_mappings:
        restaurant = restaurants.find_one(
            {
                "_id": parse_object_id(mapping["restaurant_id"], "Restaurante"),
                "active": {"$ne": False},
            }
        )
        if restaurant is None:
            continue
        result.append(
            {
                **serialize_document(restaurant),
                "slug": mapping["slug"],
            }
        )
    return result


@router.get("/platform-admin/setup-status")
def setup_status():
    return {"setup_required": not _admin_exists()}


@router.post(
    "/platform-admin/setup",
    response_model=PlatformAdminOut,
    status_code=201,
)
def setup_platform_admin(
    payload: PlatformAdminSetupIn,
    response: Response,
    _: None = Depends(require_trusted_origin),
):
    admin_collection = get_collection("platform_admins")
    if _admin_exists():
        raise HTTPException(status_code=409, detail="A administração já foi configurada.")

    salt, password_hash = hash_password(payload.password)
    admin = {
        "singleton_key": ADMIN_KEY,
        "email": payload.email,
        "password_salt": salt,
        "password_hash": password_hash,
        "active": True,
        "created_at": datetime.now(timezone.utc),
    }
    try:
        result = admin_collection.insert_one(admin)
    except DuplicateKeyError:
        raise HTTPException(status_code=409, detail="A administração já foi configurada.")

    admin["_id"] = result.inserted_id
    _create_admin_session(admin, response)
    return PlatformAdminOut(email=admin["email"])


@router.post(
    "/platform-admin/login",
    response_model=PlatformAdminOut,
)
def login_platform_admin(
    payload: PlatformAdminLoginIn,
    response: Response,
    _: None = Depends(require_trusted_origin),
):
    admin = get_collection("platform_admins").find_one(
        {"singleton_key": ADMIN_KEY, "email": payload.email, "active": True}
    )
    if admin is None or not verify_password(
        payload.password,
        admin.get("password_salt", ""),
        admin.get("password_hash", ""),
    ):
        raise HTTPException(status_code=401, detail="E-mail ou senha inválidos.")

    _create_admin_session(admin, response)
    return PlatformAdminOut(email=admin["email"])


@router.get("/platform-admin/me", response_model=PlatformAdminOut)
def current_platform_admin(admin: dict = Depends(require_platform_admin)):
    return PlatformAdminOut(email=admin["email"])


@router.post("/platform-admin/logout", status_code=204)
def logout_platform_admin(
    request: Request,
    response: Response,
    _: dict = Depends(require_platform_admin),
    __: None = Depends(require_trusted_origin),
):
    token = request.cookies.get(PLATFORM_ADMIN_SESSION_COOKIE)
    if token:
        token_hash = hashlib.sha256(token.encode("utf-8")).hexdigest()
        get_collection("platform_admin_sessions").delete_one(
            {"token_hash": token_hash}
        )
    options = session_cookie_options()
    response.delete_cookie(
        key=PLATFORM_ADMIN_SESSION_COOKIE,
        path="/",
        httponly=True,
        secure=options["secure"],
        samesite=options["samesite"],
    )
    response.status_code = 204
    return response


@router.get(
    "/platform-admin/restaurants",
    response_model=list[PlatformRestaurantOut],
)
def list_restaurants(_: dict = Depends(require_platform_admin)):
    return [
        _restaurant_out(restaurant)
        for restaurant in get_collection("restaurantes").find().sort("nome", 1)
    ]


@router.post(
    "/platform-admin/restaurants",
    response_model=PlatformRestaurantOut,
    status_code=201,
)
def create_restaurant(
    payload: PlatformRestaurantIn,
    _: dict = Depends(require_platform_admin),
    __: None = Depends(require_trusted_origin),
):
    _validate_slug(payload.slug)
    if get_collection("restaurant_slugs").find_one({"slug": payload.slug}):
        raise HTTPException(status_code=409, detail="Esse slug já está associado a outro restaurante.")

    document = payload.model_dump(exclude={"slug"})
    try:
        result = get_collection("restaurantes").insert_one(document)
    except DuplicateKeyError:
        raise HTTPException(status_code=409, detail="Já existe um restaurante com esse nome e endereço.")

    restaurant_id = str(result.inserted_id)
    try:
        get_collection("restaurant_slugs").insert_one(
            {"slug": payload.slug, "restaurant_id": restaurant_id}
        )
    except DuplicateKeyError:
        get_collection("restaurantes").delete_one({"_id": result.inserted_id})
        raise HTTPException(status_code=409, detail="Esse slug já está associado a outro restaurante.")

    restaurant = get_collection("restaurantes").find_one({"_id": result.inserted_id})
    return _restaurant_out(restaurant)


@router.put(
    "/platform-admin/restaurants/{restaurant_id}",
    response_model=PlatformRestaurantOut,
)
def update_restaurant(
    restaurant_id: str,
    payload: PlatformRestaurantIn,
    _: dict = Depends(require_platform_admin),
    __: None = Depends(require_trusted_origin),
):
    oid = parse_object_id(restaurant_id, "Restaurante")
    restaurants = get_collection("restaurantes")
    existing = restaurants.find_one({"_id": oid})
    if existing is None:
        raise HTTPException(status_code=404, detail="Restaurante não encontrado.")
    _validate_slug(payload.slug)

    duplicate = restaurants.find_one(
        {
            "nome": payload.nome,
            "endereco": payload.endereco,
            "_id": {"$ne": oid},
        }
    )
    if duplicate:
        raise HTTPException(status_code=409, detail="Já existe um restaurante com esse nome e endereço.")

    restaurant_id = str(oid)
    previous_mapping = _set_restaurant_slug(restaurant_id, payload.slug)
    try:
        updated = restaurants.find_one_and_update(
            {"_id": oid},
            {"$set": payload.model_dump(exclude={"slug"})},
            return_document=ReturnDocument.AFTER,
        )
    except DuplicateKeyError:
        _restore_restaurant_slug(restaurant_id, previous_mapping)
        raise HTTPException(status_code=409, detail="Já existe um restaurante com esse nome e endereço.")
    if updated is None:
        _restore_restaurant_slug(restaurant_id, previous_mapping)
        raise HTTPException(status_code=404, detail="Restaurante não encontrado.")
    if updated.get("active", True) is False:
        get_collection("restaurant_accounts").update_many(
            {"restaurant_id": restaurant_id}, {"$set": {"active": False}}
        )
        get_collection("restaurant_sessions").delete_many(
            {"restaurant_id": restaurant_id}
        )
    return _restaurant_out(updated)


@router.get(
    "/platform-admin/accounts",
    response_model=list[PlatformAccountOut],
)
def list_accounts(_: dict = Depends(require_platform_admin)):
    return [
        _account_out(account)
        for account in get_collection("restaurant_accounts").find().sort("email", 1)
    ]


@router.post(
    "/platform-admin/accounts",
    response_model=PlatformAccountOut,
    status_code=201,
)
def create_account(
    payload: PlatformAccountCreateIn,
    _: dict = Depends(require_platform_admin),
    __: None = Depends(require_trusted_origin),
):
    restaurant_oid = parse_object_id(payload.restaurant_id, "Restaurante")
    restaurant = get_collection("restaurantes").find_one(
        {"_id": restaurant_oid, "active": {"$ne": False}}
    )
    if restaurant is None:
        raise HTTPException(status_code=404, detail="Restaurante ativo não encontrado.")
    if get_collection("restaurant_slugs").find_one(
        {"restaurant_id": payload.restaurant_id}
    ) is None:
        raise HTTPException(status_code=409, detail="Configure o slug público do restaurante antes de criar a conta.")

    salt, password_hash = hash_password(payload.password)
    account = {
        "email": payload.email,
        "password_salt": salt,
        "password_hash": password_hash,
        "restaurant_id": payload.restaurant_id,
        "active": True,
    }
    try:
        result = get_collection("restaurant_accounts").insert_one(account)
    except DuplicateKeyError:
        raise HTTPException(status_code=409, detail="Esse e-mail já possui uma conta.")
    account["_id"] = result.inserted_id
    return _account_out(account)


@router.put(
    "/platform-admin/accounts/{account_id}",
    response_model=PlatformAccountOut,
)
def update_account(
    account_id: str,
    payload: PlatformAccountUpdateIn,
    _: dict = Depends(require_platform_admin),
    __: None = Depends(require_trusted_origin),
):
    oid = parse_object_id(account_id, "Conta")
    accounts = get_collection("restaurant_accounts")
    existing = accounts.find_one({"_id": oid})
    if existing is None:
        raise HTTPException(status_code=404, detail="Conta não encontrada.")

    updates = payload.model_dump(exclude_unset=True)
    if not updates:
        raise HTTPException(status_code=422, detail="Informe ao menos um campo para atualizar.")
    if any(value is None for value in updates.values()):
        raise HTTPException(status_code=422, detail="Os campos enviados não podem ser nulos.")
    password = updates.pop("password", None)
    if password is not None:
        salt, password_hash = hash_password(password)
        updates.update({"password_salt": salt, "password_hash": password_hash})

    try:
        updated = accounts.find_one_and_update(
            {"_id": oid},
            {"$set": updates},
            return_document=ReturnDocument.AFTER,
        )
    except DuplicateKeyError:
        raise HTTPException(status_code=409, detail="Esse e-mail já possui uma conta.")

    if updates.get("active") is False:
        get_collection("restaurant_sessions").delete_many({"account_id": oid})
    return _account_out(updated)
