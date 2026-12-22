# Fase 1 — Segurança e privacidade
Branch de revisão; não aprovada para produção.

| Controle | Alteração | Limite residual |
|---|---|---|
| SEC-01 | Redução de identificadores em conteúdos destinados à Groq, revisão explícita a cada envio, vocabulário fechado para ARASAAC | Heurísticas não garantem anonimização (nomes minúsculos, contexto, dados sensíveis). Não enviar dados reais de alunos. Nomes fictícios também podem ser removidos. |
| SEC-02 | Sinais da câmera em memória, não em localStorage; carregamento por conta e limpeza dos dados locais legados; quadro em memória | Sinais anônimos e quadros não persistem após recarga; sem migração automática de armazenamentos locais antigos. |
| SEC-03 | Abertura de história via POST com código no corpo; link mantém fragmento; erros não imprimem caminho ou mensagem bruta | Logs históricos do provedor não são apagados. Clientes legados podem ainda emitir URLs antigas; não registrar corpos no proxy/APM. |
| SEC-04 | Versão da declaração, data e proprietário; login em transação; perfis atualizam autorização ao editar | Autodeclaração NÃO comprova idade, identidade ou representação legal. Perfis antigos ficam com versão nula; devem ser revisados institucionalmente. |
| SEC-05 | Reservas atômicas por conta/hora, IA global/dia, abertura por IP e global; história reserva duas chamadas | Janelas fixas UTC; reservas conservadoras contam mesmo falhas. Limites gerais Express ainda em memória. |
| SEC-06 | Versionamento de cifras AES-GCM e leitura de legado; índice HMAC com chave original estável | Não é rotação automática nem recriptografia histórica. Preservar original e chaves antigas; migração separada após backup. |
| SEC-07 | Verificação RS256 com JWKS Google, emissor, audiência, tempo, nonce e e-mail; endpoints fixados em produção | JWKS cacheado até 1h; testar login real em ambiente de homologação e revisão independente antes de publicar. |

## Operação (somente após aprovação explícita)
- A migração 002 adiciona colunas e cotas, não remove dados do banco; sessões anteriores exigirão login novamente para assinar a nova declaração.
- Não definir estas variáveis até preparar backup: `CHAVE_DADOS_VERSAO=2` e `CHAVES_DADOS_JSON={"2":"<segredo aleatório exclusivo>"}`. O padrão continua 1; não alterar `CHAVE_DADOS` original. Nunca inserir segredo no Git.
- Teste local: banco descartável PostgreSQL em localhost, `TEST_DATABASE_URL` apontando para ele; o teste apaga o schema public. Nunca apontar ao banco de produção.
- Python: `pytest -q` na pasta ia. Node: `npm test` na pasta servidor. Web: `npm run build` na pasta web. Google/Groq são simulados nos testes.
- O deploy automático de produção permanece ligado apenas à branch fullstack. Não realizar merge/deploy sem revisão e autorização.
