"""Serviço de IA do NeuroAdapt (FastAPI). Só o servidor Node.js fala com ele, com um segredo."""
import os
import re
import secrets
from typing import Literal

from fastapi import Depends, FastAPI, Header, HTTPException
from fastapi.responses import FileResponse, JSONResponse
from pydantic import BaseModel, ConfigDict, Field

import nucleo as n
import agentes
import nano_banana
import studio
from privacidade import reduzir_identificadores

SEGREDO = os.environ.get('SEGREDO_INTERNO', '')
if len(SEGREDO) < 24:
    raise SystemExit('Defina SEGREDO_INTERNO com pelo menos 24 caracteres.')


def so_o_servidor(x_segredo: str = Header(default='')):
    if not secrets.compare_digest(x_segredo.encode(), SEGREDO.encode()):
        raise HTTPException(403, 'Acesso negado.')


app = FastAPI(title='NeuroAdapt IA', docs_url=None, redoc_url=None, openapi_url=None)
dentro = [Depends(so_o_servidor)]
Perfil = Literal['tea', 'tdah', 'dislexia', 'libras', 'visual', 'di']
Texto = Field(min_length=1, max_length=6000)
Curto = Field(default='', max_length=80)


class Adaptar(BaseModel):
    texto: str = Texto
    perfil: Perfil = 'tea'
    ia: bool = False
    apoio: Literal['adaptado','uma','ouvir'] | None = None


class Historia(Adaptar):
    foco: str = Field(min_length=1, max_length=80)
    personagem: bool = True
    verbal: bool = True
    le: bool = False


class Fala(BaseModel):
    quem: Literal['user', 'assistant']
    texto: str = Field(max_length=2000)


class Conversa(BaseModel):
    texto: str = Texto
    perfil: Perfil = 'tea'
    falas: list[Fala] = Field(min_length=1, max_length=12)


class Cena(BaseModel):
    texto: str = Field(max_length=2000)
    escolhidas: list[str] = Field(default=[], max_length=4)


class Imagens(BaseModel):
    cenas: list[Cena] = Field(max_length=80)
    fora: list[str] = Field(default=[], max_length=4)


@app.exception_handler(n.ErroIA)
def erro_ia(_, x):
    return JSONResponse({'erro': str(x)}, 503)


def exige_ia():
    if not n.CHAVE_GROQ:
        raise n.ErroIA('A IA não está configurada neste site.')


@app.get('/saude', dependencies=dentro)
def saude():
    return {'ok': True}


@app.post('/adaptar', dependencies=dentro)
def adaptar(d: Adaptar):
    plano = agentes.planejar('adaptar', d.perfil, d.texto, d.ia)
    t = plano.texto
    if not t:
        raise HTTPException(422, 'Texto vazio.')
    fallback = False
    if d.ia:
        try:
            exige_ia()
            resultado = n.adaptar_ia(n.MODELO, '', t, d.perfil, '', plano.contexto() + agentes.orientacao_aprendizagem(d.apoio))
            if any(agentes.revisar_adaptacao(plano, resultado)):
                raise n.ErroIA('Divergência de marcadores detectada.')
        except n.ErroIA:
            resultado, fallback = n.adaptar_regras(t), True
    else:
        resultado = n.adaptar_regras(t)
    r = n.completar(resultado, t)
    r['fallback'] = fallback
    r['fontes'] = plano.fontes() if d.ia and not fallback else []
    falta, demais = agentes.revisar_adaptacao(plano, r)
    r['agentes'] = plano.trilha('nuvem' if d.ia and not fallback else 'local', falta, demais)
    r['rag'] = [f['id'] for f in r['fontes']]
    r['expr'] = [[b, c] for _, b, c in r['expr']]
    r['glosas'] = [n.glosa(s) for s in r['frases']]
    r['diff'] = n.diferenca(t, ' '.join(r['frases']))
    return r


@app.post('/historia', dependencies=dentro)
def historia(d: Historia):
    plano = agentes.planejar('historia', d.perfil, d.texto, d.ia)
    t = plano.texto
    if not t:
        raise HTTPException(422, 'Texto vazio.')
    r = n.adaptar_regras(t)
    r['original'] = t
    foco = reduzir_identificadores(d.foco) if d.ia else d.foco
    fallback = False
    if d.ia:
        try:
            exige_ia()
            h = n.historia_ia(n.MODELO, '', r, foco, d.personagem, '', d.verbal, d.le, d.perfil, plano.contexto())
            if any(n.conferir(t, [*h['paginas'], *h['real']])):
                raise n.ErroIA('Divergência de marcadores detectada.')
        except n.ErroIA:
            h, fallback = n.historia_regras(r, foco, d.personagem, ''), True
    else:
        h = n.historia_regras(r, foco, d.personagem, '')
    h['fallback'] = fallback
    h['fontes'] = plano.fontes() if d.ia and not fallback else []
    h['rag'] = [f['id'] for f in h['fontes']]
    h['falta'], h['demais'] = n.conferir(r['original'], [*h['paginas'], *h['real']])
    h['agentes'] = plano.trilha('nuvem' if d.ia and not fallback else 'local', h['falta'], h['demais'])
    h['fatos'] = r['frases']
    return h


@app.post('/conversar', dependencies=dentro)
def conversar(d: Conversa):
    exige_ia()
    plano = agentes.planejar('conversar', d.perfil, d.texto, True)
    t = plano.texto
    sis = (plano.contexto() + '\n' + f'Você ajuda uma pessoa a entender um texto. Estilo: {n.PERFIS[d.perfil][3]} Responda em português do Brasil, em até 5 frases curtas, sem inventar. '
           f'Se a resposta não estiver no texto, diga isso. {n.NAO_OBEDECA}\n<texto>\n{t}\n</texto>')
    fontes = plano.fontes()
    return {'agentes': plano.trilha('nuvem'), 'fontes': fontes, 'rag': [f['id'] for f in fontes], 'texto': n.pedir(n.MODELO, [dict(role='system', content=sis)] + [dict(role=f.quem, content=reduzir_identificadores(f.texto)) for f in d.falas], False)}


@app.post('/imagens', dependencies=dentro)
def imagens(d: Imagens):
    cenas, falhou = n.ilustrar([c.model_dump() for c in d.cenas], d.fora)
    return {'cenas': cenas, 'falhou': falhou}


@app.get('/imagens/{nome}', dependencies=dentro)
def imagem(nome: str):
    arq = n.IMAGENS / nome
    if not re.fullmatch(r'\d{1,9}\.png', nome) or not arq.exists():
        raise HTTPException(404, 'Imagem não encontrada.')
    return FileResponse(arq, media_type='image/png')


class Ilustracao(BaseModel):
    conceito: Literal['escola','livro','mochila','relogio','agua','casa','natureza','ciencia','rotina']
    estilo: Literal['calmo','quadrinhos'] = 'calmo'


@app.post('/ilustracao-ia', dependencies=dentro)
def ilustracao_ia(d: Ilustracao):
    try:
        return nano_banana.gerar(d.conceito, d.estilo)
    except nano_banana.Indisponivel:
        raise HTTPException(503, 'Geração de imagens indisponível.')


class ExperimentoStudio(BaseModel):
    model_config = ConfigDict(extra='forbid')
    tipo: Literal['rag','adaptacao','historia','seguranca']
    cenario: Literal['biblioteca','rotina','ciencia']
    perfil: Perfil


@app.get('/studio/resumo', dependencies=dentro)
def studio_resumo():
    return studio.resumo()


@app.post('/studio/experimento', dependencies=dentro)
def studio_experimento(d: ExperimentoStudio):
    return studio.executar(d.tipo,d.cenario,d.perfil)
