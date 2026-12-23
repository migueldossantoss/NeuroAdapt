import base64
import json
import pytest
import rag
import nano_banana as nb
from treino.finetune import carregar, mensagens

def test_rag_relevante_e_sem_dados_do_usuario():
    texto='Rotina e sequência para Aluno Ficticio Maria teste@example.invalid'
    ids=rag.referencias(texto,'tea','historia')
    assert ids[0]=='TEA-01' and 'HIS-01' in ids and len(ids)==3
    ctx=rag.contexto(texto,'tea','historia')
    assert 'Maria' not in ctx and 'example.invalid' not in ctx
    assert 'diretrizes' in ctx.lower()
    assert 'TDAH-01' in rag.referencias('tarefa prazo','tdah','adaptar')
    assert not any(i.startswith('TEA') for i in rag.referencias('tarefa','tdah','adaptar'))

def test_rag_aparece_no_prompt_sem_chamar_groq(monkeypatch):
    import nucleo as n
    vistos=[]
    def falso(modelo, mensagens, *a, **kw):
        vistos.extend(mensagens)
        return {'titulo':'T','resumo':'Leia.','oque':'Leia.','passos':['Leia.'],'frases':['Leia.']}
    monkeypatch.setattr(n,'pedir',falso)
    n.adaptar_ia('ficticio','','Leia.','tea','')
    assert vistos[0]['role']=='system' and '[TEA-01]' in vistos[0]['content']

def test_nano_desligado_nao_toca_rede(monkeypatch):
    monkeypatch.delenv('NANO_BANANA_ATIVO',raising=False)
    monkeypatch.setattr(nb.urllib.request,'build_opener',lambda *a: pytest.fail('rede proibida'))
    with pytest.raises(nb.Indisponivel): nb.gerar('livro','calmo')

def test_nano_request_e_imagem_mock(monkeypatch):
    for k,v in {'NANO_BANANA_ATIVO':'1','NANO_BANANA_CUSTO_AUTORIZADO':'1','NANO_BANANA_PROJETO':'projeto-ficticio','NANO_BANANA_TOKEN':'token-ficticio'}.items():
        monkeypatch.setenv(k,v)
    # Pixel PNG fictício, sem chamadas reais.
    png=base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/5ioAAAAASUVORK5CYII=')
    class Resp:
        def __enter__(self): return self
        def __exit__(self,*a): pass
        def read(self,n): return json.dumps({'candidates':[{'content':{'parts':[{'inlineData':{'mimeType':'image/png','data':base64.b64encode(png).decode()}}]}}]}).encode()
    class Opener:
        def open(self,req,timeout):
            assert req.full_url.endswith('/locations/global/publishers/google/models/gemini-nano-banana-3:generateContent')
            assert req.get_header('Authorization')=='Bearer token-ficticio'
            assert timeout==45
            prompt=json.loads(req.data)['contents'][0]['parts'][0]['text']
            assert 'livro' in prompt and 'token-ficticio' not in prompt
            return Resp()
    monkeypatch.setattr(nb.urllib.request,'build_opener',lambda *a:Opener())
    d=nb.gerar('livro','calmo')
    assert d['modelo']==nb.MODELO and d['mime']=='image/png' and base64.b64decode(d['dados'])==png
    historia=nb.gerar_historia(['mochila','livro'])
    assert historia['mime']=='image/png' and 'Cenas fictícias' in historia['alt']
    with pytest.raises(nb.Indisponivel): nb.gerar('dados pessoais','calmo')

def test_dataset_separado_e_recusa_vazamento(tmp_path):
    dados=carregar()
    assert {k:len(v) for k,v in dados.items()}=={'train':6,'validation':2,'test':2}
    assert mensagens(dados['train'][0])[-1]['role']=='assistant'
    d=[*dados['train'],*dados['validation'],*dados['test']]
    d[-1]['grupo']=d[0]['grupo']
    arq=tmp_path/'teste.jsonl'; arq.write_text('\n'.join(json.dumps(x) for x in d))
    with pytest.raises(ValueError,match='Vazamento'): carregar(arq)

def test_storyboard_ordenado_e_sem_texto_livre(monkeypatch):
    def mock(prompt, alt, proporcao):
        assert 'exatamente 3 painéis' in prompt
        assert prompt.index('Painel 1: organizar uma mochila') < prompt.index('Painel 2: chegar à entrada de uma escola') < prompt.index('Painel 3: ler um livro aberto')
        assert 'fotorrealista' in prompt and 'fictício' in prompt
        assert proporcao == '16:9'
        return {'alt':alt}
    monkeypatch.setattr(nb,'_gerar',mock)
    assert 'Cenas fictícias' in nb.gerar_historia(['mochila','escola','livro'])['alt']
    for invalidos in ([], ['livro']*5, ['Nome Fictício'], ['livro',{}], 'livro'):
        with pytest.raises(nb.Indisponivel): nb.gerar_historia(invalidos)

def test_storyboard_sem_autorizacao_nao_acessa_rede(monkeypatch):
    monkeypatch.setenv('NANO_BANANA_ATIVO','1')
    monkeypatch.setenv('NANO_BANANA_CUSTO_AUTORIZADO','0')
    monkeypatch.setattr(nb.urllib.request,'build_opener',lambda *a: pytest.fail('rede proibida'))
    with pytest.raises(nb.Indisponivel): nb.gerar_historia(['escola'])
