import assert from 'node:assert/strict';
import test from 'node:test';
import {criarAprendizagem} from '../../web/js/aprendizagem.js';
test('memória começa desativada e só aceita feedback explícito após adaptação',()=>{
  const m=criarAprendizagem();
  assert.equal(m.nova(m.ticket()),false);assert.equal(m.avaliar('uma',true),false);assert.equal(m.resumo().total,0);
  m.ativar(true);assert.equal(m.avaliar('uma',true),false);
  assert.equal(m.nova(m.ticket()),true);assert.equal(m.avaliar('uma',true),true);
  assert.equal(m.resumo().sugestao,'');m.nova(m.ticket());m.avaliar('uma',true);
  assert.equal(m.resumo().sugestao,'uma');assert.equal(m.resumo().preferencia,'');
  m.escolher('uma');assert.equal(m.resumo().preferencia,'uma');
  m.avaliar('uma',false);assert.equal(m.resumo().total,2);assert.equal(m.resumo().sugestao,'');
});
test('limite de 20, enum fechado, exclusão e resposta tardia isolada',()=>{
  const m=criarAprendizagem();m.ativar(true);const antigo=m.ticket();
  for(let i=0;i<30;i++){m.nova(antigo);m.avaliar('ouvir',true);}
  assert.equal(m.resumo().total,20);assert.equal(m.resumo().ciclos,30);
  assert.equal(m.avaliar('texto pessoal',true),false);assert.equal(m.avaliar('ouvir','sim'),false);
  m.escolher('texto pessoal');assert.equal(m.resumo().preferencia,'');
  m.apagar();assert.equal(m.resumo().total,0);assert.equal(m.resumo().ativo,false);
  m.ativar(true);assert.equal(m.nova(antigo),false);assert.equal(m.resumo().ciclos,0);
  assert.equal(m.nova(m.ticket()),true);
});
test('empate não inventa recomendação',()=>{
  const m=criarAprendizagem();m.ativar(true);
  for(let i=0;i<2;i++){m.nova(m.ticket());m.avaliar('uma',true);m.avaliar('ouvir',true);}
  assert.equal(m.resumo().sugestao,'');
});
