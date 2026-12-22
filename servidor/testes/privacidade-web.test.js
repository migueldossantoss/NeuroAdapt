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

test('permissão tardia da câmera não mantém captura após sair da área', async () => {
  let conceder, parou = false;
  const ctx = {document:{getElementById:()=>null},window:{},atob,CustomEvent:class {},dispatchEvent(){},localStorage:{removeItem(){}},
    navigator:{mediaDevices:{getUserMedia:()=>new Promise(r=>{conceder=r;})}}};
  runInNewContext(readFileSync(new URL('../../web/js/visao.js',import.meta.url),'utf8'),ctx);
  const p = ctx.window.Visao.ligar();
  ctx.window.Visao.desligar();
  conceder({getTracks:()=>[{stop(){parou=true;}}]});
  assert.equal(await p,''); assert.equal(parou,true);
});
