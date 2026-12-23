import icones from './icones.js';
export const $ = i => document.getElementById(i);
export const e = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt()};`);
export const ic = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${icones[n] || ''}</svg>`;
export const guarda = { ler(k, p) { try { return JSON.parse(localStorage.getItem('na_' + k)) ?? p; } catch { return p; } }, por(k, v) { try { localStorage.setItem('na_' + k, JSON.stringify(v)); } catch {} }, limpar() { try { Object.keys(localStorage).filter(k => k.startsWith('na_') || k === 'neuroadapt_sinais').forEach(k => localStorage.removeItem(k)); } catch {} } };
export async function api(metodo, caminho, corpo) {
  let r; try { r = await fetch('/api' + caminho, { method: metodo, headers: { 'X-NeuroAdapt': '1', ...(corpo && { 'Content-Type': 'application/json' }) }, body: corpo && JSON.stringify(corpo) }); }
  catch { throw new Error('Sem conexão com o site. Confira a internet.'); }
  const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.erro || 'Algo deu errado. Tente de novo.'); return j;
}
/* aparência */
const padrao = { tema: 'dark', fs: '1rem', lh: '1.6', ls: '0em', ws: '0em', contraste: false, calmo: false };
const salvo = guarda.ler('aparencia', {});
export const ap = { ...padrao };
for (const [k, valores] of Object.entries({tema:['dark','light'], fs:['1rem','1.2rem','1.45rem','2rem'], lh:['1.6','2','2.4'], ls:['0em','.06em','.12em'], ws:['0em','.16em','.25em']})) {
  if (valores.includes(salvo?.[k])) ap[k] = salvo[k];
}
for (const k of ['contraste','calmo']) ap[k] = salvo?.[k] === true;
export function aparencia() { const r = document.documentElement; r.dataset.bsTheme = ap.contraste ? 'dark' : ap.tema; r.toggleAttribute('data-contraste', ap.contraste); r.toggleAttribute('data-calmo', ap.calmo); for (const k of ['fs', 'lh', 'ls','ws']) r.style.setProperty('--' + k, ap[k]); guarda.por('aparencia', ap); }
aparencia();
// Recriações de UI não devem descartar foco nem a seleção do campo.
export function lembrarFoco(container) {
  const antes = document.activeElement;
  if (!antes || !container.contains(antes)) return () => {};
  const dados = Object.entries(antes.dataset || {});
  const id = antes.id;
  const selecao = typeof antes.selectionStart === 'number' ? [antes.selectionStart, antes.selectionEnd] : null;
  return (alternativa) => {
    // Não roubar foco de outro controle caso o usuário já tenha mudado.
    if (document.activeElement !== document.body && document.activeElement !== antes && document.activeElement?.isConnected) return;
    let alvo = id ? document.getElementById(id) : dados.length ? [...container.querySelectorAll('button')].find(b => dados.every(([k,v]) => b.dataset[k] === v)) : null;
    if (!alvo || alvo.disabled) alvo = alternativa && container.querySelector(alternativa);
    if (alvo && !alvo.disabled) { alvo.focus({preventScroll:true}); if(selecao && typeof alvo.setSelectionRange === 'function') alvo.setSelectionRange(...selecao); }
  };
}
export function anunciar(texto) { const l = $('estadoA11y'); if (l) { l.textContent = ''; requestAnimationFrame(() => { l.textContent = texto; }); } }
/* voz do navegador: fala uma lista de [id do elemento, texto] */
let vez = 0;
export function calar() { vez++; try { speechSynthesis.cancel(); } catch {} document.querySelectorAll('.falando').forEach(x => x.classList.remove('falando')); }
export async function falar(itens, vel = .9) {
  calar(); const k = vez;
  for (const [id, t] of typeof itens === 'string' ? [[null, itens]] : itens) {
    if (k !== vez) return false;
    const ok = await new Promise(fim => { if (!window.speechSynthesis) return fim(false); const u = new SpeechSynthesisUtterance(t), x = id && $(id), v = speechSynthesis.getVoices().find(v => /^pt.BR/i.test(v.lang)); u.lang = 'pt-BR'; u.rate = vel; if (v) u.voice = v; u.onstart = () => x?.classList.add('falando'); u.onend = () => { x?.classList.remove('falando'); fim(true); }; u.onerror = () => { x?.classList.remove('falando'); fim(false); }; speechSynthesis.speak(u); });
    if (!ok) { anunciar('Não foi possível reproduzir a voz. O texto continua disponível para leitura.'); return false; }
  }
  return k === vez;
}
/* imagens e texto */
export const pic = f => f?.img ? `<span class="pic img"><img src="/imagens/${e(f.img)}" alt="" data-icone="${e(f.icone)}"></span>` : `<span class="pic">${ic(f?.icone || 'star')}</span>`;
document.addEventListener('error', ev => { const t = ev.target; if (t.dataset?.icone) { t.parentNode.classList.remove('img'); t.outerHTML = ic(t.dataset.icone); } }, true);
const FORTE = /R\$ ?[\d.,]*\d|\d{1,2}\/\d{1,2}(?:\/\d{2,4})?|\d{1,2}º? de (?:janeiro|fevereiro|março|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro)(?: de \d{4})?|\d{1,2}h(?:\d{2})?(?!\p{L})|\d{1,2}:\d{2}|(?:segunda|terça|quarta|quinta|sexta)-feira/giu;
export const forte = s => e(s).replace(FORTE, '<b>$&</b>');
export const real = t => t ? `<div class="real" id="real">${ic('house')}<span><b>Na vida real</b>${forte(t)}</span></div>` : '';
export const CREDITO = '<p class="suave tw:text-sm tw:mt-4 tw:mb-0">Imagens: Sergio Palao, <a href="https://arasaac.org" target="_blank" rel="noopener">ARASAAC</a>, Governo de Aragão (Espanha), CC BY-NC-SA, uso sem fins comerciais.</p>';
export const falaDaCena = (h, i, comeco) => [...(comeco ? [[null, h.titulo]] : []), ['narra', h.cenas[i].narracao], ...(h.cenas[i].real ? [['real', 'Na vida real: ' + h.cenas[i].real]] : [])];
/* Cinema: modo manual por padrão; reprodução automática somente por escolha explícita. */
export function cinema(caixa, h, aoFechar) {
  if (!h.cenas?.length) return;
  let i = 0, tocando = false, ciclo = 0, fechado = false;
  const n = h.cenas.length, antes = document.activeElement, isolados = [];
  for (let no = caixa; no && no !== document.body; no = no.parentElement) {
    for (const irmao of no.parentElement.children) if (irmao !== no) { isolados.push([irmao, irmao.inert]); irmao.inert = true; }
  }
  const botao = (a, icone, nome, extra = '') => `<button class="btn btn-linha bola ${extra}" data-c="${a}" aria-label="${nome}" ${a === 'volta' && !i ? 'disabled' : ''}>${ic(icone)}</button>`;
  function desenha(foco = 'toca') {
    const c = h.cenas[i], fim = i === n - 1;
    caixa.innerHTML = `<div class="cine saida" role="dialog" aria-modal="true" aria-label="${e(h.titulo)}"><p class="suave" role="status">Cena ${i + 1} de ${n}</p><div class="figs">${(c.figs.length ? c.figs : [null]).map(pic).join('')}</div><p id="narra">${e(c.narracao)}</p>${real(c.real)}<div class="tw:flex tw:flex-wrap tw:justify-center tw:gap-3">${botao('volta','arrow-left','Cena anterior')}${botao('toca',tocando?'pause':'play',tocando?'Pausar reprodução':'Ouvir e avançar automaticamente','btn-verde')}${botao('vai',fim?'refresh-cw':'arrow-right',fim?'Rever história':'Próxima cena')}${botao('fecha','x','Fechar história')}</div><p class="suave">Use as setas para navegar. Escolha reproduzir para ouvir e avançar automaticamente.</p></div>`;
    (caixa.querySelector(`[data-c=${foco}]:not(:disabled)`) || caixa.querySelector('[data-c=toca]')).focus();
  }
  function parar(){ ciclo++; tocando = false; calar(); }
  async function reproduzir() {
    const k = ++ciclo; tocando = true; desenha();
    while (!fechado && tocando && k === ciclo) {
      if (!await falar(falaDaCena(h,i,i===0),.85) || k !== ciclo || fechado) break;
      if (i === n-1) break;
      await new Promise(r => setTimeout(r,800));
      if(k !== ciclo || fechado) return;
      i++; desenha();
    }
    if(k === ciclo && !fechado){ tocando=false; desenha(); }
  }
  const fecha = () => { if(fechado)return; fechado=true; parar(); caixa.innerHTML = ''; caixa.onclick = caixa.onkeydown = null; for (const [el,inert] of isolados) el.inert = inert; antes?.focus?.(); aoFechar?.(); };
  const mover = (k, foco) => { parar(); i=k; desenha(foco); };
  caixa.onclick = ev => { const a = ev.target.closest('[data-c]')?.dataset.c; if(a==='fecha') fecha(); else if(a==='volta' && i) mover(i-1,a); else if(a==='vai') mover(i===n-1?0:i+1,a); else if(a==='toca'){if(tocando){parar();desenha();}else reproduzir();} };
  caixa.onkeydown = ev => {
    if(ev.key==='Escape'){ev.preventDefault();ev.stopPropagation();fecha();}
    else if(ev.key==='ArrowRight' && i<n-1){ev.preventDefault();ev.stopPropagation();mover(i+1,'vai');}
    else if(ev.key==='ArrowLeft' && i){ev.preventDefault();ev.stopPropagation();mover(i-1,'volta');}
    else if(ev.key==='Tab'){const b=[...caixa.querySelectorAll('button:not(:disabled)')];if(ev.shiftKey && document.activeElement===b[0]){ev.preventDefault();b.at(-1).focus();}else if(!ev.shiftKey && document.activeElement===b.at(-1)){ev.preventDefault();b[0].focus();}}
  };
  desenha();
}

// Conteúdo editorial consultado, separado dos fatos da resposta.
export function fontesRag(r) {
  const passos=r?.agentes?.passos;
  const estados={'roteado':'Tarefa selecionada','entrada-reduzida':'Redução de identificadores aplicada','entrada-local':'Entrada local','orientacao-aplicada':'Orientação incluída no prompt','perfil-selecionado':'Perfil selecionado','consultado':'Diretrizes usadas no prompt','recuperado-sem-saida-ia':'Recuperação sem resposta de IA','nao-consultado':'Não consultado','modelo-local':'Modelo local','nao-avaliado':'Sem conferência de marcadores','marcadores-divergentes':'Divergência detectada','sem-divergencia-detectada':'Sem divergência numérica detectada'};
  const nomes={core:'Core',guardian:'Guardian',tea:'TEA',tdah:'TDAH',dislexia:'Dislexia',libras:'Libras',visual:'Visual',di:'DI',rag:'RAG',story:'Story'};
  const trilha=Array.isArray(passos) && passos.length ? `<details class="suave tw:text-sm tw:my-3"><summary>Agentes envolvidos</summary><ol>${passos.map(p=>`<li>${e(nomes[p.id]||p.id)}: ${e(estados[p.estado]||p.estado)}</li>`).join('')}</ol><p>Indicadores técnicos, não garantia de veracidade ou avaliação clínica.</p></details>` : '';
  if (!Array.isArray(r?.fontes) || !r.fontes.length) return trilha;
  return trilha + `<details class="suave tw:text-sm tw:my-3"><summary>Diretrizes consultadas</summary>
    <p>Estas regras orientam a escrita. Confira os fatos no texto original.</p>
    <ul>${r.fontes.map(f=>`<li><strong>${e(f.id)}</strong> · ${e(f.base)} · ${e(f.motor)}<br>${e(f.regra)}</li>`).join('')}</ul></details>`;
}
