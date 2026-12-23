"""Integração Vertex/Gemini Platform. Desligada por padrão; nunca envia texto do aluno."""
import base64
import binascii
import json
import os
import re
import urllib.request

MODELO = 'gemini-nano-banana-3'
CONCEITOS = {'escola':'uma escola', 'livro':'um livro aberto', 'mochila':'uma mochila', 'relogio':'um relógio sem números legíveis',
             'agua':'um copo de água', 'casa':'uma casa', 'natureza':'uma árvore e um jardim', 'ciencia':'materiais de ciência escolar', 'rotina':'uma sequência visual de tarefas comuns'}
ESTILOS = {'calmo':'ilustração plana suave, fundo neutro, poucos elementos, sem estímulos intensos', 'quadrinhos':'quadrinho educativo simples, contornos claros, fundo calmo'}

class Indisponivel(Exception):
    pass

class SemRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None

CENAS = {
    'escola':'chegar à entrada de uma escola', 'livro':'ler um livro aberto',
    'mochila':'organizar uma mochila', 'relogio':'consultar um relógio sem números legíveis',
    'agua':'beber um copo de água', 'casa':'organizar objetos em casa',
    'natureza':'observar uma árvore em um jardim', 'ciencia':'observar materiais de ciência escolar',
    'rotina':'organizar objetos para uma tarefa cotidiana',
}

def gerar(conceito, estilo):
    if conceito not in CONCEITOS or estilo not in ESTILOS:
        raise Indisponivel()
    prompt = f'Ilustração educativa original de {CONCEITOS[conceito]}. {ESTILOS[estilo]}. Sem pessoas identificáveis, texto, logotipos ou personagens de terceiros.'
    return _gerar(prompt, 'Ilustração educativa de '+CONCEITOS[conceito], '1:1')

def gerar_historia(conceitos):
    if not isinstance(conceitos, list) or not 1 <= len(conceitos) <= 4 or any(not isinstance(c, str) or c not in CENAS for c in conceitos):
        raise Indisponivel()
    paineis = '; '.join(f'Painel {i}: {CENAS[c]}' for i,c in enumerate(conceitos,1))
    prompt = (f'Storyboard educativo fotorrealista original, com exatamente {len(conceitos)} painéis em ordem de leitura, da esquerda para a direita e de cima para baixo. '
              f'{paineis}. Mesmo personagem adulto fictício, não identificável, roupas consistentes, iluminação natural suave, ambientes simples e baixa carga sensorial. '
              'Separação clara entre painéis. Sem texto, letras, logotipos, personagens de terceiros ou pessoas reais identificáveis. Representação fictícia, não registro documental.')
    return _gerar(prompt, 'Cenas fictícias geradas por IA: '+ '; '.join(CENAS[c] for c in conceitos), '16:9')

def _gerar(prompt, alt, proporcao):
    if os.getenv('NANO_BANANA_ATIVO') != '1' or os.getenv('NANO_BANANA_CUSTO_AUTORIZADO') != '1':
        raise Indisponivel()
    projeto = os.getenv('NANO_BANANA_PROJETO','')
    token = os.getenv('NANO_BANANA_TOKEN','')
    if not re.fullmatch('[a-z][a-z0-9-]{4,28}[a-z0-9]', projeto) or not token:
        raise Indisponivel()
    corpo = {'contents':[{'role':'user','parts':[{'text':prompt}]}], 'generationConfig':{'responseModalities':['TEXT','IMAGE'], 'imageConfig':{'imageSize':'1K','aspectRatio':proporcao}}}
    url = f'https://aiplatform.googleapis.com/v1/projects/{projeto}/locations/global/publishers/google/models/{MODELO}:generateContent'
    requisicao = urllib.request.Request(url, data=json.dumps(corpo).encode(), headers={'Authorization':'Bearer '+token,'Content-Type':'application/json'})
    try:
        with urllib.request.build_opener(SemRedirect()).open(requisicao, timeout=45) as r:
            bruto = r.read(8*1024*1024+1)
        if len(bruto)>8*1024*1024: raise ValueError()
        j=json.loads(bruto)
        for c in j.get('candidates',[]):
            for p in c.get('content',{}).get('parts',[]):
                if p.get('thought'): continue
                d=p.get('inlineData',{})
                mime=d.get('mimeType')
                if mime not in ('image/png','image/jpeg'): continue
                data=base64.b64decode(d.get('data',''),validate=True)
                if not data or len(data)>4*1024*1024: raise ValueError()
                if mime=='image/png' and not data.startswith(b'\x89PNG\r\n\x1a\n'): raise ValueError()
                if mime=='image/jpeg' and not data.startswith(b'\xff\xd8\xff'): raise ValueError()
                return {'modelo':MODELO,'mime':mime,'dados':base64.b64encode(data).decode(),'alt':alt}
    except (OSError,ValueError,TypeError,KeyError,AttributeError,binascii.Error):
        raise Indisponivel() from None
    raise Indisponivel()
