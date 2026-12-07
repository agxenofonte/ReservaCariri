from datetime import date, datetime, time, timedelta, timezone

from bson import ObjectId

from database import get_collection

# Cariri (CE) fica em UTC-3, sem horário de verão.
FUSO_LOCAL = timezone(timedelta(hours=-3))


def agora_local() -> datetime:
    return datetime.now(FUSO_LOCAL)


def formatar_horario(horario: time) -> str:
    return horario.strftime("%H:%M")


def esta_no_passado(data: date, horario: time) -> bool:
    momento = datetime.combine(data, horario.replace(tzinfo=None), tzinfo=FUSO_LOCAL)
    return momento < agora_local()


def lugares_ocupados(
    restaurante_id: str,
    data: str,
    horario: str,
    ignorar_id: ObjectId | None = None,
) -> int:
    filtro: dict = {
        "restaurante_id": restaurante_id,
        "data": data,
        "horario": horario,
        "$or": [
            {"status": "confirmada"},
            {"status": {"$exists": False}},
        ],
    }
    if ignorar_id is not None:
        filtro["_id"] = {"$ne": ignorar_id}

    resultado = list(
        get_collection("reservas").aggregate(
            [
                {"$match": filtro},
                {"$group": {"_id": None, "total": {"$sum": "$quantidade_pessoas"}}},
            ]
        )
    )
    return resultado[0]["total"] if resultado else 0
