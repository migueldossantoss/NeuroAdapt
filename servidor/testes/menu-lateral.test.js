import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import test from 'node:test';
const web = p => readFileSync(new URL('../../web/' + p, import.meta.url), 'utf8');
const src = web('js/app.js').replace(/^import .+;$/gm, '');

async function iniciar(conta, studio) {
  const eventos=new Map(), elementos=new Map(), chamados=[];
  let aberto=false;
  for (const id of ['menu','abrirMenu','areas','perfis','acoes','contaMenu','aTema','aAc','aConta','tela','janela','cinema']) {
    elementos.set(id,{innerHTML:'',querySelector:()=>null,classList:{contains:k=>id==='menu'&&k==='show'&&aberto},focus(){chamados.push('foco:'+id)},setAttribute(k,v){this[k]=v},addEventListener(k,fn,op){const l=eventos.get(k)||[];l.push({fn,once:op?.once});eventos.set(k,l)}});
  }
  const emitir=k=>{const listeners=eventos.get(k)||[];eventos.set(k,listeners.filter(x=>!x.once));listeners.forEach(x=>x.fn())};
  const $=id=>elementos.get(id);
  const ctx={$,
    S:{perfil:'tea'},PERFIS:{tea:[],tdah:[],dislexia:[],libras:[],visual:[],di:[]},ap:{tema:'dark'},e:s=>String(s).replace(/</g,'&lt;'),ic:()=>'',api:async(_m,p)=>p==='/eu'?{conta,studio}:[],
    aviso:msg=>assert.fail(msg),aparencia(){},calar(){},desligar(){},localStorage:{removeItem(){}},
    perfis(){chamados.push('perfis')},selecionarPerfil(k){chamados.push('perfil:'+k)},telaAprendizagem(){},telaDashboard(){chamados.push('inicio')},telaAdaptar(){chamados.push('adaptar')},telaHistorias(){chamados.push('historias')},telaAlunos(){},telaConversar(){},telaQuadro(){chamados.push('quadro')},telaLibras(){},telaApresentacao(){},telaStudio(){},telaAcess(){chamados.push('acessibilidade')},telaConta(){chamados.push('conta')},
    document:{querySelector:()=>({})},location:{hash:''},history:{replaceState(_s,_t,h){ctx.location.hash=h}},addEventListener(){},requestAnimationFrame:fn=>fn(),
    bootstrap:{Offcanvas:{getInstance:()=>({hide(){chamados.push('fechar');aberto=false;emitir('hidden.bs.offcanvas')}})}}
  };
  await runInNewContext('(async()=>{'+src+'})()',ctx);
  return {$,chamados,abrir(){aberto=true;emitir('shown.bs.offcanvas')}};
}

test('menu lateral responsivo possui controle do drawer e crédito da Vector AI',()=>{
  const html=web('app.html'),css=web('css/site.css');
  assert.match(html,/<aside class="offcanvas-lg offcanvas-start nav-lateral" id="menu"/);
  assert.match(html,/aria-controls="menu" aria-expanded="false"/);
  assert.match(html,/<aside[\s\S]+id="areas"[\s\S]+id="acoes"[\s\S]+Desenvolvido por <strong>Vector AI<\/strong>[\s\S]+<\/aside>\s*<main/);
  assert.match(css,/@media\(min-width:992px\)[\s\S]+position:sticky/);
});

test('aluno anônimo vê somente áreas públicas, adulto vê áreas privadas e Studio depende da autorização',async()=>{
  const aluno=await iniciar(null,false);
  assert.match(aluno.$('areas').innerHTML,/data-a="inicio"[^>]*aria-current="page"/);
  assert.match(aluno.$('areas').innerHTML,/data-a="quadro"/);
  assert.doesNotMatch(aluno.$('areas').innerHTML,/data-a="(?:historias|alunos|conversar|studio)"/);
  assert.match(aluno.$('contaMenu').innerHTML,/Entrar/);
  const adulto=await iniciar({nome:'Pessoa fictícia'},false);
  for (const area of ['historias','alunos','conversar']) assert.ok(adulto.$('areas').innerHTML.includes('data-a="'+area+'"'));
  assert.doesNotMatch(adulto.$('areas').innerHTML,/data-a="studio"/);
  assert.match(adulto.$('contaMenu').innerHTML,/Minha conta/);
  const admin=await iniciar({nome:'Pessoa fictícia'},true);
  assert.match(admin.$('areas').innerHTML,/data-a="studio"/);
});

test('drawer fecha antes de abrir acessibilidade e atualiza estado e foco',async()=>{
  const m=await iniciar(null,false);
  m.abrir(); assert.equal(m.$('abrirMenu')['aria-expanded'],'true');
  m.$('aAc').onclick();
  assert.equal(m.$('abrirMenu')['aria-expanded'],'false');
  assert.deepEqual(m.chamados.slice(-3),['fechar','foco:abrirMenu','acessibilidade']);
  m.abrir();
  m.$('areas').onclick({target:{closest:()=>({dataset:{a:'quadro'}})}});
  assert.match(m.$('areas').innerHTML,/data-a="quadro"[^>]*aria-current="page"/);
  assert.ok(m.chamados.includes('quadro'));
});


test('perfis estão no menu lateral; seleção de outra área abre Adaptar',async()=>{
  const html=web('app.html'),adaptar=web('js/adaptar.js');
  assert.match(html,/<aside[\s\S]+id="perfis"[\s\S]+<\/aside>/);
  assert.doesNotMatch(adaptar,/id="perfis"/);
  assert.match(adaptar,/aria-pressed="\$\{k === S.perfil\}"/);
  const m=await iniciar(null,false);
  m.$('areas').onclick({target:{closest:()=>({dataset:{a:'quadro'}})}});
  await m.$('perfis').onclick({target:{closest:()=>({dataset:{p:'tdah'}})}});
  assert.deepEqual(m.chamados.slice(-3),['adaptar','foco:tela','perfil:tdah']);
  m.abrir();
  await m.$('perfis').onclick({target:{closest:()=>({dataset:{p:'di'}})}});
  assert.deepEqual(m.chamados.slice(-4),['fechar','foco:abrirMenu','perfil:di','foco:tela']);
});


test('privacidade precede o perfil fixo com nome, foto Google e iniciais de reserva',async()=>{
  const html=web('app.html');
  assert.match(html,/id="acoes"[\s\S]+id="contaMenu"[\s\S]+credito-lateral/);
  const adulto=await iniciar({nome:'Pessoa Fictícia',foto:'https://lh3.googleusercontent.com/a/foto-ficticia=s96-c'},false);
  assert.match(adulto.$('contaMenu').innerHTML,/Privacidade[\s\S]+id="aConta"/);
  assert.doesNotMatch(adulto.$('acoes').innerHTML,/Privacidade/);
  assert.doesNotMatch(adulto.$('acoes').innerHTML,/id="aConta"/);
  assert.match(adulto.$('contaMenu').innerHTML,/avatar-conta[\s\S]+PF[\s\S]+<img src="https:\/\/lh3\.googleusercontent\.com\/a\/foto-ficticia=s96-c"[\s\S]+referrerpolicy="no-referrer"[\s\S]+Pessoa Fictícia/);
  const semFoto=await iniciar({nome:'Pessoa Fictícia',foto:'https://mau.invalid/foto.jpg'},false);
  assert.match(semFoto.$('contaMenu').innerHTML,/PF/);
  assert.doesNotMatch(semFoto.$('contaMenu').innerHTML,/<img/);
});
