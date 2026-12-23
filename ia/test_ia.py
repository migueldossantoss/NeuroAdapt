import os
import tempfile
import pytest

os.environ.setdefault('SEGREDO_INTERNO', 'segredo-de-teste-com-tamanho-bom')
os.environ['GROQ_API_KEY'] = 'teste'
os.environ['PASTA_IMAGENS'] = tempfile.mkdtemp()
from fastapi.testclient import TestClient  # noqa: E402

import main  # noqa: E402
import nucleo as n  # noqa: E402

c = TestClient(main.app, headers={'X-Segredo': os.environ['SEGREDO_INTERNO']})
@pytest.fixture(autouse=True)
def chave_ficticia(monkeypatch):
    # Independente da ordem de coleta; nenhuma credencial real.
    monkeypatch.setattr(n, 'CHAVE_GROQ', 'teste')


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


def test_privacidade_remove_identificadores_e_restringe_imagens(monkeypatch):
    from privacidade import reduzir_identificadores
    texto = reduzir_identificadores('Mariana Silva, e-mail teste@exemplo.com, CPF 123.456.789-00. Leve um livro.')
    assert 'Mariana' not in texto and 'teste@exemplo.com' not in texto and '123.456.789-00' not in texto
    assert 'livro' in texto
    buscados = []
    monkeypatch.setattr(n, 'procurar_imagem', lambda t: buscados.append(t) or '')
    n.IMG.clear()
    c.post('/imagens',json={'cenas':[{'texto':'Mariana usa livro e água; francisco leva mochila.'}]})
    assert 'livro' in buscados and not {'mariana','francisco'} & set(buscados)


def test_groq_conversa_reduz_dados_em_texto_e_falas(monkeypatch):
    pedidos = []
    def fake(modelo, mensagens, *a, **k):
        pedidos.extend(mensagens)
        return 'Resposta fictícia'
    monkeypatch.setattr(n, 'pedir', fake)
    r = c.post('/conversar',json={'texto':'Mariana Silva usa livro.','falas':[{'quem':'user','texto':'teste@exemplo.com'}]})
    assert r.status_code == 200
    fontes = r.json()['fontes']
    assert len(fontes) == 3 and [f['id'] for f in fontes] == r.json()['rag']
    assert all(f"[{f['id']}] {f['regra']}" in pedidos[0]['content'] for f in fontes)
    conteudo = str(pedidos)
    assert 'Mariana' not in conteudo and 'teste@exemplo.com' not in conteudo


def test_saude_sem_consultar_provedor(monkeypatch):
    monkeypatch.setattr(n, 'pedir', lambda *a, **k: (_ for _ in ()).throw(AssertionError('rede proibida')))
    assert c.get('/saude').json() == {'ok': True}
    assert TestClient(main.app).get('/saude').status_code == 403


def test_fallback_quando_provedor_falha(monkeypatch):
    def falha(*a, **k):
        raise n.ErroIA('provedor indisponível fictício')
    monkeypatch.setattr(n, 'pedir', falha)
    r = c.post('/adaptar', json={'texto': CONSULTA, 'ia': True}).json()
    assert r['fallback'] and r['motor'] == 'regras' and r['preservado'] == 100
    h = c.post('/historia', json={'texto': CONSULTA, 'foco': 'Mario', 'ia': True}).json()
    assert h['fallback'] and not h['ia'] and not h['falta']
    assert c.post('/conversar', json={'texto': CONSULTA, 'falas': [{'quem':'user','texto':'Quando?'}]}).status_code == 503


def test_fallback_sem_chave(monkeypatch):
    monkeypatch.setattr(n, 'CHAVE_GROQ', '')
    r = c.post('/adaptar', json={'texto': CONSULTA, 'ia': True}).json()
    assert r['fallback'] and r['motor'] == 'regras'


def test_download_imagem_limitado_sem_rede(monkeypatch):
    import pytest
    class Resposta:
        def __enter__(self):
            return self
        def __exit__(self, *args):
            pass
        def read(self, limite):
            assert limite == 4 * 1024 * 1024 + 1
            return b'x' * limite
    monkeypatch.setattr(n.urllib.request, 'urlopen', lambda *a, **k: Resposta())
    with pytest.raises(ValueError, match='grande demais'):
        n.baixar('https://example.invalid/ficticio')


def test_buscas_concorrentes_nao_duplicam_termo(monkeypatch, tmp_path):
    from concurrent.futures import ThreadPoolExecutor
    monkeypatch.setattr(n, 'IMAGENS', tmp_path)
    monkeypatch.setattr(n, 'IMG', {})
    vistos = []
    monkeypatch.setattr(n, 'procurar_imagem', lambda termo: vistos.append(termo) or '')
    with ThreadPoolExecutor(2) as e:
        list(e.map(n.carregar_imagens, [['livro'], ['livro']]))
    assert vistos == ['livro']
    assert (tmp_path / 'indice.json').exists()
    assert not (tmp_path / 'indice.tmp').exists()


def test_indicadores_pedagogicos_seis_perfis_sem_rede(monkeypatch):
    def proibido(*a, **k):
        raise AssertionError('rede não autorizada')
    monkeypatch.setattr(n, 'pedir', proibido)
    monkeypatch.setattr(n, 'baixar', proibido)
    texto = 'A reunião será em 14/02/2027 às 10h. Traga 3 livros. Se não entregar, ligue para a escola.'
    for perfil in ('tea', 'tdah', 'dislexia', 'libras', 'visual', 'di'):
        r = c.post('/adaptar', json={'texto':texto, 'perfil':perfil})
        assert r.status_code == 200
        d = r.json()
        assert d['totalMarcadores'] >= 2
        assert d['preservado'] == 100 and not d['falta']
        assert '14/02/2027' in d['quando'] and '10h' in d['quando']
        assert any('3 livros' in p for p in d['passos'])
        assert 'ligue' in ' '.join(d['frases']).lower()
        assert len(d['frases']) == len(d['glosas'])


def test_indicador_sem_numeros_nao_afirma_validacao_semantica():
    r = c.post('/adaptar', json={'texto':'Leia o livro com calma.', 'perfil':'tea'}).json()
    assert r['totalMarcadores'] == 0
    # Campo legado permanece disponível; total zero distingue ausência de evidência numérica.
    assert r['preservado'] == 100
    assert n.faltando('Leve 12 livros.', 'Leve livros.') == ['12']


def test_sem_fontes_quando_ia_falha_ou_desligada(monkeypatch):
    def indisponivel(*a, **kwargs):
        raise n.ErroIA('indisponível')
    monkeypatch.setattr(n, 'pedir', indisponivel)
    for ia in (True, False):
        for rota in ('/adaptar','/historia'):
            dados = {'texto':CONSULTA, 'ia':ia}
            if rota == '/historia':
                dados['foco'] = 'livros'
            r = c.post(rota, json=dados)
            assert r.status_code == 200
            assert r.json()['fallback'] is ia
            assert r.json()['fontes'] == r.json()['rag'] == []


def test_multiagente_guardian_fallback_sem_chamada_extra(monkeypatch):
    pedidos = []
    def falso(modelo, mensagens, *args, **kwargs):
        pedidos.append(mensagens)
        return {'titulo':'Livro','resumo':'Traga 99 livros.','oque':'Traga 99 livros.',
                'passos':['Traga 99 livros.'],'frases':['Traga 99 livros.']}
    monkeypatch.setattr(n,'pedir',falso)
    d = c.post('/adaptar', json={'texto':'Traga 12 livros. teste@example.invalid','perfil':'tdah','ia':True}).json()
    assert len(pedidos)==1 and d['fallback'] and d['motor']=='regras'
    assert not d['falta'] and not d['fontes']
    assert '[TDAH-01]' in pedidos[0][0]['content']
    assert 'teste@example.invalid' not in str(pedidos)
    assert d['agentes']['motor']=='local'
    assert all(set(p)=={'id','estado'} for p in d['agentes']['passos'])


def test_multiagente_adaptacao_valida_uma_chamada(monkeypatch):
    pedidos = []
    def falso(modelo, mensagens, *args, **kwargs):
        pedidos.append(mensagens)
        return {'titulo':'Livros','resumo':'Traga 12 livros.','oque':'Traga 12 livros.',
                'passos':['Traga 12 livros.'],'frases':['Traga 12 livros.']}
    monkeypatch.setattr(n,'pedir',falso)
    d = c.post('/adaptar', json={'texto':'Traga 12 livros.','perfil':'visual','ia':True}).json()
    assert len(pedidos)==1 and not d['fallback']
    assert d['agentes']['motor']=='nuvem' and d['agentes']['passos'][2]['id']=='visual'
    assert len(d['fontes'])==3 and '[VIS-01]' in pedidos[0][0]['content']


def test_apoio_adaptativo_enum_e_mesma_chamada(monkeypatch):
    pedidos = []
    def falso(modelo, mensagens, *args, **kwargs):
        pedidos.append(mensagens)
        return {'titulo':'Livros','resumo':'Traga 12 livros.','oque':'Traga 12 livros.',
                'passos':['Traga 12 livros.'],'frases':['Traga 12 livros.']}
    monkeypatch.setattr(n, 'pedir', falso)
    assert c.post('/adaptar',json={'texto':'Traga 12 livros.','apoio':'qualquer texto','ia':True}).status_code==422
    d=c.post('/adaptar',json={'texto':'Traga 12 livros.','apoio':'ouvir','ia':True}).json()
    assert len(pedidos)==1 and d['motor']=='IA' and not d['fallback']
    assert 'leitura em voz alta' in pedidos[0][0]['content'] and not d['falta']
    d=c.post('/adaptar',json={'texto':'Traga 12 livros.','apoio':'uma','ia':False}).json()
    assert len(pedidos)==1 and d['motor']=='regras' and not d['falta']
