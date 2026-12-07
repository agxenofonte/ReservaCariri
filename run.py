import subprocess
import sys
from pathlib import Path


PROJECT_ROOT = Path(__file__).resolve().parent / "reserva-cariri-api"
RUN_SCRIPT = PROJECT_ROOT / "run.py"

if not RUN_SCRIPT.is_file():
    raise SystemExit(
        f"Não encontrei o inicializador do projeto em: {RUN_SCRIPT}"
    )

raise SystemExit(
    subprocess.call(
        [sys.executable, str(RUN_SCRIPT)],
        cwd=str(PROJECT_ROOT),
    )
)
