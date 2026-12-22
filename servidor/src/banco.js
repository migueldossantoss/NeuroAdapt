import { readdir, readFile } from 'node:fs/promises';
import pg from 'pg';
import { config } from './config.js';
import { opcoesBanco } from './conexao.js';

export const pool = new pg.Pool(opcoesBanco(config.banco, config.producao, config.bancoSsl));
pool.on('error', () => console.error('banco: falha de conexão ociosa'));
export const q = (sql, v) => pool.query(sql, v).then(r => r.rows);

// Tudo em uma transação só: funciona também com bancos que usam um intermediário de conexões (pooler).
export async function migrar() {
  const nomes = (await readdir(config.migracoes)).filter(n => n.endsWith('.sql')).sort();
  // Em reinícios estáveis não disputar o lock nem repetir DDL.
  const existentes = await q('select nome from migracoes').catch(x => {
    if (x.code === '42P01') return []; throw x;
  });
  const ja = new Set(existentes.map(r => r.nome));
  if (nomes.every(n => ja.has(n))) return;
  const c = await pool.connect();
  try {
    await c.query('begin');
    await c.query('select pg_advisory_xact_lock(727001)');
    await c.query('create table if not exists migracoes (nome text primary key, feita_em timestamptz not null default now())');
    const feitas = new Set((await c.query('select nome from migracoes')).rows.map(r => r.nome));
    for (const nome of nomes) {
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
