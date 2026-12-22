import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
const web = n => readFileSync(new URL('../../web/' + n, import.meta.url),'utf8');
const atributos = new Map(), css = new Map(), dados = new Map(), elementos = new Map();
const body = {children:[]};
const doc = {
  body, activeElement:body, documentElement:{dataset:{},style:{setProperty:(k,v)=>css.set(k,v)},toggleAttribute:(k,v)=>atributos.set(k,v)},
  getElementById:id=>elementos.get(id), addEventListener(){}, querySelectorAll:()=>[],
};
Object.assign(globalThis, {
  document:doc, localStorage:{getItem:k=>dados.get(k),setItem:(k,v)=>dados.set(k,v),removeItem:k=>dados.delete(k)},
  requestAnimationFrame:f=>f(), window:{}
});
dados.set('na_aparencia', JSON.stringify({ fs:'2rem', ls: 'malicioso', tema:'light', calmo:true, ws:'.16em', extra:'não persistir' }));
const base = await import('data:text/javascript;base64,'+Buffer.from(web('js/base.js').replace("import icones from './icones.js';","const icones={};")).toString('base64'));

test('preferências validadas, escala de 200%, espaçamento e modo tranquilo',()=>{
  assert.equal(css.get('--fs'),'2rem'); assert.equal(css.get('--ls'),'0em');
  assert.equal(css.get('--ws'),'.16em'); assert.equal(atributos.get('data-calmo'),true);
  assert.equal(doc.documentElement.dataset.bsTheme,'light');
  assert.equal(JSON.parse(dados.get('na_aparencia')).extra,undefined);
  base.ap.contraste=true; base.aparencia();
  assert.equal(doc.documentElement.dataset.bsTheme,'dark');
  assert.equal(atributos.get('data-contraste'),true);
});
test('foco e seleção do campo preservados ao redesenhar',()=>{
  const antes={id:'foco',dataset:{},selectionStart:2,selectionEnd:4};
  doc.activeElement=antes;
  const container={contains:x=>x===antes};
  const restaurar=base.lembrarFoco(container);
  let selecao;
  const novo={focus(){doc.activeElement=novo;},setSelectionRange:(...a)=>{selecao=a}};
  elementos.set('foco',novo); doc.activeElement=body; restaurar();
  assert.equal(doc.activeElement,novo); assert.deepEqual(selecao,[2,4]);
  const outro={isConnected:true}; doc.activeElement=outro; restaurar();
  assert.equal(doc.activeElement,outro);
});
test('cinema manual, fundo inerte, Tab em ciclo, setas e Escape com foco devolvido',()=>{
  const origem={focus(){doc.activeElement=origem;}}, fundo={inert:false}, preInerte={inert:true};
  doc.activeElement=origem;
  let html='', botoes=[], fechou=0;
  const caixa={parentElement:body,
    set innerHTML(v){html=v;botoes=[...v.matchAll(/<button[^>]*data-c="([^"]+)"[^>]*>/g)].map(m=>({a:m[1],disabled:m[0].includes('disabled'),focus(){doc.activeElement=this;}}));},
    get innerHTML(){return html;},querySelector(sel){const a=sel.match(/data-c=(\w+)/)?.[1];return botoes.find(b=>b.a===a && (!sel.includes(':not') || !b.disabled));},
    querySelectorAll(){return botoes.filter(b=>!b.disabled);}
  };body.children=[fundo,caixa,preInerte];
  base.cinema(caixa,{titulo:'Fictícia',cenas:[{narracao:'Primeiro',real:'',figs:[]},{narracao:'Segundo',real:'',figs:[]}]},()=>fechou++);
  assert.match(html,/Cena 1 de 2/); assert.match(html,/Ouvir e avançar automaticamente/);
  assert.equal(fundo.inert,true); assert.equal(doc.activeElement.a,'toca');
  const tecla=(key,shiftKey=false)=>caixa.onkeydown({key,shiftKey,preventDefault(){},stopPropagation(){}});
  caixa.querySelector('[data-c=fecha]').focus();tecla('Tab');assert.equal(doc.activeElement.a,'toca');
  tecla('Tab',true); assert.equal(doc.activeElement.a,'fecha');
  tecla('ArrowRight');assert.match(html,/Cena 2 de 2/);
  tecla('ArrowLeft');assert.match(html,/Cena 1 de 2/);
  tecla('Escape');assert.equal(html,'');assert.equal(fundo.inert,false);assert.equal(preInerte.inert,true);assert.equal(doc.activeElement,origem);assert.equal(fechou,1);
});
test('estado anunciado em região persistente; erro de código associado ao campo',()=>{
  const status={textContent:''}; elementos.set('estadoA11y',status);
  base.anunciar('Resultado pronto');assert.equal(status.textContent,'Resultado pronto');
  const html=web('app.html');assert.match(html,/href="#tela"/);assert.match(html,/id="tela" tabindex="-1"/);
  assert.match(html,/id="estadoA11y"[^>]*role="status"/);
  assert.match(web('index.html'),/id="codigo" aria-describedby="erroCodigo"/);
  assert.match(web('js/entrada.js'),/setAttribute\('aria-invalid', 'true'\)/);
});
test('seletores de vistas são botões de escolha com estado, sem tablist incompleto',()=>{
  for(const p of ['js/adaptar.js','js/areas.js']) {
    const s=web(p);assert.doesNotMatch(s,/role="tablist"|role="tab"/);assert.match(s,/aria-pressed=/);
  }
});
test('contraste matemático das cores principais e bordas de controles',()=>{
  const lum = hex => {
    const rgb = hex.match(/../g).map(x=>parseInt(x,16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);
    return .2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2];
  };
  const ratio=(a,b)=>{const l=[lum(a),lum(b)].sort((x,y)=>y-x);return (l[0]+.05)/(l[1]+.05)};
  for(const [a,b,min] of [['f3efe6','23211d',4.5],['23211d','fffdf8',4.5],['b8b1a2','23211d',4.5],['5d574b','fffdf8',4.5],['a39b89','23211d',3],['777163','fffdf8',3],['10150f','5f9e7e',4.5]]) {
    assert.ok(ratio(a,b)>=min,`${a} vs ${b}: ${ratio(a,b)}`);
  }
  assert.match(web('css/site.css'),/\.form-control,\.form-select,\.btn-linha[^\n]*border-color:var\(--controle\)/);
});
