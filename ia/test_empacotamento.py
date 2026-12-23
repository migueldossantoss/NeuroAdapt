"""Smoke test do conteúdo Python efetivamente copiado na imagem final."""
import os
from pathlib import Path
import shlex
import shutil
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]


def test_ia_importa_e_responde_com_arquivos_do_dockerfile(tmp_path):
    final = (ROOT / 'Dockerfile').read_text().split('FROM python:', 1)[1]
    for linha in final.splitlines():
        if not linha.startswith('COPY ia/'):
            continue
        *origens, destino = shlex.split(linha)[1:]
        for nome in origens:
            dest = tmp_path / destino
            if destino.endswith('/'):
                dest /= Path(nome).name
            dest.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(ROOT / nome, dest)
    env = dict(os.environ, SEGREDO_INTERNO='segredo-ficticio-empacotamento-123',
               GROQ_API_KEY='', PASTA_IMAGENS=str(tmp_path / 'imagens'))
    env.pop('PYTHONPATH', None)
    processo = subprocess.run([sys.executable, '-c', '''
from fastapi.testclient import TestClient
import main
cliente = TestClient(main.app, headers={"X-Segredo":"segredo-ficticio-empacotamento-123"})
assert cliente.get("/saude").json() == {"ok": True}
r = cliente.post("/adaptar",json={"texto":"Traga 12 livros.","perfil":"tea"})
assert r.status_code == 200 and r.json()["agentes"]["motor"] == "local"
'''], cwd=tmp_path / 'ia', env=env, capture_output=True, text=True, timeout=20)
    assert processo.returncode == 0, processo.stderr
