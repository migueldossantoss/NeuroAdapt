// Banco efêmero em memória. Não lê DATABASE_URL nem aceita consultas externas.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { PGlite } from '@electric-sql/pglite';
import { vector } from '@electric-sql/pglite-pgvector';

const lote = JSON.parse(execFileSync('python3', ['-c', `
import json, rag
from avaliar_rag import CASOS
docs = [(i,p,t.split(),rag.VETORES[i]) for i,p,t,_,_ in rag.BASE]
casos = []
for texto,p,t,_ in CASOS:
    _,lex,v,_ = rag.planejar(texto,p,t)
    casos.append([p,t,lex,v,rag.classificar(texto,p,t)['fontes']])
print(json.dumps([docs,casos]))
`], {cwd:new URL('../../ia/',import.meta.url),encoding:'utf8'}));

const db = new PGlite({extensions:{vector}});
try {
  await db.exec(`CREATE EXTENSION vector;
    CREATE TEMP TABLE editorial(id text PRIMARY KEY, perfil text, tarefas jsonb, embedding vector);`);
  const [docs,casos]=lote;
  for(const [id,p,t,v] of docs)
    await db.query('INSERT INTO editorial VALUES ($1,$2,$3::jsonb,$4::vector)',[id,p,JSON.stringify(t),JSON.stringify(v)]);
  for(const [p,t,lex,v,ref] of casos) {
    const {rows}=await db.query(`WITH candidatos AS (
      SELECT id, CASE WHEN $3::vector IS NULL THEN 0 ELSE 1 - (embedding <=> $3::vector) END AS sim,
        CASE WHEN perfil=$1 THEN 4 WHEN id IN ('HIS-01','CON-01') THEN 2 ELSE 0 END AS prioridade,
        LEAST(3, ($4::jsonb ->> id)::integer) AS termos
      FROM editorial WHERE perfil IN ('geral',$1) AND tarefas ? $2
    ) SELECT id, sim, round((prioridade + 0.4*termos/3 + 0.6*sim)::numeric, 6) AS nota
      FROM candidatos ORDER BY nota DESC, id LIMIT 3`,
      [p,t,v.some(Boolean)?JSON.stringify(v):null,JSON.stringify(lex)]);
    assert.deepEqual(rows.map(x=>x.id),ref.map(x=>x.id));
    rows.forEach((x,i)=>assert.ok(Math.abs(x.sim-ref[i].cosseno)<1e-6));
  }
  console.log('pgvector em memória · %d documentos · %d rankings e cossenos conferidos',docs.length,casos.length);
} finally {
  await db.close();
}
