import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { readFileSync } from 'node:fs';
import { portao } from '../src/capacidade.js';
import { metricas } from '../src/metricas.js';

test('limite de concorrência rejeita excesso imediatamente e libera vaga após falha', async () => {
  const p = portao(2);
  let soltar;
  const bloqueio = new Promise(r => { soltar = r; });
  const a = p.executar(() => bloqueio), b = p.executar(() => bloqueio);
  await assert.rejects(p.executar(() => assert.fail('não deve executar')), { status: 503 });
  assert.equal(p.estado().ativos, 2);
  soltar(); await Promise.all([a,b]);
  await assert.rejects(p.executar(async () => { throw Error('falha simulada'); }));
  assert.equal(await p.executar(() => 7), 7);
  assert.deepEqual(p.estado(), { ativos: 0, recusados: 1, pico: 2, maximo: 2 });
});

test('métricas agregadas não guardam identificadores e contam fechamento uma vez', () => {
  const m = metricas();
  const r = new EventEmitter(); r.statusCode = 503; r.writableFinished = true;
  m.middleware({ path: '/api/perfis/segredo-ficticio', headers: { authorization: 'token-ficticio' } }, r, () => {});
  r.emit('finish'); r.emit('close');
  const a = new EventEmitter(); a.writableFinished = false;
  m.middleware({ path: '/auth/google/callback' }, a, () => {});
  a.emit('close');
  const j = m.colher();
  assert.equal(j.grupos.api.total, 1); assert.equal(j.grupos.api.erros, 1);
  assert.equal(j.grupos.api.recusas, 1); assert.equal(j.grupos.auth.abortados, 1);
  assert.equal(j.ativos, 0);
  assert.doesNotMatch(JSON.stringify(j), /segredo-ficticio|token-ficticio|callback/);
  assert.equal(m.colher().grupos.api.total, 0);
});

test('visão computacional carregada sob demanda; limpeza de legado permanece imediata', () => {
  const html = readFileSync(new URL('../../web/app.html', import.meta.url), 'utf8');
  const js = readFileSync(new URL('../../web/js/app.js', import.meta.url), 'utf8');
  assert.doesNotMatch(html, /src="\/js\/visao\.js"/);
  assert.match(js, /import\('\.\/visao\.js'\)/);
  assert.match(js, /localStorage\.removeItem\('neuroadapt_sinais'\)/);
});
