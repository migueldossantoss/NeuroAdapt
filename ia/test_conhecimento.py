import pytest

import avaliar_rag
import rag


def test_expansao_limitada_e_sem_texto_da_consulta():
    t = 'Biblioteca 884433 exemplo@teste.invalid'
    r = rag.classificar(t, 'tea', 'adaptar')
    assert r['expandiu'] and r['fontes'][1]['id'] == 'GER-02'
    assert r['fontes'][1]['cosseno'] > 0
    assert '884433' not in str(r) and 'teste.invalid' not in str(r)
    assert not rag.classificar('prazo da biblioteca', 'tea', 'adaptar')['expandiu']
    assert not rag.classificar('zzz', 'tea', 'adaptar')['expandiu']
    assert set(rag.GRAFO.values()).issubset(rag.EIXOS)


@pytest.mark.parametrize('texto,perfil,tarefa,alvo', avaliar_rag.CASOS)
def test_escopo_e_rastreabilidade(texto, perfil, tarefa, alvo):
    ids = rag.referencias(texto, perfil, tarefa)
    elegiveis = {i for i,p,ts,_,_ in rag.BASE if p in (perfil,'geral') and tarefa in ts.split()}
    assert alvo <= elegiveis
    assert len(ids) == len(set(ids)) == 3 and set(ids) <= elegiveis
    assert rag.recuperar(texto, perfil, tarefa, -1) == []
    assert rag.recuperar(texto, perfil, tarefa, 999) == rag.recuperar(texto, perfil, tarefa)
    ctx = rag.contexto(texto, perfil, tarefa)
    for item in rag.fontes(texto, perfil, tarefa):
        assert f"[{item['id']}] {item['regra']}" in ctx
        assert item['base'] == rag.VERSAO and item['motor'] == rag.MOTOR


def test_metricas_com_ausencia_e_segunda_posicao():
    casos = [('a','tea','adaptar',{'Y'}),('b','tea','adaptar',{'Z'})]
    assert avaliar_rag.medir(lambda *_: [('X',''),('Y','')],casos) == {
        'precisao':0.25, 'recall':0.5, 'mrr':0.25}
    r = avaliar_rag.resumo()
    assert r['hibrida']['precisao'] >= r['lexical']['precisao']
