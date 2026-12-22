"""RAG local: recuperação lexical restrita a diretrizes editoriais versionadas.
Não indexa prontuários, perfis ou textos enviados por alunos.
"""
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

def recuperar(texto, perfil, tarefa, k=3):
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
