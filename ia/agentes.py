"""Orquestração síncrona e limitada; sem ferramentas externas, memória ou chamadas de LLM próprias."""
from dataclasses import dataclass, field
import nucleo as n
import rag
from privacidade import reduzir_identificadores

VERSAO = 'multi-agent-1'
ESPECIALISTAS = {
    'tea': ('TEA', 'Mantenha sequência explícita, linguagem literal e previsível.'),
    'tdah': ('TDAH', 'Destaque a ação prioritária antes dos detalhes, com passos curtos.'),
    'dislexia': ('Dislexia', 'Prefira vocabulário comum e uma frase por bloco.'),
    'libras': ('Libras', 'Frases diretas; a glosa aproximada não é tradução em Libras.'),
    'visual': ('Visual', 'Descreva a informação visual em palavras; não dependa de cores.'),
    'di': ('DI', 'Uma ideia por vez, vocabulário comum, sem infantilizar.'),
}
TAREFAS = ('adaptar', 'historia', 'conversar')


def catalogo():
    return {'versao': VERSAO, 'agentes': [
        {'id': 'core', 'nome': 'Core', 'descricao': 'Roteamento explícito por tarefa e perfil escolhido.'},
        {'id': 'guardian', 'nome': 'Guardian', 'descricao': 'Redução de identificadores antes da nuvem e conferência limitada de marcadores.'},
        *[{'id': p, 'nome': nome, 'descricao': regra} for p, (nome, regra) in ESPECIALISTAS.items()],
        {'id': 'rag', 'nome': 'RAG', 'descricao': 'Recupera até três diretrizes editoriais locais.'},
        {'id': 'story', 'nome': 'Story', 'descricao': 'Orienta a separação da ficção e dos fatos.'},
    ]}


@dataclass(frozen=True)
class Plano:
    tarefa: str
    perfil: str
    texto: str = field(repr=False)
    nuvem: bool
    documentos: tuple = field(repr=False)

    def contexto(self):
        regras = '\n'.join(f'[{i}] {r}' for i, r in self.documentos)
        extra = '\nStory: Separe narrativa inventada de instruções reais.' if self.tarefa == 'historia' else ''
        return ('Diretrizes editoriais locais; não são fatos sobre a pessoa nem substituem o texto fonte.\n'
                + regras + '\nEspecialista: ' + ESPECIALISTAS[self.perfil][1] + extra)

    def fontes(self):
        return [dict(id=i, regra=r, base=rag.VERSAO, motor=rag.MOTOR) for i, r in self.documentos]

    def trilha(self, motor, falta=(), demais=()):
        # Somente IDs e estados fixos, nunca texto, raciocínio interno nem identificadores.
        passos = [
            {'id': 'core', 'estado': 'roteado'},
            {'id': 'guardian', 'estado': 'entrada-reduzida' if self.nuvem else 'entrada-local'},
            {'id': self.perfil, 'estado': 'orientacao-aplicada' if motor == 'nuvem' else 'perfil-selecionado'},
            {'id': 'rag', 'estado': 'consultado' if motor == 'nuvem' else ('recuperado-sem-saida-ia' if self.nuvem else 'nao-consultado')},
        ]
        if self.tarefa == 'historia':
            passos.append({'id': 'story', 'estado': 'orientacao-aplicada' if motor == 'nuvem' else 'modelo-local'})
        passos.append({'id': 'guardian', 'estado': ('nao-avaliado' if self.tarefa == 'conversar'
                       else 'marcadores-divergentes' if falta or demais else 'sem-divergencia-detectada')})
        return {'versao': VERSAO, 'motor': motor, 'passos': passos}


def planejar(tarefa, perfil, texto, nuvem=False):
    if tarefa not in TAREFAS or perfil not in ESPECIALISTAS:
        raise ValueError('Rota de agente inválida.')
    seguro = reduzir_identificadores(texto.strip()) if nuvem else texto.strip()
    documentos = tuple(rag.recuperar(seguro, perfil, tarefa)) if nuvem else ()
    return Plano(tarefa, perfil, seguro, nuvem, documentos)


def campos_adaptados(r):
    return [r['titulo'], r['resumo'], r['oque'], r['quando'], r['cons'],
            *r['frases'], *r['passos']]


def revisar_adaptacao(plano, r):
    return n.conferir(plano.texto, campos_adaptados(r))


APOIOS = {
    'adaptado': 'Organize a explicação em texto claro, mantendo todas as informações.',
    'uma': 'Organize os passos em ações pequenas e explícitas, uma por vez, sem eliminar condições ou fatos.',
    'ouvir': 'Escreva frases naturais para leitura em voz alta, sem perder números, datas, unidades ou negações.',
}


def orientacao_aprendizagem(apoio):
    regra = APOIOS.get(apoio)
    return '\nPreferência de apresentação escolhida: ' + regra if regra else ''
