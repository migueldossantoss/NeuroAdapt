import os
import tempfile

os.environ.setdefault('SEGREDO_INTERNO', 'segredo-de-teste-com-tamanho-bom')
os.environ['GROQ_API_KEY'] = 'teste'
os.environ['PASTA_IMAGENS'] = tempfile.mkdtemp()
from fastapi.testclient import TestClient  # noqa: E402

import main  # noqa: E402
import nucleo as n  # noqa: E402

c = TestClient(main.app, headers={'X-Segredo': os.environ['SEGREDO_INTERNO']})
CONSULTA = 'Sua consulta foi agendada para 20 de janeiro de 2027, às 9h30. Chegue 15 minutos antes. Traga seu documento.'


def test_sem_segredo_nao_entra():
    assert TestClient(main.app).post('/adaptar', json={'texto': 'oi'}).status_code == 403


def test_adaptar_guarda_os_fatos():
    r = c.post('/adaptar', json={'texto': CONSULTA, 'perfil': 'tea'}).json()
    assert r['preservado'] == 100 and '9h30' in r['quando'] and r['passos'] == ['Chegue 15 minutos antes.', 'Traga seu documento.']


def test_historia_simples_cita_tudo():
    h = c.post('/historia', json={'texto': CONSULTA, 'foco': 'Super Mario'}).json()
    assert not h['falta'] and not h['ia'] and len(h['paginas']) == len(h['real']) == len(h['imagens'])


def test_historia_da_ia_e_corrigida(monkeypatch):
    ruim = {'titulo': 'T', 'ideia': 'i', 'cenas': [{'narracao': x, 'real': 'Dia 21/01/2027.', 'imagens': []} for x in 'abc']}
    boa = {'titulo': 'T', 'ideia': 'i', 'cenas': [{'narracao': 'Mario sai cedo.', 'real': 'Sua consulta é em 20 de janeiro de 2027, às 9h30.', 'imagens': ['casa']},
                                                 {'narracao': 'Mario guarda os papéis.', 'real': 'Chegue 15 minutos antes.', 'imagens': []}, {'narracao': 'Fim.', 'real': '', 'imagens': []}]}
    pedidos = []

    def falso(modelo, mensagens, *a, **k):
        pedidos.append(mensagens)
        return ruim if len(pedidos) == 1 else boa
    monkeypatch.setattr(n, 'pedir', falso)
    h = c.post('/historia', json={'texto': CONSULTA, 'foco': 'Super Mario', 'ia': True}).json()
    assert len(pedidos) == 2 and h['ia'] and not h['falta'] and not h['demais']


def test_imagens_nao_buscam_numeros_nem_hiperfoco(monkeypatch):
    buscados = []
    monkeypatch.setattr(n, 'procurar_imagem', lambda t: buscados.append(t) or '')
    n.IMG.clear()
    c.post('/imagens', json={'cenas': [{'texto': 'O Mario leva 45 livros para Maria em casa.', 'escolhidas': ['Mario']}], 'fora': ['Super Mario']})
    assert 'casa' in buscados and not {'mario', 'maria', '45'} & set(buscados)


def test_caminho_de_imagem_protegido():
    assert c.get('/imagens/..%2Fmain.py').status_code == 404 and c.get('/imagens/a.png').status_code == 404
