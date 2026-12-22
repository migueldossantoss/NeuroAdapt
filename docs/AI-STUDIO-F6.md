# Fase 6 — NeuroAdapt AI Studio

Base: c99cae0d2a330eac779fb1f7140baed96807254b (Fase 5).
Branch independente, sem merge, sem deploy, sem acesso ao banco de produção e sem chamadas comerciais.

## Entrega

| Módulo | Implementação |
|---|---|
| Visão geral | Inventário real de modelos/pipelines, diretrizes, contagens de dados fictícios e verificações históricas. |
| Model Studio | Catálogo somente leitura: regras, configuração observada do Groq, Nano Banana 3 e pipeline LoRA. Não testa disponibilidade externa. |
| Dataset Studio | Catálogo versionado, SHA-256, splits, exemplos, filtro e download JSONL do conjunto fictício. Não aceita upload nem dados pessoais. |
| RAG Studio | Exibe a base editorial lexical local versionada, com laboratório de recuperação. |
| Training Studio | Plano exportável de ensaio LoRA, parâmetros e instruções para execução local manual; não inicia treinos pelo servidor. |
| Evaluation & Research Lab | Executa quatro tipos de ensaio local sobre três cenários fixos e seis perfis; exibe critérios, resultados e detalhes; exporta e exclui resultados. |
| Segurança | Ensaio de isolamento do contexto editorial; não constitui pentest ou teste de resistência de um LLM real. |

Image Studio, Voice Studio e Agent Studio independentes, edição de datasets, RAG vetorial/híbrido, registry de pesos e execução/distribuição de treinamento ficam para fases futuras. O catálogo informa os recursos existentes, não simula treinamento, disponibilidade comercial ou avaliação clínica. Nano Banana permanece com controles separados da Fase 5.

## Autorização e privacidade

- Padrão desabilitado. Em eventual homologação autorizada, configurar STUDIO_ATIVO=1 e STUDIO_GOOGLE_SUB com o identificador subject (sub) exato e previamente verificado do Google OIDC do proprietário. Não usar e-mail, OAuth client ID, nome exibido ou conta de teste. Não registrar o valor em Git nem revelar em respostas. Não configurar agora em Render.
- O servidor compara o HMAC associado à identidade Google verificada da sessão com o HMAC do subject autorizado. Não confia em visibilidade do menu, papel de professor, e-mail ou campos do requirente. Aluno recebe 401; outro adulto recebe 403. A variável de habilitação pode revogar o acesso após reiniciar com configuração atualizada.
- O cliente não envia texto livre ao laboratório. Só aceita valores enumerados e valida schema dos resultados do serviço interno; portão de uma execução por processo. Não chama Groq, Google, ARASAAC ou treino. Os parâmetros não são uma interface de comando, filesystem ou upload.
- A migração 004 cria tabela de resultados sintéticos associados à conta, com limite transacional de 50 registros mais recentes por conta, índice de listagem, exclusão individual e cascade ao excluir conta. JSONB contém resultados exclusivamente dos cenários públicos/fictícios; não usar essa tabela para dados reais. Associação à conta e timestamp são metadados de uso. Exportação de dados da conta inclui os experimentos. Política de privacidade atualizada.
- Docker inclui o dataset e validador de leitura, não o script de treino nem bibliotecas de treinamento.

## Verificação nesta execução

94 testes Python aprovados, incluindo 72 combinações (4 tipos × 3 cenários × 6 perfis) e 216 critérios determinísticos aprovados: 54 RAG, 54 adaptação, 72 história, 36 isolamento. Estes são critérios instrumentais sintéticos, não avaliação clínica ou benchmark de precisão de LLM. Os perfis de apresentação são diferentes, mas o motor local de regras segue o mesmo método.
34 testes Node aprovados, com PostgreSQL local descartável (19 pré-release), Google/Python simulados no teste de integração e teste DOM simulado para Studio. Autorização, rejeição de prompts livres e resultado inválido, persistência, exportação, exclusão e limite de 50 foram exercitados. O build web foi aprovado e git diff --check sem erros.
Reprodução:
```bash
(cd ia && pytest -q)
(cd servidor && TEST_DATABASE_URL=postgresql://postgres:teste@127.0.0.1:5432/neuroadapt_test npm test)
(cd web && npm run build)
```
A suíte Node apaga o esquema public; só executar contra banco descartável.

## Antes de promover

Validar renderização e responsividade em Chromium real (o binário local continua indisponível), acessibilidade em leitor de tela, container e handshake TLS real, backup/restauração e migração 004 em homologação. Testar fluxo Google/OIDC com o proprietário real só em ambiente autorizado; login simulado não confirma conta de produção. Não executar treinamento, habilitar cobrança, outorgar acesso nem fazer merge sem revisão.
