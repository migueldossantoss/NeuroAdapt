import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
test('sinais legados são removidos e não são gravados no navegador',()=>{
  const dados=new Map([['neuroadapt_sinais','{"legado":[1]}']]);
  const ctx={document:{},window:{},atob,CustomEvent:class {},dispatchEvent(){},localStorage:{
    removeItem:k=>dados.delete(k),getItem:k=>dados.get(k),setItem:(k,v)=>dados.set(k,v)
  }};
  runInNewContext(readFileSync(new URL('../../web/js/visao.js',import.meta.url),'utf8'),ctx);
  assert.equal(dados.has('neuroadapt_sinais'),false);
  assert.deepEqual(Object.keys(ctx.window.Visao.dados()),[]);
  ctx.window.Visao.trocar({ficticio:[]});
  assert.deepEqual(Object.keys(ctx.window.Visao.dados()),['ficticio']);
  assert.equal(dados.size,0);
  ctx.window.Visao.trocar({});
  assert.deepEqual(Object.keys(ctx.window.Visao.dados()),[]);
});
