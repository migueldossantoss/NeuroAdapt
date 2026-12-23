import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sugerirTema, corpoHistoriaRealista } from '../../web/js/historia-realista.js';
test('temas locais de cenas e payload sem texto pessoal',()=>{
  const temas=[sugerirTema({real:'Organize a mochila de Maria Fictícia'}),sugerirTema({narracao:'Chegue à escola'}),sugerirTema({real:'Leia o livro'}),sugerirTema({real:'Tema desconhecido'})];
  assert.deepEqual(temas,['mochila','escola','livro','rotina']);
  assert.deepEqual(corpoHistoriaRealista(temas),{conceitos:temas,revisao:true});
  assert.throws(()=>corpoHistoriaRealista(['nome fictício']));
  assert.throws(()=>corpoHistoriaRealista([]));
});
