import logging
import os
from typing import Any

from bson import ObjectId
from dotenv import load_dotenv
from fastapi import HTTPException
from pymongo import MongoClient
from pymongo.errors import DuplicateKeyError

load_dotenv()

logger = logging.getLogger(__name__)

_client = None
_indexes_ready = False


class ConfigError(RuntimeError):
    """Configuração obrigatória ausente (ex.: MONGODB_URI)."""


def _ensure_indexes(database) -> None:
    # As coleções são criadas automaticamente pelo MongoDB no primeiro insert;
    # aqui só garantimos os índices que sustentam as regras de negócio.
    try:
        database["clientes"].create_index("email", unique=True)
    except DuplicateKeyError:
        logger.exception(
            "Não foi possível criar o índice único de e-mail: "
            "resolva os e-mails duplicados na coleção 'clientes'."
        )
        raise
    try:
        database["restaurantes"].create_index(
            [("nome", 1), ("endereco", 1)], unique=True
        )
    except DuplicateKeyError:
        logger.exception(
            "Não foi possível criar o índice único de restaurante: "
            "resolva os nomes e endereços duplicados na coleção 'restaurantes'."
        )
        raise
    database["reservas"].create_index(
        [("restaurante_id", 1), ("data", 1), ("horario", 1)]
    )
    database["reservas"].create_index("cliente_id")
    database["restaurant_accounts"].create_index("email", unique=True)
    database["restaurant_sessions"].create_index("token_hash", unique=True)
    database["restaurant_sessions"].create_index("expires_at", expireAfterSeconds=0)
    database["restaurant_slugs"].create_index("slug", unique=True)
    database["restaurant_slugs"].create_index("restaurant_id", unique=True)
    database["restaurant_contents"].create_index("restaurant_id", unique=True)
    database["platform_admins"].create_index("singleton_key", unique=True)
    database["platform_admin_sessions"].create_index("token_hash", unique=True)
    database["platform_admin_sessions"].create_index("expires_at", expireAfterSeconds=0)


def get_database():
    global _client, _indexes_ready

    if _client is None:
        mongo_uri = os.getenv("MONGODB_URI")
        if not mongo_uri:
            raise ConfigError("Configure a variável de ambiente MONGODB_URI.")
        _client = MongoClient(mongo_uri, serverSelectionTimeoutMS=5000)

    database = _client[os.getenv("MONGODB_DATABASE", "reserva_cariri")]

    if not _indexes_ready:
        _ensure_indexes(database)
        _indexes_ready = True

    return database


def get_collection(name: str):
    return get_database()[name]


def parse_object_id(valor: str, campo: str = "ID") -> ObjectId:
    if not ObjectId.is_valid(valor):
        raise HTTPException(status_code=400, detail=f"{campo} inválido.")
    return ObjectId(valor)


def serialize_document(document: dict[str, Any]) -> dict[str, Any]:
    resultado: dict[str, Any] = {"id": str(document["_id"])}
    resultado.update({k: v for k, v in document.items() if k != "_id"})
    return resultado
