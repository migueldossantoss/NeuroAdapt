"""Validação local de conjunto sintético, sem treinamento ou rede."""
import hashlib
import json
from pathlib import Path

BASE=Path(__file__).resolve().parent / 'dataset.jsonl'
PERFIS={'tea','tdah','dislexia','visual','libras','di'}

def carregar(path=BASE):
    dados={k:[] for k in ('train','validation','test')}
    grupos={}; entradas=set()
    for linha in Path(path).read_text(encoding='utf8').splitlines():
        d=json.loads(linha)
        if set(d)!={'grupo','split','perfil','entrada','saida'} or d['split'] not in dados or d['perfil'] not in PERFIS:
            raise ValueError('Registro inválido.')
        if any(not isinstance(d[k],str) or not d[k].strip() or len(d[k])>6000 for k in ('grupo','entrada','saida')):
            raise ValueError('Registro vazio ou extenso.')
        if d['grupo'] in grupos and grupos[d['grupo']]!=d['split']: raise ValueError('Vazamento de grupo entre splits.')
        chave=hashlib.sha256(d['entrada'].strip().casefold().encode()).hexdigest()
        if chave in entradas: raise ValueError('Entrada duplicada.')
        entradas.add(chave); grupos[d['grupo']]=d['split']
        dados[d['split']].append(d)
    if not all(dados.values()): raise ValueError('Splits vazios.')
    return dados

def mensagens(d):
    return [{'role':'system','content':'Adapte um texto educacional fictício em português claro, sem mudar datas, números, condições ou negações.'},
            {'role':'user','content':f"Perfil: {d['perfil']}\nTexto: {d['entrada']}"},
            {'role':'assistant','content':d['saida']}]
