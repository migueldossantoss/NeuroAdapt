# Fase 2 — Infrastructure & Resilience Hardening

Base: Fase 1 (e7616d6c8630e04c9e2369b878143190de269ee5).
Escopo: código e ensaios locais, sem alterar Render, Neon, chaves ou Groq.
Não abrir PR nem promover a branch sem aprovação.

| ID | Controle |
|---|---|
| INF-01 | TLS obrigatório com verificação de certificado no PostgreSQL em produção; URL com parâmetros não permitidos falha antes de conectar. |
| INF-02 | /vivo para processo HTTP; /saude para PostgreSQL + FastAPI, resposta mínima e no-store, sondagens concorrentes unificadas e cache de 3 s. Nenhuma chamada à Groq. |
| INF-03 | Supervisor Python com reinício de 2–30 s, reset após 60 s estáveis e parada única; shutdown HTTP de até 8 s, limpeza periódica sem sobreposição, logs genéricos. |
| INF-04 | Limites de tempo de conexão/consulta e chamadas Groq (20 s de timeout de socket, não prazo absoluto); fallback local explícito em adaptação/história. Conversa continua retornando 503 se indisponível. |
| INF-05 | Backup lógico criptografado por fluxo, sem arquivo de dump em claro, modo 0600 e publicação atômica sem sobrescrever. Procedimentos de recuperação e rollback. |

## Compatibilidade antes de qualquer promoção

- Em produção, o pg usa TLS com validação de certificado. Aceita URL sem sslmode, com sslmode=require (elevado a verificação completa) ou verify-full. Não aceita downgrade ou parâmetros arbitrários.
- O driver pg negocia channel binding quando disponível, mas não garante a semântica libpq de channel_binding=require; por isso esse parâmetro é recusado em vez de silenciosamente degradado. Se a URL atual o contém, a promoção fica bloqueada até validar a política e o driver com o DBA. Não modificar a URL de produção nesta fase.
- Testar handshake TLS real em um banco descartável com CA confiável e confirmar rejeição de certificado inválido. Testes atuais verificam a configuração efetiva do cliente, não o handshake.
- O caminho /saude existente no Render agora verificará também a IA local. Não testa disponibilidade do provedor externo; a IA generativa pode ficar indisponível sem tirar as funções locais do ar.
- A adaptação e a história em fallback usam a entrada reduzida pela revisão de privacidade; o resultado indica fallback e mantém os avisos de conferência. As reservas de cota não são devolvidas automaticamente (evita abusos). O fallback é local ao Python: se o próprio Python cair, o Node responde 503 até a recuperação.
- O plano/branch e demais configurações do Render não foram alterados.

## Backup e recuperação (somente após autorização independente)

Não agendar automaticamente. Não executar contra o banco real nesta fase.
Definir um serviço libpq em arquivo protegido, com sslmode=verify-full e CA adequada ao banco; armazenar credenciais fora do repositório. Instalar versões compatíveis de pg_dump/pg_restore e age. Manter identidade privada age e as versões das chaves CHAVE_DADOS/CHAVES_DADOS_JSON em custódia independente do dump.

Exemplo de backup **apenas de banco fictício autorizado**:
```bash
PGSERVICE=neuroadapt_local BACKUP_AUTORIZADO=SIM bash ops/backup.sh destinatarios.age neuroadapt-local.dump.age
sha256sum neuroadapt-local.dump.age
```
O arquivo de destinatários só contém chaves públicas age. Guardar checksum em local confiável. O script falha sem autorização explícita, se algum comando falhar ou se o destino já existir. Não automatiza cópia externa, retenção nem cobrança.

Ensaio de restauração: criar instância PostgreSQL isolada **local**, base nova e vazia, sem rota para produção, com senha de teste e mesma versão do servidor a validar. Usar cliente compatível. Com o banco local em 127.0.0.1:55432 e base neuroadapt_restore_test:
```bash
set -o pipefail
age -d -i identidade-local.age neuroadapt-local.dump.age |
  pg_restore --exit-on-error --single-transaction --no-owner --no-privileges \
    --dbname='postgresql://postgres@127.0.0.1:55432/neuroadapt_restore_test'
```
Confirmar migrações, contagens, integridade referencial e abertura de amostras fictícias cifradas com as chaves de teste. Validar login e exclusão de conta no ambiente isolado. Medir RTO/RPO no ensaio; nenhum valor é garantido sem medição. Não restaurar sobre base existente, não usar --clean, não copiar usuários reais para notebooks. Se houver falha, descartar a base local e recomeçar. Fazer revisão de retenção, acesso e recuperação antes de armazenar dados reais.

## Runbook de incidente e rollback

- /vivo falha: investigar processo HTTP/contêiner; /saude falha com /vivo ativo: verificar conectividade e certificado do PostgreSQL e processo Python, sem imprimir variáveis de ambiente.
- IA externa falha: manter modo local; não aumentar cotas, não trocar de plano, não repetir chamadas automaticamente. Rever provedor só com autorização.
- Suspeita de vazamento: preservar logs minimizados, revogar credenciais comprometidas em janela aprovada e avaliar ações de privacidade; não apagar evidências.
- Se houver promoção futura e regressão: interromper promoção, retornar à revisão anterior da aplicação em janela autorizada, não reverter banco automaticamente. Fase 2 não contém migração SQL, mas depende das migrações da Fase 1.
- Restauração de produção é operação independente, requer aprovação, backup verificado e validação pós-restauração.

## Testes locais

```bash
(cd ia && pytest -q)
(cd servidor && TEST_DATABASE_URL=postgresql://postgres:teste@127.0.0.1:5432/neuroadapt_test npm test)
(cd web && npm run build)
bash ops/test-backup.sh
git diff --check
```
A suíte Node apaga o esquema public da base especificada: usar exclusivamente uma instância descartável, nunca um túnel para produção.
Nesta execução: 11 Python, 17 Node, build web, 5 cenários de backup com CLIs fictícias; sem falhas. Sem Docker, pg_dump, pg_restore e age instalados, portanto imagem Docker e backup/restauração/criptografia reais não foram validados. PostgreSQL local incorporado versão 19 (pré-release), não a versão de produção. Sem teste de carga ou monitoramento contínuo.
