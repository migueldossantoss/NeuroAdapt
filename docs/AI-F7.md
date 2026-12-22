# Fase 7 · Recuperação de diretrizes

A aplicação consulta dez regras editoriais fixas. O perfil e a tarefa restringem os candidatos antes da classificação. Nenhum texto enviado entra no índice ou no grafo. O RAG orienta a redação. As diretrizes não verificam fatos nem sustentam conclusões clínicas.

## Como funciona

1. O motor normaliza acentos e usa até 6.000 caracteres. O primeiro passe conta palavras-chave distintas.
2. Em empate entre as duas regras gerais, um controlador por regras expande conceitos por uma aresta do grafo. Não há agente autônomo, rede ou modelo adicional.
3. A representação local usa presença binária e IDF suavizado em 38 dimensões com normalização L2. Um vetor vazio tem similaridade zero. São vetores esparsos de vocabulário fixo, sem treinamento neural.
4. A nota soma prioridade (4 para perfil, 2 para regra específica da tarefa), 0,4 vezes a fração de acertos lexicais limitada a três e 0,6 vezes o cosseno. O desempate usa o ID. Retornam até três diretrizes.
5. A interface exibe texto, ID e versões das diretrizes enviadas no contexto. No modo por regras e em falhas do provedor a lista fica vazia. O Studio compara os motores e registra as notas apenas em experimentos fictícios.

## Reprodução

Com as dependências de teste da IA instaladas, execute na raiz do projeto.

```sh
python3 ia/avaliar_rag.py
(cd ia && python3 -m pytest -q)
(cd ops/pgvector && npm ci --ignore-scripts --no-audit --no-fund && npm test)
```

O laboratório opcional usa PGlite em memória com a extensão vector, uma tabela temporária e busca exata por cosseno. Recalcula filtros e ranking em SQL e compara os IDs e cossenos com Python (tolerância de 0,000001). Não lê credenciais, não cria migração e não faz parte da imagem de produção. O caminho normal da aplicação usa Python em memória.

## Limites do ensaio

Em 15 consultas sintéticas de desenvolvimento, a busca lexical da Fase 6 acertou 25 de 30 diretrizes esperadas nas duas primeiras posições e a híbrida acertou 29. Precisão e recall coincidem porque cada caso tem duas referências. O MRR nos três primeiros foi 1 nos dois motores, pois a regra de perfil já vem primeiro. “A turma fará um seminário” ficou sem correspondência e o desempate favoreceu GER-01.

Na adaptação há três candidatos para três vagas, então muda a ordem. Em histórias e conversas há quatro candidatos e a última vaga depende da recuperação. A amostra não mede qualidade de respostas, ganho educacional ou desempenho em escala. Antes de ampliar o uso, avaliar em um conjunto independente com relevância anotada por educadores.
