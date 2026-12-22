# Fase 3 — Performance, Scalability & Observability

Base: d899e5c6721b44729b93c0f5bda8080219abd429 (Fase 2). Branch isolada; sem promoção.
Dados exclusivamente fictícios. Nenhuma chamada à Groq, Google real, Neon ou ARASAAC durante os testes.

## Controles

| ID | Entrega |
|---|---|
| PERF-01 | Quatro índices: expiração de sessão, último acesso de conta, listagem de histórias por conta/data e perfis por conta/data. |
| PERF-02 | Limites de concorrência e de download (4 MiB por resposta de imagem); serialização dos lotes de pictogramas para deduplicar pesquisas e publicação atômica do índice de cache. |
| PERF-03 | Importação dinâmica do módulo Libras apenas ao entrar nessa área; limpeza imediata do armazenamento legado preservada; proteção contra permissão de câmera tardia. |
| PERF-04 | Admissão por processo, sem fila, com padrões: 3 chamadas generativas, 8 adaptações locais, 2 lotes de imagens; 503 na saturação, antes da reserva de cota. |
| PERF-05 | Contadores e histograma de latência em categorias fixas; RSS/heap, pool e ocupação dos portões. Emissão JSON opcional a cada 60 s; não há endpoint público, novos serviços ou rastreamento individual. |
| PERF-06 | Testes de carga local, saturação, liberação de vagas, recuperação, privacidade de métricas e SQL. |
| PERF-07 | Reinício de aplicação com migrações já aplicadas evita lock/DDL, mantendo transação/lock se houver migração pendente. Não mede cold start do Render. |
| PERF-08 | Ensaio sintético de capacidade; não representa uma escola real nem dimensiona infraestrutura. |

## Configuração (somente para eventual ambiente de homologação autorizado)

IA_CONCORRENCIA=3; ADAPTACAO_CONCORRENCIA=8; IMAGENS_CONCORRENCIA=2.
Limites positivos validados (máximos 16, 32 e 8). METRICAS_LOCAIS=1 habilita a emissão agregada por stdout, sem nomes, caminhos específicos, tokens, IP ou conteúdos. Desligado por padrão. As cotas da Fase 1 continuam persistentes; não alterar limites de provedor.
O portão é por processo Node e não é um limite distribuído. Requisições excedentes recebem 503; não há repetição automática. Os contadores de ocupação/pico são cumulativos por processo; histograma HTTP é reiniciado por janela.

## Resultados locais reais

PostgreSQL incorporado 19 pré-release, descartável, loopback. 20.000 sessões sintéticas, 20 vencidas; EXPLAIN (ANALYZE, BUFFERS) no SELECT de sessões vencidas, removendo o índice só dentro da transação de teste e revertendo-a.

| Variante | Plano | Blocos compartilhados lidos/tocados |
|---|---|---:|
| Sem índice | Seq Scan | 188 |
| Com índice | Index Scan | 3 |

Redução de 98,4% nessa métrica específica. Não implica redução equivalente de latência de toda a aplicação nem de IO físico.

| Onda HTTP concorrente | HTTP 200 | HTTP 503 | Pico upstream | Duração | p95 de todas as respostas |
|---:|---:|---:|---:|---:|---:|
| 40 | 21 | 19 | 8 | 792 ms | 740 ms |
| 80 | 16 | 64 | 8 | 650 ms | 610 ms |

Execução final, upstream Python simulado com 150 ms de atraso, sem Groq. O p95 inclui respostas rejeitadas, não é latência de adaptação real. O teste confirmou retorno a 200 após a saturação. Não é resultado de throughput sustentado. Outra execução anterior retornou 16/40 e 16/80 sucessos, ilustrando variação de escalonamento. Nenhuma garantia de 40/80 alunos simultâneos.
Teste adicional manteve 3 chamadas generativas fictícias em andamento; uma quarta foi recusada sem gastar cota e depois conseguiu usar toda sua cota fictícia de 3 chamadas.

Frontend: 89.283 bytes brutos do script de visão não são mais requisitados na entrada padrão. WASM/MediaPipe já eram carregados sob demanda ao ligar a câmera. Não é uma medida de tempo ou de tráfego comprimido do navegador.

24 testes Node, 13 Python, 5 cenários de backup simulado, build web aprovados. Git diff --check aprovado. Aviso de depreciação do TestClient permanece.
Reprodução:
- (cd ia && pytest -q)
- (cd servidor && TEST_DATABASE_URL=postgresql://postgres:teste@127.0.0.1:5432/neuroadapt_test npm test)
- (cd web && npm run build)
- bash ops/test-backup.sh
A suíte de integração apaga o esquema public; nunca executar contra produção ou túnel para produção.

## Antes de promover

- Validar a Fase 2 (TLS real, política de channel binding, restauração e container). Não alterar a configuração real agora.
- A migração 003 cria índices dentro da transação de migrações existente; em base grande pode bloquear escritas e exceder timeouts. Medir em homologação, verificar espaço e planejar janela/DDL concorrente se necessário. Não remover índices anteriores sem EXPLAIN de outras consultas.
- Verificar câmera real, mobile, renderização, tempos de carregamento e permissão em navegador. Aqui houve build e testes VM, não teste de dispositivo.
- Ensaiar carga sustentada com várias contas fictícias e Python real sem Groq em homologação, comparar p95 das respostas bem-sucedidas, taxa de rejeição e memória. Não aprovar aumento de limites sem dados e autorização. Para um eventual piloto escolar espaçar requisições, medir em degraus e registrar critérios de sucesso e orçamento antes de escalar.
- Medir cold start real do Render somente em etapa futura autorizada. Não há prova de economia de CPU/RAM em produção, nem alteração de plano ou logging remoto.

### Compatibilidade Neon (hotfix F7)

O formato `sslmode=require&channel_binding=require` é aceito com TLS e
validação de certificados obrigatórios. O driver pg 8.23.1 prioriza
SCRAM-SHA-256-PLUS; o cliente especializado recusa MD5, senha em texto
e SCRAM sem vínculo quando a URL exige o vínculo. O hook do pool
só admite conexão após validação da assinatura final SCRAM-PLUS.
Parâmetros desconhecidos, duplicados e modos TLS inseguros continuam
recusados. O contrato do driver deve ser testado a cada atualização.
Falhas de inicialização registram código e categoria, sem URL ou stack.
