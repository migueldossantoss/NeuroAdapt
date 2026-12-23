import { $, api, e, ic, anunciar, lembrarFoco } from './base.js';
import { aviso, ocupado, PERFIS } from './estado.js';

const SECOES = [
  ['painel','Visão geral','layout-dashboard'],['modelos','Model Studio','brain-circuit'],['dataset','Dataset Studio','database'],
  ['rag','RAG Studio','network'],['agentes','Agent Studio','brain-circuit'],['treino','Training Studio','sliders-horizontal'],['lab','Evaluation & Research Lab','flask-conical']
];
const TIPO = {rag:'Recuperação RAG',adaptacao:'Adaptação de texto',historia:'História por regras',seguranca:'Multiagentes e isolamento'};
const op = (v,n) => `<option value="${e(v)}">${e(n)}</option>`;
const descarga = (nome, conteudo, mime='application/json') => {
  const url=URL.createObjectURL(new Blob([conteudo],{type:mime}));
  const a=document.createElement('a'); a.href=url; a.download=nome; a.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
};
const data = x => {const d=new Date(x);return Number.isNaN(d.getTime())?'—':d.toLocaleString('pt-BR');};
const estado = m => `<span class="studio-status">${e(m)}</span>`;
const item = (titulo,valor) => `<div class="studio-kpi"><span class="suave">${e(titulo)}</span><strong>${e(valor)}</strong></div>`;

function painelBusca({avaliacao:a,grafo,dimensoes,motor}) {
  if (!a) return '';
  const pct=x=>x.toLocaleString('pt-BR',{style:'percent',maximumFractionDigits:2});
  const linha=(nome,m)=>`<tr><th scope="row">${nome}</th><td>${pct(m.precisao)}</td><td>${pct(m.recall)}</td><td>${m.mrr.toFixed(3)}</td></tr>`;
  return `<section class="studio-panel"><h3>Qualidade da recuperação</h3>
    <p>${e(a.amostras)} consultas fictícias com duas diretrizes esperadas por consulta. A primeira posição prioriza o perfil.</p>
    <div class="tw:overflow-x-auto"><table class="table"><caption>Resultados de desenvolvimento · MRR nos três primeiros itens</caption>
    <thead><tr><th scope="col">Busca</th><th scope="col">Precisão@2</th><th scope="col">Recall@2</th><th scope="col">MRR</th></tr></thead>
    <tbody>${linha('Lexical',a.lexical)}${linha('Híbrida',a.hibrida)}</tbody></table></div>
    <details><summary>Grafo de conceitos · ${e(motor)} · ${e(dimensoes)} dimensões</summary>
    <p>Em caso de empate entre as regras gerais, a busca consulta estas relações uma vez.</p>
    <ul>${Object.entries(grafo).map(([a,b])=>`<li>${e(a)} → ${e(b)}</li>`).join('')}</ul></details></section>`;
}

export async function telaStudio(t) {
  t.innerHTML = `<div id="studio" class="studio"><header class="studio-head"><div><h1>NeuroAdapt AI Studio</h1><p class="suave">Pesquisa, dados e avaliação de IA educacional</p></div>${estado('Laboratório local · sem ativação de provedores')}</header><div class="studio-shell"><nav class="studio-nav" aria-label="Módulos do Studio"></nav><section class="studio-main" aria-label="Conteúdo do Studio" id="studio-main"><p role="status">Carregando inventário e experimentos…</p></section></div></div>`;
  const raiz=$('studio'), area=$('studio-main'), nav=raiz.querySelector('.studio-nav');
  let secao='painel', catalogo, experimentos=[], atual=null, emExecucao=false, filtro='todos';
  const ativo=()=>raiz.isConnected && $('studio')===raiz;
  const total=()=>experimentos.reduce((n,x)=>n+x.resultado.checks.length,0);
  const aprovados=()=>experimentos.reduce((n,x)=>n+x.resultado.checks.filter(y=>y.ok).length,0);
  const atalhos=()=>`<div class="studio-workflows">${SECOES.slice(1).map(([k,n,i])=>`<button type="button" class="v8-atalho" data-ir="${k}"><span class="v8-icone">${ic(i)}</span><strong>${e(n)}</strong>${ic('chevron-right')}</button>`).join('')}</div>`;
  const titulo=(t,s)=>`<h2 class="studio-h2">${e(t)}</h2><p class="suave">${e(s)}</p>`;
  const cardsModelos=()=>`<div class="studio-grid">${catalogo.modelos.map(m=>`<article class="studio-card"><div class="studio-card-top">${ic(m.tipo==='imagem'?'image':m.tipo==='treino'?'sliders-horizontal':'brain-circuit')}${estado(m.tipo)}</div><h3>${e(m.id)}</h3><p>${e(m.descricao)}</p><p class="suave">${e(m.estado)}</p></article>`).join('')}</div>`;
  function render(foco=true) {
    if(!ativo()) return;
    const restaurar=lembrarFoco(raiz);
    nav.innerHTML=SECOES.map(([k,n,i])=>`<button class="studio-nav-btn" data-modulo="${k}" ${secao===k?'aria-current="page"':''}>${ic(i)}${n}</button>`).join('');
    if(secao==='painel') {
      area.innerHTML=titulo('Visão geral','Inventário de recursos e resultados do laboratório sintético.')+`
      <div class="studio-kpis">${item('Modelos e pipelines',catalogo.modelos.length)}${item('Diretrizes RAG',catalogo.rag.documentos.length)}${item('Exemplos fictícios',Object.values(catalogo.dataset.splits).reduce((a,b)=>a+b,0))}${item('Verificações aprovadas',total()?aprovados()+'/'+total():'Sem ensaios')}</div>
      <div class="studio-panel"><h3>Módulos de pesquisa</h3>${atalhos()}</div>
      <div class="studio-panel"><h3>Laboratório de avaliação</h3><p>Execute testes de recuperação, adaptação, histórias e isolamento de contexto com dados predefinidos.</p><button class="btn btn-verde" data-ir="lab">${ic('play')}Abrir laboratório</button></div>
      <div class="studio-panel"><h3>Modelos e provedores</h3>${cardsModelos()}</div>`;
    } else if(secao==='modelos') {
      area.innerHTML=titulo('Model Studio','Configuração observada, não uma verificação de disponibilidade externa.')+cardsModelos()+
        '<div class="studio-panel"><h3>Ilustração e voz</h3><p>Nano Banana 3 permanece sujeito à configuração e cotas independentes. A narração usa o navegador. O Studio não ativa provedores, altera modelos ou gera imagens comerciais.</p></div>';
    } else if(secao==='dataset') {
      const d=catalogo.dataset, linhas=Object.entries(d.exemplos).flatMap(([split,l])=>l.map(x=>({...x,split})));
      area.innerHTML=titulo('Dataset Studio','Amostra fictícia versionada; sem dados de alunos.')+`
        <div class="studio-kpis">${Object.entries(d.splits).map(([k,v])=>item(k,v)).join('')}</div><div class="studio-panel"><h3>Versão ${e(d.versao)}</h3><p class="studio-digest mono" aria-label="SHA-256">${e(d.sha256)}</p>
        <button class="btn btn-linha" id="studio-dataset">${ic('download')}Exportar JSONL</button></div>
        <label class="form-label" for="studio-filtro">Partição</label><select class="form-select tw:mb-3" id="studio-filtro">${op('todos','Todas')}${Object.keys(d.splits).map(k=>op(k,k)).join('')}</select>
        <div class="studio-grid">${linhas.filter(x=>filtro==='todos'||x.split===filtro).map(x=>`<article class="studio-card"><div class="studio-card-top">${estado(x.split)}${estado(x.perfil)}</div><h3>${e(x.grupo)}</h3><h4>Entrada</h4><p>${e(x.entrada)}</p><h4>Resposta de referência</h4><p>${e(x.saida)}</p></article>`).join('')}</div>`;
      $('studio-filtro').value=filtro; $('studio-filtro').onchange=ev=>{filtro=ev.target.value;render();};
      $('studio-dataset').onclick=()=>descarga('neuroadapt-dataset-ficticio.jsonl',linhas.map(x=>JSON.stringify(x)).join('\n')+'\n','application/x-ndjson');
    } else if(secao==='rag') {
      area.innerHTML=titulo('RAG Studio',`Base ${catalogo.rag.versao} · recuperação ${catalogo.rag.metodo}. Diretrizes editoriais, não evidência clínica.`)+painelBusca(catalogo.rag)+
      `<div class="studio-grid">${catalogo.rag.documentos.map(x=>`<article class="studio-card"><div class="studio-card-top">${estado(x.perfil)}</div><h3>${e(x.id)}</h3><p>${e(x.regra)}</p></article>`).join('')}</div><p class="tw:mt-3"><button class="btn btn-verde" data-ir="lab">Testar recuperação no laboratório</button></p>`;
    } else if(secao==='agentes') {
      const m=catalogo.multiagente;
      area.innerHTML=titulo('Agent Studio','Orquestração determinística local com um único provedor de texto já configurado.')+
        (m? `<div class="studio-panel"><h3>Fluxo de execução</h3><p>Core → Guardian → especialista selecionado → RAG → Story (quando necessário) → motor existente → Guardian.</p><p>Adaptação e conversa: uma chamada de geração; história: até duas, incluindo a correção já existente. Nenhuma chamada no laboratório.</p></div>
        <div class="studio-grid">${m.agentes.map(a=>`<article class="studio-card"><h3>${e(a.nome)}</h3><p>${e(a.descricao)}</p></article>`).join('')}</div><p class="tw:mt-3"><button class="btn btn-verde" data-ir="lab" data-ensaio="seguranca">Testar fluxo com dados fictícios</button></p>`:'<p>Catálogo de agentes indisponível.</p>');
    } else if(secao==='treino') {
      area.innerHTML=titulo('Training Studio','Pipeline LoRA preparado para GPU local. Não há treinamento ou pesos ajustados neste ambiente.')+
      `<div class="studio-panel"><h3>Plano de treino local</h3><p>Utilize modelo aberto já disponível, CUDA e dependências locais. A amostra fictícia serve apenas para ensaio técnico.</p>
      <dl class="studio-dl"><dt>Épocas</dt><dd>1 (ensaio)</dd><dt>Rank LoRA</dt><dd>8</dd><dt>Sequência máxima</dt><dd>1024 tokens</dd><dt>Separação</dt><dd>Treino, validação e teste</dd></dl>
      <pre class="studio-code">python3 ia/treino/finetune.py --treinar-local --modelo /caminho/modelo-local --saida /caminho/novo-adaptador</pre>
      <button class="btn btn-linha" id="studio-plano">${ic('download')}Exportar plano de experimento</button></div>`;
      $('studio-plano').onclick=()=>descarga('neuroadapt-plano-lora.json',JSON.stringify({acao:'treino local manual, não executado',dataset:catalogo.dataset.sha256,rank:8,epocas:1,maxTokens:1024,splits:catalogo.dataset.splits,rede:false},null,2));
    } else {
      const r=atual?.resultado;
      area.innerHTML=titulo('Evaluation & Research Lab','Experimentos sintéticos locais com critérios explícitos. Não equivalem a avaliação clínica ou validação de LLM.')+
      `<form id="studio-experimento" class="studio-panel"><div class="studio-form">
      <div><label class="form-label" for="studio-tipo">Experimento</label><select class="form-select" id="studio-tipo">${Object.entries(TIPO).map(([k,v])=>op(k,v)).join('')}</select></div>
      <div><label class="form-label" for="studio-cenario">Cenário fictício</label><select class="form-select" id="studio-cenario">${catalogo.cenarios.map(c=>op(c.id,c.id)).join('')}</select></div>
      <div><label class="form-label" for="studio-perfil">Perfil</label><select class="form-select" id="studio-perfil">${Object.entries(PERFIS).map(([k,v])=>op(k,v[0])).join('')}</select></div>
      </div><p id="studio-cenario-texto" class="studio-scenario"></p><button id="studio-executar" class="btn btn-verde" type="submit" ${emExecucao?'disabled':''}>${ic('play')}Executar teste local</button></form>
      ${r?`<article class="studio-panel"><h3>Resultado selecionado</h3><p>${e(TIPO[r.tipo])} · ${e(r.cenario)} · ${e(r.perfil)}</p><ul class="studio-checks">${r.checks.map(c=>`<li>${ic(c.ok?'check-circle':'alert-circle')}<span>${c.ok?'Aprovado':'Não aprovado'} — ${e(c.nome)}</span></li>`).join('')}</ul><details><summary>Detalhes do resultado</summary><pre class="studio-code">${e(JSON.stringify(r.detalhes,null,2))}</pre></details><button id="studio-exportar" class="btn btn-linha tw:mt-3">${ic('download')}Exportar resultado</button></article>`:''}
      <div class="studio-panel"><h3>Histórico de experimentos</h3>${experimentos.length?experimentos.map(x=>`<div class="studio-history"><div><strong>${e(TIPO[x.tipo])}</strong><p class="suave">${e(x.cenario)} · ${e(x.perfil)} · ${e(data(x.criado_em))}</p></div><span>${x.resultado.checks.filter(c=>c.ok).length}/${x.resultado.checks.length}</span><div class="studio-actions"><button class="btn btn-linha" data-resultado="${e(x.id)}">Ver</button><button class="btn btn-linha" data-apagar="${e(x.id)}" aria-label="Apagar experimento ${e(TIPO[x.tipo])}">${ic('trash')}</button></div></div>`).join(''):'<p class="suave">Nenhum experimento registrado.</p>'}</div>`;
      const cenario=$('studio-cenario'), atualizar=()=>{$('studio-cenario-texto').textContent=catalogo.cenarios.find(x=>x.id===cenario.value)?.texto||'';};
      if(r){$('studio-tipo').value=r.tipo;cenario.value=r.cenario;$('studio-perfil').value=r.perfil;}
      cenario.onchange=atualizar; atualizar();
      $('studio-experimento').onsubmit=async ev=>{
        ev.preventDefault(); if(emExecucao)return;
        const escolha={tipo:$('studio-tipo').value,cenario:cenario.value,perfil:$('studio-perfil').value};
        emExecucao=true;
        await ocupado($('studio-executar'),'Executando localmente…',async()=>{
          const x=await api('POST','/studio/experimentos',escolha);
          if(!ativo())return;
          atual=x;experimentos=[x,...experimentos].slice(0,50);anunciar('Experimento concluído.');
        });
        emExecucao=false; if(ativo() && secao==='lab')render();
      };
      if($('studio-exportar')) $('studio-exportar').onclick=()=>descarga('neuroadapt-experimento.json',JSON.stringify(atual,null,2));
    }
    if(foco)restaurar('[aria-current=page]');
  }
  raiz.onclick=async ev=>{
    const b=ev.target.closest('button');if(!b)return;
    const d=b.dataset;
    if(d.modulo||d.ir){secao=d.modulo||d.ir;render();if(d.ensaio && $('studio-tipo')) $('studio-tipo').value=d.ensaio;nav.querySelector('[aria-current=page]')?.focus();return;}
    if(d.resultado){atual=experimentos.find(x=>x.id===d.resultado);render();return;}
    if(d.apagar && confirm('Apagar este resultado local?')) {
      await ocupado(b,'Apagando…',async()=>{await api('DELETE','/studio/experimentos/'+d.apagar);if(!ativo())return;experimentos=experimentos.filter(x=>x.id!==d.apagar);if(atual?.id===d.apagar)atual=null;render();anunciar('Experimento apagado.');});
    }
  };
  try {
    [catalogo,experimentos]=await Promise.all([api('GET','/studio/resumo'),api('GET','/studio/experimentos')]);
    if(ativo())render(false);
  } catch(x) {
    if(ativo()){area.innerHTML='<p role="alert">Não foi possível carregar o Studio.</p>';aviso(x.message);}
  }
}
