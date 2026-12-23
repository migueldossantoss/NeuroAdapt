import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {situarConversa} from '../../web/js/conversa.js';

test('conversa mantém histórico só para a mesma referência e perfil',()=>{
  const s={texto:'Texto fictício A',perfil:'tea'};
  const a=situarConversa(s);
  a.falas.push({quem:'user',texto:'Pergunta A'}); a.pendente=true;
  assert.equal(situarConversa(s),a);
  s.texto='Texto fictício B';
  const b=situarConversa(s);
  assert.notEqual(a,b); assert.deepEqual(b.falas,[]); assert.equal(b.pendente,false);
  a.falas.push({quem:'assistant',texto:'Resposta tardia'});
  assert.deepEqual(b.falas,[]);
  s.perfil='di'; assert.notEqual(situarConversa(s),b);
});
test('dashboard usa indicadores de sessão e mantém áreas privadas condicionais',async()=>{
  const src=readFileSync(new URL('../../web/js/dashboard.js',import.meta.url),'utf8')
    .replace(/^import .+;$/gm,'');
  const modulo=`const e=s=>String(s).replace(/</g,'&lt;'),ic=()=>'',PERFIS={tea:['TEA','', '', 'Regra']}, S={conta:null,studio:false,perfil:'tea',texto:'',quadro:[],alunos:[]};\n${src}\nexport {S};`;
  const {telaDashboard,S}=await import('data:text/javascript;base64,'+Buffer.from(modulo).toString('base64'));
  const t={innerHTML:'',querySelectorAll:()=>[]};
  telaDashboard(t); assert.match(t.innerHTML,/Atividade nesta sessão/);
  assert.doesNotMatch(t.innerHTML,/data-destino="(?:alunos|historias|conversar|studio)"/);
  S.conta={nome:'<Fictício>'}; S.studio=true; S.alunos=[{}];S.quadro=[{c:2},{c:0}];
  telaDashboard(t); assert.match(t.innerHTML,/&lt;Fictício>/);
  assert.match(t.innerHTML,/1 de 2/);assert.match(t.innerHTML,/data-destino="studio"/);
});
