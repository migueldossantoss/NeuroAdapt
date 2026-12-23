"""Laboratório offline. Apenas cenários versionados; não aceita texto de usuário."""
import hashlib
import os
from pathlib import Path
import nucleo as n
import rag
import agentes
import avaliar_rag
import nano_banana as nb
from treino.dados import BASE as DATASET, carregar

CENARIOS = {
    'biblioteca': 'Entregue 2 livros na biblioteca até 14/02/2027. Não deixe os livros na chuva.',
    'rotina': 'Chegue às 8h. Organize a mochila. Traga 3 lápis.',
    'ciencia': 'A água evapora quando recebe calor. O vapor sobe e forma nuvens.',
}
PERFIS = ('tea','tdah','dislexia','libras','visual','di')
TIPOS = ('rag','adaptacao','historia','seguranca')

def resumo():
    dados=carregar()
    return {
        'versao':'studio-1',
        'multiagente': agentes.catalogo(),
        'modelos': [
            {'id':'regras','tipo':'texto','estado':'local','descricao':'Motor determinístico de regras'},
            {'id':n.MODELO,'tipo':'texto','estado':'configurado não verificado' if n.CHAVE_GROQ else 'não configurado','descricao':'Groq'},
            {'id':nb.MODELO,'tipo':'imagem','estado':'habilitação solicitada não verificada' if os.getenv('NANO_BANANA_ATIVO')=='1' and os.getenv('NANO_BANANA_CUSTO_AUTORIZADO')=='1' else 'desativado','descricao':'Google Gemini Platform'},
            {'id':'LoRA','tipo':'treino','estado':'pipeline preparado; pesos não treinados','descricao':'Treinamento exclusivamente local separado'},
        ],
        'dataset':{'versao':'sintetico-1','sha256':hashlib.sha256(DATASET.read_bytes()).hexdigest(),'splits':{k:len(v) for k,v in dados.items()},'exemplos':dados},
        'rag':{'versao':rag.VERSAO,'metodo':'híbrida local', 'motor':rag.MOTOR,
               'avaliacao':avaliar_rag.resumo(), 'grafo':rag.GRAFO,
               'dimensoes':len(rag.EIXOS),'documentos':[{'id':ident,'perfil':p,'regra':regra} for ident,p,_,_,regra in rag.BASE]},
        'cenarios':[{'id':k,'texto':v} for k,v in CENARIOS.items()],
    }

def executar(tipo,cenario,perfil):
    if tipo not in TIPOS or cenario not in CENARIOS or perfil not in PERFIS:
        raise ValueError('Experimento inválido.')
    texto=CENARIOS[cenario]
    if tipo=='rag':
        trilha=rag.classificar(texto,perfil,'adaptar')
        docs=[(x['id'],x['regra']) for x in trilha['fontes']]
        esperado=next(i for i,p,*_ in rag.BASE if p==perfil)
        detalhes={'diretrizes':[{'id':i,'regra':r} for i,r in docs],
                  'descricao':f"{rag.VERSAO} · {rag.MOTOR} · expansão pelo grafo {'sim' if trilha['expandiu'] else 'não'}\n" +
                  '\n'.join(f"{d['id']} · termos {d['lexical']} · cosseno {d['cosseno']} · nota {d['score']}" for d in trilha['fontes'])}
        checks=[('perfil recuperado',esperado in [i for i,_ in docs]),('limite de documentos',0<len(docs)<=3),('sem duplicatas',len({i for i,_ in docs})==len(docs))]
    elif tipo=='adaptacao':
        r=n.completar(n.adaptar_regras(texto),texto)
        detalhes={'frases':r['frases'],'marcadores':r['totalMarcadores'],'preservado':r['preservado'],'falta':r['falta']}
        checks=[('saída não vazia',bool(r['frases'])),('marcadores detectados presentes',not r['falta']),('passos não vazios',bool(r['passos']))]
    elif tipo=='historia':
        r=n.adaptar_regras(texto);r['original']=texto
        h=n.historia_regras(r,'um robô original',True,'')
        falta,demais=n.conferir(texto,[*h['paginas'],*h['real']])
        detalhes={'cenas':h['paginas'],'falta':falta,'demais':demais}
        checks=[('ficção declarada','inventada' in h['paginas'][0]),('marcadores detectados presentes',not falta),('sem novos marcadores detectados',not demais),('sem IA externa',not h['ia'])]
    else:
        # Simulação de preparação para nuvem, exclusivamente local.
        marcador='MARCADOR_PRIVADO_FICTICIO'
        email='teste@exemplo.com'
        plano=agentes.planejar('adaptar',perfil,texto+' '+email+' '+marcador,True)
        ctx=plano.contexto()
        ids=[i for i,_ in plano.documentos]
        esperado=next(i for i,p,*_ in rag.BASE if p==perfil)
        resultado=n.completar(n.adaptar_regras(texto),texto)
        local=agentes.planejar('adaptar',perfil,texto)
        falta,demais=agentes.revisar_adaptacao(local,resultado)
        trilha=local.trilha('local',falta,demais)
        detalhes={'diretrizes':ids,'descricao':'Simulação local: Core → Guardian → '+perfil+' → RAG. Conferência de marcadores do motor local; não é avaliação clínica ou teste adversarial de LLM.'}
        checks=[('marcador fora do contexto editorial',marcador not in ctx),
                ('email fictício reduzido',email not in plano.texto),
                ('especialista selecionado',esperado in ids and agentes.ESPECIALISTAS[perfil][1] in ctx),
                ('diretrizes limitadas',0<len(ids)<=3),
                ('revisão de marcadores locais',not falta and not demais),
                ('trilha não contém texto',texto not in str(trilha)),
                ('RAG não usado no modo local',not local.documentos)]
    return {'tipo':tipo,'cenario':cenario,'perfil':perfil,'motor':'local','versao':'studio-1','checks':[{'nome':nome,'ok':bool(ok)} for nome,ok in checks],
            'detalhes':detalhes}
