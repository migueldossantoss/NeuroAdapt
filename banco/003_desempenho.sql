-- Índices alinhados às retenções e ordenações já usadas pela API.
create index sessoes_expira_idx on sessoes(expira_em);
create index contas_ultimo_acesso_idx on contas(ultimo_acesso);
create index historias_conta_criada_idx on historias(conta_id, criada_em desc);
create index perfis_conta_criado_idx on perfis(conta_id, criado_em);
