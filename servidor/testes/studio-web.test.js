import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

test('Studio renderiza inventário e navega para dataset/plano sem disparar treino',async()=>{
  const src=readFileSync(new URL('../../web/js/studio.js',import.meta.url),'utf8');
  const elementos=new Map(), chamadas=[];
  const area={innerHTML:''};
  const nav={innerHTML:'',querySelector:()=>({focus(){}})};
  const raiz={isConnected:true,querySelector:()=>nav};
  for(const k of ['studio-dataset','studio-filtro','studio-plano'])elementos.set(k,{});
  elementos.set('studio',raiz);elementos.set('studio-main',area);
  const resumo={modelos:[{id:'<modelo fictício>',tipo:'texto',estado:'local',descricao:'Teste'}],
    dataset:{versao:'sintetico-1',sha256:'abc',splits:{train:1,validation:1,test:1},exemplos:{train:[{grupo:'x',perfil:'tea',entrada:'A',saida:'A'}],validation:[],test:[]}},
    rag:{versao:'editorial-1',metodo:'lexical',documentos:[{id:'TEA-01',perfil:'tea',regra:'Diretriz fictícia'}]},cenarios:[]};
  globalThis.__studioTeste={
    $:k=>elementos.get(k),api:async(m,u)=>{chamadas.push([m,u]);return u.endsWith('/resumo')?resumo:[];},
    e:s=>String(s??'').replace(/</g,'&lt;').replace(/>/g,'&gt;'),ic:()=>'',anunciar(){},lembrarFoco:()=>()=>{},
    aviso:()=>assert.fail('erro de render'),ocupado:async(_b,_t,f)=>f(),PERFIS:{tea:['TEA']}
  };
  try {
    const codigo=src.replace("import { $, api, e, ic, anunciar, lembrarFoco } from './base.js';","const { $, api, e, ic, anunciar, lembrarFoco } = globalThis.__studioTeste;")
      .replace("import { aviso, ocupado, PERFIS } from './estado.js';","const { aviso, ocupado, PERFIS } = globalThis.__studioTeste;");
    const {telaStudio}=await import('data:text/javascript;base64,'+Buffer.from(codigo).toString('base64'));
    await telaStudio({innerHTML:''});
    assert.match(area.innerHTML,/Visão geral/);
    assert.match(area.innerHTML,/&lt;modelo fictício&gt;/);
    assert.doesNotMatch(area.innerHTML,/<modelo fictício>/);
    await raiz.onclick({target:{closest:()=>({dataset:{modulo:'dataset'}})}});
    assert.match(area.innerHTML,/Exportar JSONL/);
    assert.match(area.innerHTML,/Resposta de referência/);
    await raiz.onclick({target:{closest:()=>({dataset:{modulo:'treino'}})}});
    assert.match(area.innerHTML,/Não há treinamento/);
    assert.match(area.innerHTML,/Exportar plano/);
    const medida={precisao:0.9,recall:0.9,mrr:1};
    Object.assign(resumo.rag,{avaliacao:{amostras:15,lexical:medida,hibrida:medida},grafo:{'<livro>':'leitura'}});
    await raiz.onclick({target:{closest:()=>({dataset:{modulo:'rag'}})}});
    assert.match(area.innerHTML,/Precisão@2/);
    assert.match(area.innerHTML,/&lt;livro&gt; → leitura/);
    assert.deepEqual(chamadas,[['GET','/studio/resumo'],['GET','/studio/experimentos']]);
  }finally{delete globalThis.__studioTeste;}
});
