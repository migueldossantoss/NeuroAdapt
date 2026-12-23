import { TEMAS, sugerirTema, corpoHistoriaRealista } from './historia-realista.js';
import { $, fontesRag, api, anunciar, lembrarFoco, calar, cinema, CREDITO, e, falaDaCena, falar, forte, ic, pic, real } from './base.js';
import { aviso, fecharJanela, janela, MODELOS, ocupado, PERFIS, S } from './estado.js';
const VISTAS = [['adaptado', 'Adaptado', 'sparkle'], ['historia', 'Contar uma história', 'book-heart'], ['uma', 'Uma coisa por vez', 'check'], ['imagens', 'Só imagens', 'image'], ['diff', 'Diff Visual', 'code-xml'], ['hq', 'Quadrinhos', 'message-square'], ['ouvir', 'Ouvir e ler', 'volume-2']];
const PRANCHA = [['Sim', 'thumbs-up'], ['Não', 'thumbs-down'], ['Quero ouvir de novo', 'refresh-cw'], ['Não entendi', 'circle-help'], ['Quero ajuda', 'hand-helping'], ['Quero parar', 'octagon-x']];
const bloco = (t, c) => `<div class="bloco"><h3>${t}</h3><p>${e(c)}</p></div>`, seg = (a, op) => `<div class="btn-group" role="group" aria-label="${a === 'verbal' ? 'Comunicação' : 'Leitura'}">${op.map(([v, n]) => `<button class="btn btn-linha" data-${a}="${v}" aria-pressed="${S[a] === (v === '1')}">${n}</button>`).join('')}</div>`;
const lista = l => `<ol class="passos">${l.map((s, i) => `<li><b class="num">${i + 1}</b><span>${e(s)}</span></li>`).join('')}</ol>`;
const fora = () => S.foco ? [S.foco] : [];
let vez = 0;

export function telaAdaptar(t) {
  t.innerHTML = `<div class="tw:flex tw:flex-wrap tw:gap-2 tw:mb-4" id="perfis" role="group" aria-label="Perfil"></div>
  <div class="row g-3"><section class="col-lg-5"><div class="painel"><div class="tw:flex tw:justify-between tw:gap-3"><div><h1 class="tw:text-xl! tw:mb-1">Texto original</h1><p class="suave tw:text-sm tw:mb-0">Cole um edital, aviso, matéria da escola ou comunicado.</p></div><div class="tw:text-right tw:flex-none"><div class="suave tw:text-xs">Complexidade estimada</div><div class="mono tw:text-2xl tw:font-bold" id="comp">–</div></div></div>
  <textarea class="form-control tw:my-4" id="texto" aria-label="Texto original" maxlength="6000" spellcheck="false"></textarea><div class="suave mono tw:text-sm" id="conta"></div>
  ${S.conta ? `<div class="form-check form-switch tw:my-3 tw:flex tw:gap-3"><input class="form-check-input" type="checkbox" role="switch" id="ia" ${S.ia ? 'checked' : ''}><label class="form-check-label" for="ia">Usar IA generativa <span class="suave d-block tw:text-sm">O texto e o hiperfoco vão para o Groq. Não cole nomes, CPF, telefone nem diagnóstico.</span></label></div>` : ''}
  <div class="tw:flex tw:flex-wrap tw:gap-2 tw:mt-3"><button class="btn btn-verde" id="bAdaptar">${ic('wand-sparkles')}Adaptar</button><button class="btn btn-linha" id="bQuadro">${ic('square-kanban')}Enviar ao Quadro</button><button class="btn btn-linha" id="bLimpar">${ic('trash')}Limpar</button></div>
  <div class="tw:flex tw:flex-wrap tw:gap-2 tw:mt-4 tw:items-center"><span class="suave tw:text-sm">Exemplos:</span>${Object.keys(MODELOS).map(k => `<button class="btn btn-sm btn-linha" data-modelo="${k}">${k}</button>`).join('')}</div></div></section>
  <section class="col-lg-7"><div class="painel" id="dir"></div></section></div>`;
  $('texto').value = S.texto; $('texto').oninput = () => { S.texto = $('texto').value; contar(); }; $('texto').onkeydown = ev => { if (ev.ctrlKey && ev.key === 'Enter') adaptar(); };
  $('bAdaptar').onclick = adaptar; $('bLimpar').onclick = () => { S.texto = $('texto').value = ''; Object.assign(S, { r: null, h: null, figs: null }); vez++; contar(); direita(); $('texto').focus(); };
  if ($('ia')) $('ia').onchange = ev => S.ia = ev.target.checked;
  t.querySelectorAll('[data-modelo]').forEach(b => b.onclick = () => { S.texto = $('texto').value = MODELOS[b.dataset.modelo]; contar(); adaptar(); });
  $('bQuadro').onclick = async () => { if (!S.r) await adaptar(); if (!S.r) return; const ja = new Set(S.quadro.map(c => c.t)); S.quadro.push(...S.r.passos.filter(p => !ja.has(p)).map(t => ({ t, c: 0 }))); dispatchEvent(new CustomEvent('ir', { detail: 'quadro' })); };
  contar(); perfis(); direita();
}
function contar() { const n = S.texto.trim() ? S.texto.trim().split(/\s+/).length : 0; $('conta').textContent = `${n} ${n === 1 ? 'palavra' : 'palavras'} · ${S.texto.length} de 6000 caracteres`; }
function perfis() {
  document.documentElement.style.setProperty('--perf', PERFIS[S.perfil][2]);
  const restaurar = lembrarFoco($('perfis'));
  $('perfis').innerHTML = Object.entries(PERFIS).map(([k, [n, s, cor]]) => `<button class="btn btn-linha rounded-pill" data-p="${k}" style="--cor:${cor}" aria-pressed="${k === S.perfil}"><i class="ponto"></i>${n} <span class="suave tw:font-normal">${s}</span></button>`).join('');
  restaurar('[aria-pressed=true]');
  $('perfis').onclick = ev => { const b = ev.target.closest('[data-p]'); if (!b) return; S.perfil = b.dataset.p; S.vista = S.le ? 'adaptado' : 'historia'; perfis(); S.ia && S.r ? adaptar() : direita(); };
}
export async function adaptar() {
  if (!S.texto.trim()) return aviso('Cole um texto primeiro.');
  if (S.ia && !confirm('Confirme que revisou o texto e retirou dados pessoais e sensíveis antes de enviar à Groq.')) return;
  const k = ++vez; calar(); Object.assign(S, { h: null, figs: null, passo: 0, feitos: new Set(), slide: 0 });
  await ocupado($('bAdaptar'), S.ia ? 'A IA está adaptando…' : 'Adaptando…', async () => {
    const r = await api('POST', '/adaptar', { texto: S.texto, perfil: S.perfil, ia: S.ia, revisaoPrivacidade: S.ia }); if (k !== vez) return; S.r = r; direita(); anunciar('Adaptação concluída. Confira o texto adaptado.'); if (r.fallback) aviso('IA indisponível. A adaptação foi feita por regras locais.');
    api('POST', '/imagens', { cenas: r.frases.map(t => ({ texto: t })), fora: fora() }).then(f => { if (k !== vez) return; S.figs = f.cenas; direita(); if (f.falhou) aviso('Algumas imagens não carregaram. Tente adaptar de novo.'); }).catch(() => {});
  });
}
async function contarHistoria(b) {
  const foco = S.foco.trim(); if (!S.texto.trim()) return aviso('Cole um texto primeiro.'); if (!foco) { $('foco')?.focus(); return aviso('Escreva o hiperfoco. Por exemplo: Super Mario.'); }
  if (S.ia && !confirm('Confirme que o texto e o hiperfoco não contêm dados pessoais ou sensíveis.')) return;
  if (!S.r) await adaptar(); if (!S.r) return; const k = vez; S.vista = 'historia';
  await ocupado(b, S.ia ? 'A IA está escrevendo. Pode levar um minuto…' : 'Montando a história…', async () => {
    const h = await api('POST', '/historia', { texto: S.texto, foco, personagem: S.personagem, verbal: S.verbal, le: S.le, perfil: S.perfil, ia: S.ia, revisaoPrivacidade: S.ia }); if (k !== vez) return;
    h.cenas = h.paginas.map((narracao, i) => ({ narracao, real: h.real[i], figs: [] })); S.h = h; direita(); anunciar('História pronta. Confira antes de compartilhar.'); if (h.fallback) aviso('IA indisponível. A história foi montada por regras locais.');
    const f = await api('POST', '/imagens', { cenas: h.paginas.map((t, i) => ({ texto: t, escolhidas: h.imagens[i] })), fora: fora() }); if (S.h !== h) return; f.cenas.forEach((c, i) => h.cenas[i].figs = c.principais); direita();
  });
}
/* ---- lado direito ---- */
const figsDe = i => S.figs?.[i] || { principais: [], todas: [] };
const apoio = () => S.verbal ? `<div class="bloco tw:mt-3"><h3>Para conversar</h3><p>${S.r.acoes ? 'O que é preciso fazer?' : 'Qual parte você mais gostou?'}</p><p>Você tem alguma dúvida?</p></div>` : `<h3 class="sub4 tw:mt-4">Toque para responder</h3><div class="grade tw:my-2">${PRANCHA.map(([t, i]) => `<button data-diz="${t}">${pic({ icone: i })}${t}</button>`).join('')}</div>`;
const extra = tudo => (tudo && S.r.outras?.length ? `<div class="bloco"><h3>Outras informações</h3>${S.r.outras.map(s => `<p>${e(s)}</p>`).join('')}</div>` : '') + (S.r.falta.length ? `<div class="alert alert-warning">Confira no original: ${e(S.r.falta.join(', '))}</div>` : '');
const AD = {
  tea: r => `<div class="res"><h3>Resumo literal</h3><p>${e(r.resumo)}</p></div>${bloco('O que é este texto?', r.oque)}${bloco('O que eu preciso fazer?', r.passos.length === 1 ? '1 passo. Ele está listado abaixo.' : r.passos.length + ' passos. Eles estão listados abaixo, em ordem.')}${bloco('Quando?', r.quando)}${bloco('O que acontece se eu não fizer?', r.cons)}<h3 class="sub4 tw:mt-3">Passo a passo</h3>${lista(r.passos)}${r.expr.length ? `<div class="bloco"><h3>Expressões que não são literais</h3>${r.expr.map(([a, b]) => `<p><b>${e(a)}</b>: ${e(b)}.</p>`).join('')}</div>` : ''}${extra(1)}`,
  tdah: r => `<div class="res"><h3>Comece por aqui</h3><p><b>${forte(r.passos[0])}</b></p></div>${bloco('Quando?', r.quando)}<h3 class="sub4">Marque o que já fez</h3><p>Concluídos: ${S.feitos.size} de ${r.passos.length}</p><div class="progress tw:my-2" role="progressbar" aria-label="Passos feitos" aria-valuenow="${S.feitos.size}" aria-valuemax="${r.passos.length}"><div class="progress-bar bg-success" style="width:${100 * S.feitos.size / r.passos.length}%"></div></div><div class="passos">${r.passos.map((s, i) => `<button data-feito="${i}" aria-pressed="${S.feitos.has(i)}" class="${S.feitos.has(i) ? 'feito' : ''}"><b class="num">${S.feitos.has(i) ? '✓' : i + 1}</b><span>${forte(s)}</span></button>`).join('')}</div>${bloco('Se eu não fizer', r.cons)}${extra(1)}`,
  dislexia: r => `<div class="disl">${r.frases.map(s => `<p>${forte(s)}</p>`).join('')}</div>${bloco('Quando?', r.quando)}${extra()}`,
  libras: r => r.frases.map((s, i) => `<div class="bloco"><p>${e(s)}</p><p><b>${e(r.glosas[i])}</b></p></div>`).join('') + bloco('Quando?', r.quando) + '<div class="alert alert-secondary">A glosa é aproximada, feita por regras. Para uso oficial, peça a revisão de um intérprete.</div>' + extra(),
  visual: r => `<h3>Texto completo</h3>${r.frases.map(s => `<p>${e(s.replace(/\s*[—–]\s*/g, ', ').replace(/R\$ ?([\d.,]*\d)/g, '$1 reais').replace(/(\d+)%/g, '$1 por cento'))}</p>`).join('')}<h3>Quando</h3><p>${e(r.quando)}</p><h3>Se eu não fizer</h3><p>${e(r.cons)}</p><h3>Passos</h3>${lista(r.passos)}${extra()}`,
  di: r => r.frases.map((s, i) => `<div class="facil">${pic(figsDe(i).principais[0])}<p>${e(s)}</p></div>`).join('') + '<div class="tw:mt-3"></div>' + bloco('Quando?', r.quando) + extra() + CREDITO };
const CORES = ['#f7c873', '#9fd3c7', '#c7b3ea', '#f4a988', '#a9cdea', '#c9dc92'];
function quadrinho(f, i) { const imp = i % 2, pele = ['#c98a5e', '#8a5a3c', '#e8b690', '#6d4530'][i % 4], b = ['M120 126l30-22', 'M120 126l26 18', 'M120 126l24-44'][i % 3] + 'M72 126l-14 26';
  return `<svg viewBox="0 0 300 190" aria-hidden="true"><rect width="300" height="190" fill="${CORES[i % 6]}"/><circle cx="${imp ? 60 : 240}" cy="80" r="70" fill="#fff" opacity=".9"/><rect y="160" width="300" height="30" fill="#201e1a" opacity=".16"/><g transform="translate(${imp ? 120 : -10} 0)" stroke="#201e1a" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M72 176v-52q0-20 24-20t24 20v52z" fill="${['#5f9e7e', '#d0605e', '#4a6fa5', '#8b5cf6'][i % 4]}"/><path d="${b}" fill="none" stroke-width="10"/><path d="${b}" fill="none" stroke="${pele}" stroke-width="5"/><circle cx="96" cy="74" r="28" fill="${pele}"/><path d="M68 72q0-32 30-30 28 0 26 28-14-14-30-13-16 1-26 15z" fill="#201e1a"/><path d="M88 78v3M106 78v3" fill="none" stroke-width="4"/><path d="M89 89q8 7 16 0" fill="none"/></g>${f?.img ? `<image href="/imagens/${e(f.img)}" x="${imp ? 10 : 190}" y="30" width="100" height="100"/>` : `<svg x="${imp ? 22 : 202}" y="42" width="76" height="76" viewBox="0 0 24 24" fill="none" stroke="#201e1a" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${ic(f?.icone || 'star').replace(/<\/?svg[^>]*>/g, '')}</svg>`}</svg>`; }
function blocoHistoriaRealista(h) {
  if (!S.conta) return '';
  if (!S.ilustracaoIa) return '<div class="bloco"><h3>História realista · Nano Banana 3</h3><p class="suave">Geração de imagens desativada. A história em texto continua disponível.</p></div>';
  if (!h.cenas.length) return '';
  return `<div class="bloco"><h3>História realista · Nano Banana 3</h3><p class="suave">Escolha os temas das primeiras quatro cenas. A IA cria uma imagem fotorrealista com painéis em sequência. Somente os temas são enviados ao Google. Nenhuma foto ou texto pessoal é enviado. A imagem não é salva nem compartilhada pelo código.</p>
  ${h.cenas.slice(0,4).map((c,i)=>`<label class="form-label" for="temaCena${i}">Cena ${i+1}</label><p class="suave">${e(c.real || c.narracao)}</p><select id="temaCena${i}" class="form-select tw:mb-2" data-tema-cena>${TEMAS.map(([k,v])=>`<option value="${k}" ${k===(h.temasRealistas?.[i] || sugerirTema(c))?'selected':''}>${v}</option>`).join('')}</select>`).join('')}
  <button class="btn btn-verde" data-realista ${h.gerandoRealista?'disabled':''}>${h.gerandoRealista?'Gerando cenas…':'Gerar cenas realistas'}</button>
  ${h.storyboard ? `<img class="img-fluid tw:mt-3" src="data:${e(h.storyboard.mime)};base64,${e(h.storyboard.dados)}" alt="${e(h.storyboard.alt)}"><p class="suave">Imagem fictícia gerada por IA. Confira a ordem e a correspondência com o texto original.</p>` : ''}</div>`;
}
function verHistoria() {
  const h = S.h; if (!h) return `<div class="tw:text-center tw:py-10 suave"><p>Escreva o hiperfoco e clique em Contar a história.</p></div>`;
  return `<h3 class="tw:mb-3">${e(h.titulo)}</h3>${fontesRag(h)}${h.ideia ? `<div class="bloco"><h3>A ideia do texto</h3><p>${e(h.ideia)}</p></div>` : ''}${h.fallback ? '<div class="alert alert-warning" role="status">IA indisponível. História por regras locais; revise antes de compartilhar.</div>' : ''}${h.ia ? '' : `<div class="alert alert-secondary">Esta é a versão simples, que lê o texto junto com o personagem. Para a história acontecer dentro do mundo de ${e(S.foco)}, ${S.conta ? 'ligue a IA e conte de novo' : 'peça a um professor ou responsável para preparar com a IA'}.</div>`}
  <div class="tw:grid tw:gap-2 tw:sm:grid-cols-2 tw:mb-4"><button class="btn btn-verde btn-lg" data-ver>${ic('play')}Assistir à história</button>${S.conta ? `<button class="btn btn-linha btn-lg" data-codigo>${ic('share-2')}Revisar e criar código</button>` : ''}</div>
  ${blocoHistoriaRealista(h)}
  <div class="tw:grid tw:gap-3">${h.cenas.map((c, i) => `<div class="livro"><div class="figs">${(c.figs.length ? c.figs : [null]).map(pic).join('')}</div><p>${forte(c.narracao)}</p>${real(c.real).replace('id="real"', '')}<button class="btn btn-linha" data-cena="${i}">${ic('volume-2')}Ouvir</button></div>`).join('')}</div>
  <div class="bloco tw:mt-3"><h3>O que o texto diz</h3>${h.fatos.map(s => `<p>${forte(s)}</p>`).join('')}</div>${h.falta.length ? `<div class="alert alert-warning">A história não citou: ${e(h.falta.join(', '))}.</div>` : ''}${h.demais.length ? `<div class="alert alert-warning">Atenção: há números que não estão no texto: ${e(h.demais.join(', '))}.</div>` : ''}${apoio()}<p class="suave tw:text-sm">História escrita por: ${e(h.autor)}. Leia antes de mostrar.</p>${CREDITO}`;
}
const VER = {
  adaptado: () => `<h3 class="tw:mb-3">${e(S.r.titulo)}</h3>${AD[S.perfil](S.r)}${fontesRag(S.r)}${S.perfil === 'tea' ? apoio() : ''}`, historia: verHistoria,
  uma: () => { const l = S.r.passos, i = S.passo, k = S.r.frases.indexOf(l[i]); return `<div class="progress tw:mb-4" role="progressbar" aria-label="Passo" aria-valuenow="${i + 1}" aria-valuemax="${l.length}"><div class="progress-bar bg-success" style="width:${100 * (i + 1) / l.length}%"></div></div><div class="livro"><div class="suave">Passo ${i + 1} de ${l.length}</div><div class="figs">${pic(figsDe(k).principais[0])}</div><p>${e(l[i])}</p><div class="tw:flex tw:flex-wrap tw:gap-2 tw:justify-center"><button class="btn btn-linha" data-passo="-1" ${i ? '' : 'disabled'}>Voltar</button><button class="btn btn-linha" data-diz="${e(l[i])}">${ic('volume-2')}Ouvir</button><button class="btn btn-verde" data-passo="1">${i === l.length - 1 ? 'Terminei' : 'Já fiz, próximo'}</button></div></div>`; },
  imagens: () => '<p class="suave">Toque em uma imagem para ouvir.</p>' + S.r.frases.map((s, i) => { const f = figsDe(i).todas; return `<div class="tw:flex tw:items-center tw:gap-2 tw:mt-4 tw:mb-2"><b class="num">${i + 1}</b><button class="btn btn-sm btn-linha" data-diz="${e(s)}">${ic('volume-2')}Ouvir a frase</button></div><div class="grade">${(f.length ? f : [{ palavra: s, icone: 'message-circle' }]).map(x => `<button data-diz="${e(x.palavra)}" aria-label="${e(x.palavra)}">${pic(x)}${S.le || !f.length ? e(x.palavra) : ''}</button>`).join('')}</div>`; }).join('') + CREDITO,
  diff: () => { const d = S.r.diff, n = d.filter(x => x[0] !== '=').length, lado = (m, tag) => d.filter(x => x[0] === '=' || x[0] === m).map(([t, w]) => t === '=' ? e(w) : `<${tag}>${e(w)}</${tag}>`).join(' '); return `<p>${n ? `Palavras trocadas: ${n}. Em vermelho o que saiu, em verde o que entrou.` : 'Nenhuma palavra mudou. O texto já estava simples.'}</p><div class="row g-2"><div class="col-md-6"><div class="bloco tw:h-full"><h3>Original</h3><p>${lado('-', 'del')}</p></div></div><div class="col-md-6"><div class="bloco tw:h-full"><h3>Adaptado</h3><p>${lado('+', 'ins')}</p></div></div></div>`; },
  hq: () => { const l = S.h ? S.h.cenas.map(c => [c.narracao, c.figs[0]]) : S.r.frases.map((s, i) => [s, figsDe(i).principais[0]]); return `<div class="hq">${l.map(([s, f], i) => `<figure><figcaption>${e(s)}</figcaption>${quadrinho(f, i)}</figure>`).join('')}</div>${CREDITO}`; },
  ouvir: () => `<div class="tw:flex tw:flex-wrap tw:gap-2 tw:mb-3"><button class="btn btn-verde" data-tudo=".9">${ic('play')}Ouvir tudo</button><button class="btn btn-linha" data-tudo=".65">Devagar</button><button class="btn btn-linha" data-tudo="1.25">Rápido</button><button class="btn btn-linha" data-parar>Parar</button></div><div class="passos">${S.r.frases.map((s, i) => `<button id="f${i}" data-linha="${i}"><span>${e(s)}</span></button>`).join('')}</div>` };
export function direita() {
  const d = $('dir'); if (!d) return; const r = S.r, restaurar = lembrarFoco(d); $('comp').textContent = r ? Math.max(0, 100 - r.g0) : '–';
  d.innerHTML = `<div class="tw:flex tw:justify-between tw:gap-3 tw:items-start"><div><h2 class="tw:text-xl! tw:mb-1">Texto adaptado <span class="badge rounded-pill" style="background:${PERFIS[S.perfil][2]};color:#10150f">${PERFIS[S.perfil][0]}</span></h2><p class="suave tw:text-sm tw:mb-0">${r ? `Gulpease <b class="mono">${r.g0}</b> → <b class="mono">${r.g1}</b> · ${r.totalMarcadores === 0 ? 'sem datas/números detectados' : `datas/números detectados presentes <b class="mono">${r.preservado}%</b>`} · ${e(r.motor)}${r.fallback ? ' (IA indisponível)' : ''}` : PERFIS[S.perfil][3]}</p>${r ? '<p class="suave tw:text-xs tw:mb-0">Indicadores aproximados; confira o sentido e as informações no original.</p>' : ''}</div>${r ? `<button class="btn btn-linha" data-copiar aria-label="Copiar texto">${ic('copy')}</button>` : ''}</div>
  <div class="bloco tw:mt-3 tw:mb-3"><div class="tw:flex tw:flex-wrap tw:gap-2">${seg('verbal', [['1', 'Verbal'], ['0', 'Não verbal']])}${seg('le', [['1', 'Sabe ler'], ['0', 'Não sabe ler']])}${S.alunos.length ? `<select class="form-select tw:w-auto!" id="aluno" aria-label="Perfil do aluno"><option value="">Escolher um aluno</option>${S.alunos.map(a => `<option value="${a.id}" ${a.id === S.aluno ? 'selected' : ''}>${e(a.apelido)}</option>`).join('')}</select>` : ''}</div>
  <form class="row g-2 tw:mt-2 align-items-end" id="fHist"><div class="col-sm-5"><label class="form-label tw:mb-1 tw:text-sm" for="foco">${S.conta ? 'Hiperfoco' : 'Do que você gosta'}</label><input class="form-control" id="foco" maxlength="80" placeholder="Super Mario" autocomplete="off"></div><div class="col-sm-3"><label class="form-label tw:mb-1 tw:text-sm" for="tipo">Tipo</label><select class="form-select" id="tipo"><option value="1">Personagem</option><option value="0" ${S.personagem ? '' : 'selected'}>Assunto</option></select></div><div class="col-sm-4"><button class="btn btn-verde w-100" id="bHist">${ic('book-heart')}Contar a história</button></div></form></div>
  <div class="pilulas tw:mb-4" role="group" aria-label="Formas de ver">${VISTAS.map(([k, n, i]) => `<button data-v="${k}" aria-pressed="${k === S.vista}">${ic(i)}${n}</button>`).join('')}</div>
  <div class="saida" id="saida">${r ? VER[S.vista]() : '<div class="tw:text-center tw:py-12 suave"><p>Cole um texto ou escolha um exemplo.</p></div>'}</div>`;
  $('foco').value = S.foco; restaurar('[data-v][aria-pressed=true]'); $('foco').oninput = ev => S.foco = ev.target.value; $('tipo').onchange = ev => S.personagem = ev.target.value === '1'; $('fHist').onsubmit = ev => { ev.preventDefault(); contarHistoria($('bHist')); };
  if ($('aluno')) $('aluno').onchange = ev => { const a = S.alunos.find(x => x.id === ev.target.value); S.aluno = a?.id || ''; if (a) { Object.assign(S, { foco: a.foco, personagem: a.personagem, verbal: a.verbal, le: a.le, perfil: a.perfil, vista: a.le ? 'adaptado' : 'historia', h: null }); perfis(); } direita(); };
  d.onclick = clique;
}
function clique(ev) {
  const b = ev.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.v) { calar(); S.vista = d.v; direita(); $('dir').querySelector(`[data-v=${d.v}]`).focus(); }
  else if (d.verbal) { S.verbal = d.verbal === '1'; direita(); } else if (d.le) { S.le = d.le === '1'; S.vista = S.le ? 'adaptado' : 'historia'; direita(); }
  else if (d.diz) falar(d.diz); else if (d.feito) { S.feitos.has(+d.feito) ? S.feitos.delete(+d.feito) : S.feitos.add(+d.feito); direita(); $('saida').querySelector(`[data-feito="${d.feito}"]`).focus(); }
  else if (d.passo) { calar(); if (d.passo > 0 && S.passo === S.r.passos.length - 1) { aviso('Você terminou todos os passos.'); S.passo = 0; } else S.passo += +d.passo; direita(); anunciar('Passo ' + (S.passo+1) + ' de ' + S.r.passos.length); }
  else if ('realista' in d) {
    const h=S.h;
    if (!h || h.gerandoRealista || !confirm('Confirme que os temas correspondem à história. A geração pode consumir a cota paga autorizada. Continuar?')) return;
    const temas=[...$('dir').querySelectorAll('[data-tema-cena]')].map(s=>s.value);
    h.temasRealistas=temas; h.gerandoRealista=true; h.storyboard=null;
    ocupado(b,'Gerando cenas…',async()=>{
      try {
        const imagem=await api('POST','/historia-realista',corpoHistoriaRealista(temas));
        if (S.h !== h) return;
        if (!['image/png','image/jpeg'].includes(imagem.mime) || !/^[A-Za-z0-9+/=]+$/.test(imagem.dados || '') || imagem.dados.length>5600000) throw new Error('Imagem inválida.');
        h.storyboard=imagem; anunciar('Cenas realistas disponíveis para revisão.');
      } finally { h.gerandoRealista=false; if (S.h===h) direita(); }
    });
  }
  else if ('ver' in d) cinema($('cinema'), S.h); else if (d.cena) falar(falaDaCena(S.h, +d.cena)); else if ('codigo' in d) revisar();
  else if (d.tudo) falar(S.r.frases.map((s, i) => ['f' + i, s]), +d.tudo); else if (d.linha) falar(S.r.frases.map((s, i) => ['f' + i, s]).slice(+d.linha)); else if ('parar' in d) calar();
  else if ('copiar' in d) { const h = S.vista === 'historia' && S.h, t = h ? [h.titulo, ...h.cenas.map(c => c.narracao + (c.real ? `\n(Na vida real: ${c.real})` : ''))].join('\n\n') : [S.r.titulo, '', ...S.r.frases, '', 'Quando? ' + S.r.quando].join('\n'); navigator.clipboard.writeText(t).then(() => aviso('Texto copiado.'), () => aviso('Não consegui copiar. Selecione o texto e use Ctrl C.')); }
}
/* O adulto lê, corrige e só então cria o código. */
function revisar() {
  const h = S.h;
  janela('Revisar a história', `<form id="fRev"><p>Corrija o que precisar. Não deixe nomes completos, telefone nem diagnóstico: quem tiver o código consegue abrir.</p><label class="form-label" for="rTit">Título</label><input class="form-control tw:mb-3" id="rTit" maxlength="160" required value="${e(h.titulo)}">${h.cenas.map((c, i) => `<fieldset class="bloco"><legend class="tw:text-base! tw:font-bold">Cena ${i + 1}</legend><textarea class="form-control" rows="2" maxlength="600" data-n="${i}" aria-label="Narração da cena ${i + 1}">${e(c.narracao)}</textarea><textarea class="form-control tw:mt-2" rows="2" maxlength="600" data-r="${i}" placeholder="Na vida real" aria-label="Na vida real, cena ${i + 1}">${e(c.real)}</textarea></fieldset>`).join('')}<div class="row g-3 align-items-end"><div class="col-sm-5"><label class="form-label" for="rDias">O código vale por</label><select class="form-select" id="rDias"><option value="1">1 dia</option><option value="7" selected>7 dias</option><option value="30">30 dias</option></select></div><div class="col-sm-7"><div class="form-check"><input class="form-check-input tw:mr-2" type="checkbox" id="rOk" required><label class="form-check-label" for="rOk">Li a história inteira e ela está certa.</label></div></div></div><button class="btn btn-verde btn-lg w-100 tw:mt-4" id="rBt">Criar código</button></form>`);
  $('fRev').onsubmit = ev => { ev.preventDefault(); const f = ev.target; h.titulo = $('rTit').value; h.cenas.forEach((c, i) => { c.narracao = f.querySelector(`[data-n="${i}"]`).value; c.real = f.querySelector(`[data-r="${i}"]`).value; }); h.cenas = h.cenas.filter(c => c.narracao.trim()); h.storyboard=null; h.temasRealistas=null;
    ocupado($('rBt'), 'Criando…', async () => { const r = await api('POST', '/historias', { titulo: h.titulo, ideia: h.ideia || '', dias: +$('rDias').value, revisada: $('rOk').checked, cenas: h.cenas.map(c => ({ narracao: c.narracao, real: c.real, figs: c.figs.slice(0, 3) })) }); direita(); mostrarCodigo(r); }); };
}
export function mostrarCodigo(r) { const link = location.origin + '/historia#' + r.codigo; janela('Código da história', `<div class="tw:text-center"><p>O aluno digita este código na entrada do site:</p><div class="codigo">${r.codigo}</div><p class="suave">Vale até ${new Date(r.expira).toLocaleDateString('pt-BR')}.</p><button class="btn btn-verde" id="cLink">${ic('copy')}Copiar o link</button></div>`); $('cLink').onclick = () => navigator.clipboard.writeText(link).then(() => aviso('Link copiado.'), () => aviso(link)); }
export { fecharJanela };
