import logging
import os
from pathlib import Path

from fastapi import Depends, FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from pymongo.errors import PyMongoError

from database import ConfigError
from routes.clientes import router as clientes_router
from routes.platform_admin import router as platform_admin_router
from routes.restaurant_content import router as restaurant_content_router
from routes.reservas import router as reservas_router
from routes.restaurantes import router as restaurantes_router
from security import require_api_key

logger = logging.getLogger(__name__)

app = FastAPI(
    title="API de Reservas de Restaurantes",
    description=(
        "CRUD de restaurantes, clientes e reservas, com checagem de "
        "disponibilidade e conflitos."
    ),
    version="2.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        origin.strip()
        for origin in os.getenv(
            "CORS_ORIGINS",
            "http://localhost:5173,http://127.0.0.1:5173,"
            "http://localhost:8000,http://127.0.0.1:8000",
        ).split(",")
        if origin.strip()
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(ConfigError)
async def erro_configuracao(_: Request, exc: ConfigError):
    return JSONResponse(status_code=500, content={"detail": str(exc)})


@app.exception_handler(PyMongoError)
async def erro_banco(_: Request, exc: PyMongoError):
    logger.error(
        "Falha ao executar operação no MongoDB.",
        exc_info=(type(exc), exc, exc.__traceback__),
    )
    return JSONResponse(
        status_code=503,
        content={"detail": "Banco de dados indisponível. Verifique MONGODB_URI e a conexão."},
    )


@app.get("/api/status", tags=["Status"])
def raiz():
    return {"status": "ok", "docs": "/docs"}


protegidas = [Depends(require_api_key)]
app.include_router(restaurantes_router, dependencies=protegidas)
app.include_router(clientes_router, dependencies=protegidas)
app.include_router(reservas_router, dependencies=protegidas)
app.include_router(restaurant_content_router)
app.include_router(platform_admin_router)

dist = Path(__file__).resolve().parent / "dist"

if dist.is_dir():
    app.mount("/", StaticFiles(directory=str(dist), html=True), name="frontend")
