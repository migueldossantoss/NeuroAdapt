import os
import pytest
os.environ.setdefault("SEGREDO_INTERNO","segredo-ficticio-de-teste-studio-1234")
import studio
import nucleo as n
from fastapi.testclient import TestClient
import main

c=TestClient(main.app,headers={'X-Segredo':os.environ['SEGREDO_INTERNO']})

def test_studio_resumo_catalogo_real_sem_segredos(monkeypatch):
    monkeypatch.setattr(n,'CHAVE_GROQ','SEGREDO_FICTICIO_NAO_EXIBIR')
    monkeypatch.setenv('NANO_BANANA_TOKEN','TOKEN_FICTICIO_NAO_EXIBIR')
    r=c.get('/studio/resumo')
    assert r.status_code==200
    assert r.json()['dataset']['splits']=={'train':6,'validation':2,'test':2}
    assert len(r.json()['rag']['documentos'])==10
    assert len(r.json()['dataset']['sha256'])==64
    assert 'FICTICIO_NAO_EXIBIR' not in r.text

def test_studio_rejeita_acesso_interno_sem_segredo_e_texto_arbitrario():
    anon=TestClient(main.app)
    assert anon.get('/studio/resumo').status_code==403
    corpo={'tipo':'rag','cenario':'rotina','perfil':'tea'}
    assert anon.post('/studio/experimento',json=corpo).status_code==403
    assert c.post('/studio/experimento',json={**corpo,'texto':'não aceito'}).status_code==422
    assert c.post('/studio/experimento',json={**corpo,'cenario':'https://example.invalid'}).status_code==422
    assert c.post('/studio/experimento',json={**corpo,'tipo':'treinar'}).status_code==422

@pytest.mark.parametrize('tipo',studio.TIPOS)
@pytest.mark.parametrize('cenario',studio.CENARIOS)
@pytest.mark.parametrize('perfil',studio.PERFIS)
def test_matriz_de_experimentos_offline(tipo,cenario,perfil,monkeypatch):
    def proibido(*a,**k): pytest.fail('chamada externa proibida')
    monkeypatch.setattr(n,'pedir',proibido)
    monkeypatch.setattr(n,'baixar',proibido)
    monkeypatch.setattr(studio.nb,'gerar',proibido)
    r=c.post('/studio/experimento',json={'tipo':tipo,'cenario':cenario,'perfil':perfil})
    assert r.status_code==200
    d=r.json()
    assert (d['tipo'],d['cenario'],d['perfil'],d['motor'])==(tipo,cenario,perfil,'local')
    assert d['checks'] and all(x['ok'] for x in d['checks'])
