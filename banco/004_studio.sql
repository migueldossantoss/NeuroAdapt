-- Experimentos sintéticos de IA; jamais guardar textos, perfis ou sinais de alunos.
create table studio_experimentos (
  id uuid primary key,
  conta_id uuid not null references contas on delete cascade,
  tipo text not null check(tipo in ('rag','adaptacao','historia','seguranca')),
  cenario text not null check(cenario in ('biblioteca','rotina','ciencia')),
  perfil text not null check(perfil in ('tea','tdah','dislexia','libras','visual','di')),
  resultado jsonb not null,
  criado_em timestamptz not null default now()
);
create index studio_experimentos_conta_data on studio_experimentos(conta_id, criado_em desc, id);
