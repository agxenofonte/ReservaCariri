from datetime import date, time
from typing import Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_serializer, field_validator

CAPACIDADE_PADRAO = 40

StatusReserva = Literal["confirmada", "cancelada"]


class _Base(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)


class RestauranteIn(_Base):
    nome: str = Field(min_length=2, max_length=120)
    endereco: str = Field(min_length=3, max_length=200)
    telefone: str = Field(min_length=8, max_length=30)
    categoria: str = Field(min_length=2, max_length=60)
    capacidade: int = Field(
        default=CAPACIDADE_PADRAO,
        ge=1,
        le=5000,
        description="Total de lugares disponíveis por horário.",
    )


class RestauranteOut(RestauranteIn):
    id: str


class ClienteIn(_Base):
    nome: str = Field(min_length=2, max_length=120)
    email: EmailStr
    telefone: str = Field(min_length=8, max_length=30)

    @field_validator("email")
    @classmethod
    def email_minusculo(cls, valor: str) -> str:
        return valor.lower()


class ClienteOut(ClienteIn):
    id: str


class ReservaIn(_Base):
    restaurante_id: str
    cliente_id: str
    data: date
    horario: time
    quantidade_pessoas: int = Field(ge=1, le=100)
    status: StatusReserva | None = None

    @field_validator("horario")
    @classmethod
    def horario_sem_segundos(cls, valor: time) -> time:
        if valor.second or valor.microsecond:
            raise ValueError("Use o formato HH:MM, sem segundos.")
        return valor


class ReservaOut(BaseModel):
    id: str
    restaurante_id: str
    cliente_id: str
    data: str
    horario: str
    quantidade_pessoas: int
    status: StatusReserva = "confirmada"


class RestaurantLoginIn(_Base):
    email: EmailStr
    password: str = Field(min_length=1, max_length=256)

    @field_validator("email")
    @classmethod
    def email_minusculo(cls, valor: str) -> str:
        return valor.lower()


class RestaurantRegistrationIn(RestauranteIn):
    email: EmailStr
    password: str = Field(min_length=12, max_length=256)

    @field_validator("email")
    @classmethod
    def email_minusculo(cls, valor: str) -> str:
        return valor.lower()


class RestaurantOwnerOut(BaseModel):
    email: EmailStr
    restaurant_id: str
    restaurant_slug: str
    restaurant_name: str


class PlatformAdminSetupIn(_Base):
    email: EmailStr
    password: str = Field(min_length=12, max_length=256)

    @field_validator("email")
    @classmethod
    def email_minusculo(cls, valor: str) -> str:
        return valor.lower()


class PlatformAdminLoginIn(_Base):
    email: EmailStr
    password: str = Field(min_length=1, max_length=256)

    @field_validator("email")
    @classmethod
    def email_minusculo(cls, valor: str) -> str:
        return valor.lower()


class PlatformAdminOut(BaseModel):
    email: EmailStr


class PlatformRestaurantIn(RestauranteIn):
    slug: str = Field(min_length=2, max_length=60)
    active: bool = True


class PlatformRestaurantOut(RestauranteOut):
    slug: str | None = None
    active: bool = True
    manager_count: int = 0


class PublicRestaurantOut(RestauranteOut):
    slug: str


class PlatformAccountCreateIn(_Base):
    restaurant_id: str = Field(min_length=1)
    email: EmailStr
    password: str = Field(min_length=12, max_length=256)

    @field_validator("email")
    @classmethod
    def email_minusculo(cls, valor: str) -> str:
        return valor.lower()


class PlatformAccountUpdateIn(_Base):
    email: EmailStr | None = None
    password: str | None = Field(default=None, min_length=12, max_length=256)
    active: bool | None = None

    @field_validator("email")
    @classmethod
    def email_minusculo(cls, valor: str | None) -> str | None:
        return valor.lower() if valor else valor


class PlatformAccountOut(BaseModel):
    id: str
    email: EmailStr
    restaurant_id: str
    restaurant_name: str
    active: bool


class ManagedDish(_Base):
    id: str = Field(min_length=1, max_length=100)
    name: str = Field(min_length=2, max_length=120)
    category: str = Field(min_length=2, max_length=60)
    price: float = Field(ge=0, le=100000)
    available: bool = True
    description: str | None = Field(default=None, max_length=500)


class ManagedMusicEvent(_Base):
    id: str = Field(min_length=1, max_length=100)
    date: date
    time: time
    artist: str = Field(min_length=2, max_length=100)
    style: str = Field(min_length=2, max_length=80)

    @field_validator("time")
    @classmethod
    def horario_sem_segundos(cls, valor: time) -> time:
        if valor.second or valor.microsecond:
            raise ValueError("Use o formato HH:MM, sem segundos.")
        return valor

    @field_serializer("time")
    def horario_para_json(self, valor: time) -> str:
        return valor.strftime("%H:%M")


class ManagedReviewResponse(_Base):
    review_author: str = Field(min_length=1, max_length=120)
    response: str = Field(min_length=2, max_length=600)
    updated_at: str = Field(min_length=1, max_length=40)


class RestaurantContent(_Base):
    dishes: list[ManagedDish] = Field(default_factory=list, max_length=300)
    music_events: list[ManagedMusicEvent] = Field(default_factory=list, max_length=100)
    review_responses: list[ManagedReviewResponse] = Field(
        default_factory=list, max_length=300
    )


class RestaurantContentOut(RestaurantContent):
    configured: bool
