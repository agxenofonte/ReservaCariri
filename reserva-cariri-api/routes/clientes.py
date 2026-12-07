from fastapi import APIRouter, HTTPException, Query, Response
from pymongo import ReturnDocument
from pymongo.errors import DuplicateKeyError

from database import get_collection, parse_object_id, serialize_document
from schemas import ClienteIn, ClienteOut

router = APIRouter(prefix="/clientes", tags=["Clientes"])

NAO_ENCONTRADO = "Cliente não encontrado."
EMAIL_DUPLICADO = "Já existe um cliente com esse e-mail."


@router.post("", status_code=201, response_model=ClienteOut)
def criar_cliente(payload: ClienteIn):
    documento = payload.model_dump()
    try:
        get_collection("clientes").insert_one(documento)
    except DuplicateKeyError:
        raise HTTPException(status_code=409, detail=EMAIL_DUPLICADO)
    return serialize_document(documento)


@router.get("", response_model=list[ClienteOut])
def listar_clientes(
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
):
    cursor = get_collection("clientes").find().sort("nome", 1).skip(skip).limit(limit)
    return [serialize_document(d) for d in cursor]


@router.get("/{cliente_id}", response_model=ClienteOut)
def buscar_cliente(cliente_id: str):
    documento = get_collection("clientes").find_one({"_id": parse_object_id(cliente_id)})
    if documento is None:
        raise HTTPException(status_code=404, detail=NAO_ENCONTRADO)
    return serialize_document(documento)


@router.put("/{cliente_id}", response_model=ClienteOut)
def atualizar_cliente(cliente_id: str, payload: ClienteIn):
    try:
        documento = get_collection("clientes").find_one_and_update(
            {"_id": parse_object_id(cliente_id)},
            {"$set": payload.model_dump()},
            return_document=ReturnDocument.AFTER,
        )
    except DuplicateKeyError:
        raise HTTPException(status_code=409, detail=EMAIL_DUPLICADO)
    if documento is None:
        raise HTTPException(status_code=404, detail=NAO_ENCONTRADO)
    return serialize_document(documento)


@router.delete("/{cliente_id}", status_code=204)
def excluir_cliente(cliente_id: str):
    oid = parse_object_id(cliente_id)

    if get_collection("reservas").find_one({"cliente_id": str(oid)}) is not None:
        raise HTTPException(
            status_code=409,
            detail="Cliente possui reservas. Exclua as reservas antes.",
        )

    resultado = get_collection("clientes").delete_one({"_id": oid})
    if resultado.deleted_count == 0:
        raise HTTPException(status_code=404, detail=NAO_ENCONTRADO)
    return Response(status_code=204)
