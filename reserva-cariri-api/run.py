import os
import secrets
import subprocess
from pathlib import Path

try:
    import uvicorn
    from dotenv import load_dotenv, set_key
    from pymongo import MongoClient
    from pymongo.errors import PyMongoError
except ImportError as error:
    print(
        "Dependências Python ausentes. Instale-as com "
        "'python -m pip install -r requirements.txt'."
    )
    raise SystemExit(1) from error

PROJECT_ROOT = Path(__file__).resolve().parent
ENV_FILE = PROJECT_ROOT / ".env"
FRONTEND_URL = "http://127.0.0.1:8000"


def _frontend_needs_build() -> bool:
    dist = PROJECT_ROOT / "dist"
    index = dist / "index.html"
    assets = dist / "assets"
    if (
        not index.is_file()
        or not list(assets.glob("*.js"))
        or not list(assets.glob("*.css"))
    ):
        return True

    sources = [
        path
        for path in PROJECT_ROOT.iterdir()
        if path.is_file()
        and path.suffix
        in {".tsx", ".ts", ".css", ".html", ".js", ".mjs", ".cjs", ".json"}
    ]
    for folder in ("src", "pages", "components"):
        source_folder = PROJECT_ROOT / folder
        if source_folder.exists():
            sources.extend(path for path in source_folder.rglob("*") if path.is_file())
    sources.extend(
        PROJECT_ROOT / filename
        for filename in ("package.json", "package-lock.json", "vite.config.ts")
        if (PROJECT_ROOT / filename).is_file()
    )
    build_time = index.stat().st_mtime
    return any(path.stat().st_mtime > build_time for path in sources)


def _build_frontend() -> bool:
    if not _frontend_needs_build():
        print("Frontend já compilado.")
        return True
    if not (PROJECT_ROOT / "node_modules" / "vite").exists():
        print("Dependências do frontend ausentes. Execute 'npm.cmd install' primeiro.")
        return False

    print("Compilando o frontend...")
    if os.name == "nt":
        command = [
            os.environ.get("COMSPEC", "cmd.exe"),
            "/c",
            "npm.cmd",
            "run",
            "build",
        ]
    else:
        command = ["npm", "run", "build"]
    try:
        subprocess.run(command, cwd=PROJECT_ROOT, check=True)
    except FileNotFoundError:
        print("Node.js/npm não encontrado. Instale o Node.js e tente novamente.")
        return False
    except subprocess.CalledProcessError:
        print(
            "A compilação do frontend falhou; corrija os erros acima e tente novamente."
        )
        return False
    return True


def _configure_environment() -> bool:
    if not ENV_FILE.is_file():
        print(
            "Arquivo .env ausente. Copie .env.example para .env "
            "e configure MONGODB_URI."
        )
        return False

    load_dotenv(ENV_FILE, override=False)
    if not os.getenv("MONGODB_URI"):
        print("MONGODB_URI não configurada. Defina-a no arquivo .env.")
        return False

    api_key = os.getenv("API_KEY")
    if not api_key or api_key == "troque-esta-chave":
        api_key = secrets.token_urlsafe(32)
        try:
            success, _, _ = set_key(str(ENV_FILE), "API_KEY", api_key)
        except OSError:
            print(
                "Não foi possível salvar API_KEY no .env; "
                "verifique as permissões do arquivo."
            )
            return False
        if not success:
            print("Não foi possível salvar API_KEY no .env.")
            return False
        os.environ["API_KEY"] = api_key
        print("Chave interna da API criada e guardada no .env.")
    return True


def _check_database():
    client = None
    try:
        client = MongoClient(
            os.environ["MONGODB_URI"],
            serverSelectionTimeoutMS=5000,
        )
        client.admin.command("ping")
    except PyMongoError as error:
        if client is not None:
            client.close()
        print(
            "Não foi possível conectar ao MongoDB "
            f"({type(error).__name__}). Confira MONGODB_URI e a rede."
        )
        return None
    return client[os.getenv("MONGODB_DATABASE", "reserva_cariri")], client


def main() -> int:
    os.chdir(PROJECT_ROOT)
    if not _configure_environment():
        return 1
    if not _build_frontend():
        return 1

    database_result = _check_database()
    if database_result is None:
        return 1
    _, client = database_result
    client.close()

    print(f"\nReservaCariri disponível em {FRONTEND_URL}")
    print(f"Documentação da API: {FRONTEND_URL}/docs")
    uvicorn.run("main:app", host="127.0.0.1", port=8000, reload=False)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
