from datetime import date, time

from fastapi import APIRouter, HTTPException, Query, Response
from pymongo import ReturnDocument
from pymongo.errors import DuplicateKeyError

from database import get_collection, parse_object_id, serialize_document
from schemas import CAPACIDADE_PADRAO, RestauranteIn, RestauranteOut
from services import formatar_horario, lugares_ocupados

router = APIRouter(prefix="/restaurantes", tags=["Restaurantes"])

NAO_ENCONTRADO = "Restaurante não encontrado."
DUPLICADO = "Já existe um restaurante com esse nome e endereço."


@router.post("", status_code=201, response_model=RestauranteOut)
def criar_restaurante(payload: RestauranteIn):
    documento = payload.model_dump()
    try:
        get_collection("restaurantes").insert_one(documento)
    except DuplicateKeyError:
        raise HTTPException(status_code=409, detail=DUPLICADO)
    return serialize_document(documento)


@router.get("", response_model=list[RestauranteOut])
def listar_restaurantes(
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
):
    cursor = get_collection("restaurantes").find().sort("nome", 1).skip(skip).limit(limit)
    return [serialize_document(d) for d in cursor]


@router.get("/{restaurante_id}", response_model=RestauranteOut)
def buscar_restaurante(restaurante_id: str):
    documento = get_collection("restaurantes").find_one(
        {"_id": parse_object_id(restaurante_id)}
    )
    if documento is None:
        raise HTTPException(status_code=404, detail=NAO_ENCONTRADO)
    return serialize_document(documento)


@router.get("/{restaurante_id}/disponibilidade")
def consultar_disponibilidade(
    restaurante_id: str,
    data: date,
    horario: time,
    pessoas: int | None = Query(default=None, ge=1),
):
    """Quantos lugares restam em um dia/horário (útil para o agente de atendimento)."""
    if horario.second or horario.microsecond:
        raise HTTPException(
            status_code=422, detail="Use o formato HH:MM, sem segundos."
        )

    documento = get_collection("restaurantes").find_one(
        {"_id": parse_object_id(restaurante_id)}
    )
    if documento is None:
        raise HTTPException(status_code=404, detail=NAO_ENCONTRADO)

    capacidade = documento.get("capacidade", CAPACIDADE_PADRAO)
    ocupados = lugares_ocupados(
        str(documento["_id"]), data.isoformat(), formatar_horario(horario)
    )
    disponiveis = max(capacidade - ocupados, 0)

    resposta = {
        "restaurante_id": str(documento["_id"]),
        "data": data.isoformat(),
        "horario": formatar_horario(horario),
        "capacidade": capacidade,
        "lugares_ocupados": ocupados,
        "lugares_disponiveis": disponiveis,
    }
    if pessoas is not None:
        resposta["pessoas"] = pessoas
        resposta["disponivel"] = pessoas <= disponiveis
    return resposta


@router.put("/{restaurante_id}", response_model=RestauranteOut)
def atualizar_restaurante(restaurante_id: str, payload: RestauranteIn):
    try:
        documento = get_collection("restaurantes").find_one_and_update(
            {"_id": parse_object_id(restaurante_id)},
            {"$set": payload.model_dump()},
            return_document=ReturnDocument.AFTER,
        )
    except DuplicateKeyError:
        raise HTTPException(status_code=409, detail=DUPLICADO)
    if documento is None:
        raise HTTPException(status_code=404, detail=NAO_ENCONTRADO)
    return serialize_document(documento)


@router.delete("/{restaurante_id}", status_code=204)
def excluir_restaurante(restaurante_id: str):
    oid = parse_object_id(restaurante_id)

    if get_collection("reservas").find_one({"restaurante_id": str(oid)}) is not None:
        raise HTTPException(
            status_code=409,
            detail="Restaurante possui reservas. Exclua as reservas antes.",
        )

    resultado = get_collection("restaurantes").delete_one({"_id": oid})
    if resultado.deleted_count == 0:
        raise HTTPException(status_code=404, detail=NAO_ENCONTRADO)
    return Response(status_code=204)
