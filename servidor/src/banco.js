import { readdir, readFile } from 'node:fs/promises';
import pg from 'pg';
import { config } from './config.js';

export const pool = new pg.Pool({ connectionString: config.banco, max: 8, connectionTimeoutMillis: 10_000, query_timeout: 15_000, ssl: config.bancoSsl ? { rejectUnauthorized: true } : undefined });
pool.on('error', x => console.error('banco:', x.message));
export const q = (sql, v) => pool.query(sql, v).then(r => r.rows);

// Tudo em uma transação só: funciona também com bancos que usam um intermediário de conexões (pooler).
export async function migrar() {
  const c = await pool.connect();
  try {
    await c.query('begin');
    await c.query('select pg_advisory_xact_lock(727001)');
    await c.query('create table if not exists migracoes (nome text primary key, feita_em timestamptz not null default now())');
    const feitas = new Set((await c.query('select nome from migracoes')).rows.map(r => r.nome));
    for (const nome of (await readdir(config.migracoes)).filter(n => n.endsWith('.sql')).sort()) {
      if (feitas.has(nome)) continue;
      await c.query(await readFile(`${config.migracoes}/${nome}`, 'utf8')); await c.query('insert into migracoes (nome) values ($1)', [nome]); console.log('banco: aplicada', nome);
    }
    await c.query('commit');
  } catch (x) { await c.query('rollback').catch(() => {}); throw x; } finally { c.release(); }
}

// Limpeza: histórias vencidas, sessões vencidas e contas paradas há um ano.
export async function limpar() {
  await q('delete from historias where expira_em < now()');
  await q('delete from sessoes where expira_em < now()');
  await q('delete from cotas where expira_em < now()');
  await q("delete from contas where ultimo_acesso < now() - interval '1 year'");
}
