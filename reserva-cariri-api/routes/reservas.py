from datetime import date

from bson import ObjectId
from fastapi import APIRouter, HTTPException, Query, Response
from pymongo import ReturnDocument

from database import get_collection, parse_object_id, serialize_document
from schemas import CAPACIDADE_PADRAO, ReservaIn, ReservaOut, StatusReserva
from services import esta_no_passado, formatar_horario, lugares_ocupados

router = APIRouter(prefix="/reservas", tags=["Reservas"])

NAO_ENCONTRADA = "Reserva não encontrada."


def _montar_documento(
    payload: ReservaIn, status_padrao: StatusReserva = "confirmada"
) -> dict:
    return {
        "restaurante_id": str(parse_object_id(payload.restaurante_id, "restaurante_id")),
        "cliente_id": str(parse_object_id(payload.cliente_id, "cliente_id")),
        "data": payload.data.isoformat(),
        "horario": formatar_horario(payload.horario),
        "quantidade_pessoas": payload.quantidade_pessoas,
        "status": payload.status or status_padrao,
    }


def _validar_regras(
    documento: dict,
    payload: ReservaIn,
    existente: dict | None = None,
    reserva_oid: ObjectId | None = None,
) -> None:
    restaurante = get_collection("restaurantes").find_one(
        {"_id": ObjectId(documento["restaurante_id"])}
    )
    if restaurante is None:
        raise HTTPException(status_code=422, detail="Restaurante informado não existe.")

    cliente = get_collection("clientes").find_one(
        {"_id": ObjectId(documento["cliente_id"])}
    )
    if cliente is None:
        raise HTTPException(status_code=422, detail="Cliente informado não existe.")

    # Reservas canceladas não ocupam lugar, então não passam pelas regras abaixo.
    if documento["status"] != "confirmada":
        return

    mudou_slot = (
        existente is None
        or existente.get("status", "confirmada") != "confirmada"
        or existente["data"] != documento["data"]
        or existente["horario"] != documento["horario"]
    )
    if mudou_slot and esta_no_passado(payload.data, payload.horario):
        raise HTTPException(
            status_code=422, detail="Não é possível reservar para data/horário passado."
        )

    filtro_cliente: dict = {
        "cliente_id": documento["cliente_id"],
        "data": documento["data"],
        "horario": documento["horario"],
        "$or": [
            {"status": "confirmada"},
            {"status": {"$exists": False}},
        ],
    }
    if reserva_oid is not None:
        filtro_cliente["_id"] = {"$ne": reserva_oid}
    if get_collection("reservas").find_one(filtro_cliente) is not None:
        raise HTTPException(
            status_code=409,
            detail="Cliente já possui uma reserva confirmada nesse dia e horário.",
        )

    capacidade = restaurante.get("capacidade", CAPACIDADE_PADRAO)
    ocupados = lugares_ocupados(
        documento["restaurante_id"], documento["data"], documento["horario"], reserva_oid
    )
    disponiveis = max(capacidade - ocupados, 0)
    if documento["quantidade_pessoas"] > disponiveis:
        raise HTTPException(
            status_code=409,
            detail=f"Sem disponibilidade: restam {disponiveis} lugares nesse horário.",
        )


@router.post("", status_code=201, response_model=ReservaOut)
def criar_reserva(payload: ReservaIn):
    documento = _montar_documento(payload)
    _validar_regras(documento, payload)
    get_collection("reservas").insert_one(documento)
    return serialize_document(documento)


@router.get("", response_model=list[ReservaOut])
def listar_reservas(
    restaurante_id: str | None = None,
    cliente_id: str | None = None,
    data: date | None = None,
    status: StatusReserva | None = None,
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
):
    filtro: dict = {}
    if restaurante_id:
        filtro["restaurante_id"] = str(parse_object_id(restaurante_id, "restaurante_id"))
    if cliente_id:
        filtro["cliente_id"] = str(parse_object_id(cliente_id, "cliente_id"))
    if data:
        filtro["data"] = data.isoformat()
    if status == "confirmada":
        filtro["$or"] = [
            {"status": "confirmada"},
            {"status": {"$exists": False}},
        ]
    elif status:
        filtro["status"] = status

    cursor = (
        get_collection("reservas")
        .find(filtro)
        .sort([("data", 1), ("horario", 1)])
        .skip(skip)
        .limit(limit)
    )
    return [serialize_document(d) for d in cursor]


@router.get("/{reserva_id}", response_model=ReservaOut)
def buscar_reserva(reserva_id: str):
    documento = get_collection("reservas").find_one({"_id": parse_object_id(reserva_id)})
    if documento is None:
        raise HTTPException(status_code=404, detail=NAO_ENCONTRADA)
    return serialize_document(documento)


@router.put("/{reserva_id}", response_model=ReservaOut)
def atualizar_reserva(reserva_id: str, payload: ReservaIn):
    oid = parse_object_id(reserva_id)
    existente = get_collection("reservas").find_one({"_id": oid})
    if existente is None:
        raise HTTPException(status_code=404, detail=NAO_ENCONTRADA)

    documento = _montar_documento(
        payload, status_padrao=existente.get("status", "confirmada")
    )
    _validar_regras(documento, payload, existente, oid)

    atualizado = get_collection("reservas").find_one_and_update(
        {"_id": oid}, {"$set": documento}, return_document=ReturnDocument.AFTER
    )
    return serialize_document(atualizado)


@router.post("/{reserva_id}/cancelar", response_model=ReservaOut)
def cancelar_reserva(reserva_id: str):
    documento = get_collection("reservas").find_one_and_update(
        {"_id": parse_object_id(reserva_id)},
        {"$set": {"status": "cancelada"}},
        return_document=ReturnDocument.AFTER,
    )
    if documento is None:
        raise HTTPException(status_code=404, detail=NAO_ENCONTRADA)
    return serialize_document(documento)


@router.delete("/{reserva_id}", status_code=204)
def excluir_reserva(reserva_id: str):
    resultado = get_collection("reservas").delete_one({"_id": parse_object_id(reserva_id)})
    if resultado.deleted_count == 0:
        raise HTTPException(status_code=404, detail=NAO_ENCONTRADA)
    return Response(status_code=204)
