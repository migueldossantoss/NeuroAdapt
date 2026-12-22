-- Dados pessoais ficam em colunas "cifrado" (AES-256-GCM). A chave não fica no banco.
create table contas (
  id uuid primary key default gen_random_uuid(),
  google_hash bytea not null unique,
  papel text not null check (papel in ('responsavel', 'apoio')),
  cifrado bytea not null,
  adulto_em timestamptz not null,
  criada_em timestamptz not null default now(),
  ultimo_acesso timestamptz not null default now()
);
create table sessoes (
  hash bytea primary key,
  conta_id uuid not null references contas on delete cascade,
  expira_em timestamptz not null
);
create index on sessoes (conta_id);
create table perfis (
  id uuid primary key,
  conta_id uuid not null references contas on delete cascade,
  cifrado bytea not null,
  autorizado_em timestamptz not null,
  criado_em timestamptz not null default now()
);
create index on perfis (conta_id);
create table historias (
  id uuid primary key,
  conta_id uuid not null references contas on delete cascade,
  codigo_hash bytea not null unique,
  cifrado bytea not null,
  criada_em timestamptz not null default now(),
  expira_em timestamptz not null
);
create index on historias (conta_id);
create index on historias (expira_em);
create table sinais (
  conta_id uuid primary key references contas on delete cascade,
  cifrado bytea not null,
  atualizado_em timestamptz not null default now()
);
