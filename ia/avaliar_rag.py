"""Conjunto sintético de desenvolvimento. Nunca usa o histórico de usuários."""
import rag

# Consulta, perfil, tarefa, conjunto de diretrizes relevantes sem ordem.
CASOS = (
    ('Leia o livro da biblioteca.', 'tea', 'adaptar', {'TEA-01', 'GER-02'}),
    ('Prepare a lição em classe.', 'tdah', 'adaptar', {'TDAH-01', 'GER-02'}),
    ('A aula terá um exercício.', 'dislexia', 'adaptar', {'DIS-01', 'GER-02'}),
    ('Descreva o gráfico da prova.', 'visual', 'adaptar', {'VIS-01', 'GER-02'}),
    ('A escola anunciou uma atividade.', 'libras', 'adaptar', {'LIB-01', 'GER-02'}),
    ('A tarefa é de leitura.', 'di', 'adaptar', {'DI-01', 'GER-02'}),
    ('O prazo é às 9 horas.', 'tdah', 'adaptar', {'TDAH-01', 'GER-01'}),
    ('É proibido entrar após o horário.', 'tea', 'adaptar', {'TEA-01', 'GER-01'}),
    ('Pague a multa amanhã.', 'visual', 'adaptar', {'VIS-01', 'GER-01'}),
    ('A data de entrega da tarefa mudou.', 'di', 'adaptar', {'DI-01', 'GER-01'}),
    ('A turma fará um seminário.', 'libras', 'adaptar', {'LIB-01', 'GER-02'}),
    ('Crie um conto.', 'tea', 'historia', {'TEA-01', 'HIS-01'}),
    ('Explique a cena e o personagem.', 'visual', 'historia', {'VIS-01', 'HIS-01'}),
    ('Minha dúvida é sobre a rotina.', 'dislexia', 'conversar', {'DIS-01', 'CON-01'}),
    ('Como começar?', 'tdah', 'conversar', {'TDAH-01', 'CON-01'}),
)


def medir(busca, casos=CASOS, k=2):
    if k not in (1, 2, 3) or not casos:
        raise ValueError('Amostra ou corte inválido')
    precisao = recall = mrr = 0
    for texto, perfil, tarefa, alvo in casos:
        ids = [i for i, _ in busca(texto, perfil, tarefa, 3)]
        acertos = len(alvo.intersection(ids[:k]))
        precisao += acertos / k
        recall += acertos / len(alvo)
        mrr += next((1/n for n, i in enumerate(ids, 1) if i in alvo), 0)
    return {kpi: round(valor / len(casos), 4) for kpi, valor in
            [('precisao', precisao), ('recall', recall), ('mrr', mrr)]}


def resumo():
    return dict(amostras=len(CASOS), k=2, lexical=medir(rag.lexical), hibrida=medir(rag.recuperar))


if __name__ == '__main__':
    import json
    print(json.dumps(resumo()))
