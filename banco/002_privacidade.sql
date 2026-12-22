-- Novas declarações são versionadas; não inventar consentimento para dados legados.
alter table contas add column adulto_versao text;
alter table perfis add column autorizacao_versao text;
create table cotas (
    chave bytea not null,
    janela timestamptz not null,
    quantidade integer not null check (quantidade > 0),
    expira_em timestamptz not null,
    primary key (chave, janela)
);
create index cotas_expira on cotas(expira_em);
