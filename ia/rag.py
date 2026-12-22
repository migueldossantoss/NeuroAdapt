"""RAG local: recuperação híbrida restrita a diretrizes editoriais versionadas.
Não indexa prontuários, perfis ou textos enviados por alunos.
"""
import math
import re
import unicodedata

VERSAO = 'editorial-1'
BASE = (
    ('GER-01', 'geral', 'adaptar historia conversar', 'prazo data horário valor obrigação proibição',
     'Preserve datas, quantidades, condições, obrigações e negações. Diferencie informação do texto e explicação. Não invente.'),
    ('GER-02', 'geral', 'adaptar historia conversar', 'escola ensino atividade tarefa leitura',
     'Use português claro e respeitoso; não infantilize. Se não houver informação no texto, diga que não consta.'),
    ('TEA-01', 'tea', 'adaptar historia conversar', 'rotina sequência mudança transição atividade',
     'Use linguagem literal, sequência previsível e passos explícitos. Não presuma necessidades iguais para todas as pessoas autistas.'),
    ('TDAH-01', 'tdah', 'adaptar historia conversar', 'tarefa prazo atenção organização',
     'Mostre a ação prioritária e divida tarefas em passos verificáveis, sem julgamentos.'),
    ('DIS-01', 'dislexia', 'adaptar historia conversar', 'leitura frases texto palavras',
     'Use frases claras, vocabulário comum e parágrafos curtos, preservando os termos necessários.'),
    ('LIB-01', 'libras', 'adaptar historia conversar', 'sinal visual surdez glosa',
     'A glosa em português é aproximada; não afirme que equivale a tradução em Libras.'),
    ('VIS-01', 'visual', 'adaptar historia conversar', 'imagem leitura descrição visão',
     'Descreva em palavras as informações visuais relevantes e não dependa de cores ou imagens.'),
    ('DI-01', 'di', 'adaptar historia conversar', 'aprendizagem ideia simples passo',
     'Apresente uma ideia por vez, com exemplos concretos, linguagem respeitosa e sem alterar fatos.'),
    ('HIS-01', 'geral', 'historia', 'historia personagem cena narração',
     'Identifique a ficção. Separe a narrativa das instruções reais; não invente dados, diagnóstico ou promessa.'),
    ('CON-01', 'geral', 'conversar', 'pergunta dúvida explicar',
     'Responda apenas com base no texto fornecido, sem aconselhamento clínico.'),
)

def tokens(t):
    s = unicodedata.normalize('NFKD', t.lower())
    return set(re.findall('[a-z0-9]+', ''.join(c for c in s if not unicodedata.combining(c))))

def lexical(texto, perfil, tarefa, k=3):
    q = tokens(texto[:6000])
    candidatos = []
    for ident, p, tarefas, chave, regra in BASE:
        if p not in (perfil,'geral') or tarefa not in tarefas.split():
            continue
        score = len(q & tokens(chave)) + (8 if p == perfil else 0) + (5 if (tarefa == 'historia' and ident == 'HIS-01') or (tarefa == 'conversar' and ident == 'CON-01') else 0)
        candidatos.append((-score, ident, regra))
    return [(i, r) for _, i, r in sorted(candidatos)[:max(0,min(k,3))]]

def contexto(texto, perfil, tarefa):
    docs = recuperar(texto, perfil, tarefa)
    return 'Diretrizes editoriais locais; não são fatos sobre a pessoa nem substituem o texto fonte.\n' + '\n'.join(f'[{i}] {r}' for i,r in docs)

def referencias(texto, perfil, tarefa):
    return [i for i,_ in recuperar(texto,perfil,tarefa)]

MOTOR = 'hibrido-1'
# Grafo editorial dirigido. Só ligamos termos curados, nunca entidades de alunos.
GRAFO = {
    'biblioteca': 'leitura', 'livro': 'leitura', 'livros': 'leitura',
    'ler': 'leitura', 'aula': 'ensino', 'classe': 'escola', 'colegio': 'escola',
    'estudo': 'ensino', 'licao': 'atividade', 'exercicio': 'atividade',
    'dever': 'tarefa', 'prova': 'atividade', 'professor': 'ensino',
    'vencimento': 'prazo', 'entregue': 'prazo', 'entrega': 'prazo',
    'amanha': 'data', 'segunda': 'data', 'hora': 'horario', 'horas': 'horario',
    'custo': 'valor', 'preco': 'valor', 'pague': 'valor', 'multa': 'valor',
    'obrigatorio': 'obrigacao', 'vedado': 'proibicao', 'proibido': 'proibicao',
    'troca': 'mudanca', 'ordem': 'sequencia', 'foco': 'atencao',
    'planejar': 'organizacao', 'figura': 'imagem', 'grafico': 'imagem',
    'gesto': 'sinal', 'termos': 'palavras', 'etapa': 'passo',
    'conto': 'historia', 'enredo': 'narracao', 'esclarecer': 'explicar',
}
CHAVES = {i: tokens(c) for i, _, _, c, _ in BASE}
EIXOS = sorted(set.union(*CHAVES.values()))
IDF = [1 + math.log((1 + len(BASE))/(1 + sum(x in c for c in CHAVES.values())))
       for x in EIXOS]


def vetor(termos):
    bruto = [peso if x in termos else 0 for x, peso in zip(EIXOS, IDF)]
    norma = math.hypot(*bruto) or 1
    return [x/norma for x in bruto]


VETORES = {i: vetor(c) for i, c in CHAVES.items()}


def planejar(texto, perfil, tarefa):
    docs = [(i, p, r) for i, p, tarefas, _, r in BASE
            if p in (perfil, 'geral') and tarefa in tarefas.split()]
    q = tokens(texto[:6000])
    # Se a primeira busca não distingue as duas regras gerais, rever por conceitos.
    diretos = {i: len(q & CHAVES[i]) for i, _, _ in docs}
    expandir = diretos.get('GER-01') == diretos.get('GER-02')
    extras = {GRAFO[x] for x in q if x in GRAFO} - q if expandir else set()
    return docs, diretos, vetor(q | extras), bool(extras)


def classificar(texto, perfil, tarefa, k=3):
    docs, diretos, consulta, expandiu = planejar(texto, perfil, tarefa)
    ranking = []
    for i, p, regra in docs:
        similaridade = sum(a*b for a, b in zip(consulta, VETORES[i]))
        # Reranking por finalidade. Perfil e restrição de tarefa são obrigatórios.
        prioridade = 4 if p == perfil and p != 'geral' else 2 if i in ('HIS-01','CON-01') else 0
        score = prioridade + .4 * min(diretos[i], 3)/3 + .6 * similaridade
        ranking.append(dict(id=i, regra=regra, lexical=diretos[i],
                            cosseno=round(similaridade, 6), score=round(score, 6)))
    ranking.sort(key=lambda d: (-d['score'], d['id']))
    return {'motor': MOTOR, 'base': VERSAO, 'expandiu': expandiu,
            'fontes': ranking[:max(0, min(k, 3))]}


def recuperar(texto, perfil, tarefa, k=3):
    return [(d['id'], d['regra']) for d in classificar(texto, perfil, tarefa, k)['fontes']]


def fontes(texto, perfil, tarefa):
    return [dict(id=i, regra=r, base=VERSAO, motor=MOTOR)
            for i, r in recuperar(texto, perfil, tarefa)]
