import { e, ic } from './base.js';
import { PERFIS, S } from './estado.js';

const abrir = k => dispatchEvent(new CustomEvent('ir', { detail: k }));
const card = (k, nome, descricao, icone) => `<button type="button" class="v8-atalho" data-destino="${k}"><span class="v8-icone">${ic(icone)}</span><span><strong>${nome}</strong><small>${descricao}</small></span>${ic('chevron-right')}</button>`;

export function telaDashboard(t) {
  const feitos = S.quadro.filter(x => x.c === 2).length;
  const nome = S.conta?.nome?.trim().split(/\s+/)[0];
  const perfil = PERFIS[S.perfil][0];
  t.innerHTML = `<div class="v8-dashboard">
  <header class="v8-intro"><div><p class="v8-eyebrow">NeuroAdapt · Vector AI</p><h1>${nome ? 'Olá, ' + e(nome) : 'Bem-vindo ao NeuroAdapt'}</h1><p class="suave">Seu espaço de aprendizagem e acessibilidade.</p></div><span class="v8-icone v8-icone-grande">${ic('layout-dashboard')}</span></header>
  <section class="v8-hero" aria-labelledby="inicio-titulo"><div><h2 id="inicio-titulo">Aprenda do seu jeito</h2><p>Transforme um texto em conteúdo acessível com o perfil de aprendizagem selecionado.</p><button type="button" class="btn btn-verde" data-destino="adaptar">${ic('wand-sparkles')}${S.texto.trim() ? 'Continuar adaptação' : 'Adaptar um texto'}</button></div><div class="v8-perfil-atual"><span class="suave">Perfil ativo</span><strong>${e(perfil)}</strong><p>${e(PERFIS[S.perfil][3])}</p><small>Troque o perfil no menu lateral.</small></div></section>
  <section aria-labelledby="sessao-titulo"><h2 id="sessao-titulo" class="v8-section-title">Atividade nesta sessão</h2><div class="v8-metricas">
  <article class="v8-metrica">${ic('file-text')}<strong>${S.texto.trim() ? '1' : '0'}</strong><span>Texto em edição</span></article>
  <article class="v8-metrica">${ic('check-circle')}<strong>${feitos} de ${S.quadro.length}</strong><span>Tarefas concluídas</span></article>
  <article class="v8-metrica">${ic('book-open')}<strong>${S.h ? '1' : '0'}</strong><span>História em edição</span></article>
  ${S.conta && Array.isArray(S.alunos) ? `<article class="v8-metrica">${ic('users')}<strong>${S.alunos.length}</strong><span>Perfis carregados</span></article>` : ''}
  </div></section>
  <section aria-labelledby="recursos-titulo"><h2 id="recursos-titulo" class="v8-section-title">Ferramentas</h2><div class="v8-atalhos">
  ${card('adaptar','Adaptar conteúdo','Texto, histórias e apoio visual','wand-sparkles')}
  ${S.conta ? card('conversar','NeuroAdapt AI','Perguntas sobre o texto','message-square') + card('historias','Biblioteca de histórias','Histórias com código de acesso','book-heart') + card('alunos','Alunos','Perfis educacionais autorizados','users') : ''}
  ${card('quadro','Quadro de tarefas','Organize os próximos passos','square-kanban')}
  ${card('libras','Câmera Libras','Ferramenta de apoio visual','camera')}
  ${card('apresentacao','Apresentação','Uma ideia por tela','monitor')}
  ${S.studio === true ? card('studio','AI Studio','Pesquisa e experimentos locais','brain-circuit') : ''}
  </div></section><p class="suave v8-nota">Os indicadores da sessão não são avaliações pedagógicas ou clínicas. Textos e tarefas não são salvos neste painel.</p></div>`;
  t.querySelectorAll('[data-destino]').forEach(b => b.onclick = () => abrir(b.dataset.destino));
}
