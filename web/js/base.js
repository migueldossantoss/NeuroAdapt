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
export const ap = guarda.ler('aparencia', { tema: 'dark', fs: '1rem', lh: '1.6', ls: '0em', contraste: false });
export function aparencia() { const r = document.documentElement; r.dataset.bsTheme = ap.contraste ? 'dark' : ap.tema; r.toggleAttribute('data-contraste', ap.contraste); for (const k of ['fs', 'lh', 'ls']) r.style.setProperty('--' + k, ap[k]); guarda.por('aparencia', ap); }
aparencia();
/* voz do navegador: fala uma lista de [id do elemento, texto] */
let vez = 0;
export function calar() { vez++; try { speechSynthesis.cancel(); } catch {} document.querySelectorAll('.falando').forEach(x => x.classList.remove('falando')); }
export async function falar(itens, vel = .9) {
  calar(); const k = vez;
  for (const [id, t] of typeof itens === 'string' ? [[null, itens]] : itens) {
    if (k !== vez) return false;
    const ok = await new Promise(fim => { if (!window.speechSynthesis) return fim(false); const u = new SpeechSynthesisUtterance(t), x = id && $(id), v = speechSynthesis.getVoices().find(v => /^pt.BR/i.test(v.lang)); u.lang = 'pt-BR'; u.rate = vel; if (v) u.voice = v; u.onstart = () => x?.classList.add('falando'); u.onend = () => { x?.classList.remove('falando'); fim(true); }; u.onerror = () => { x?.classList.remove('falando'); fim(false); }; speechSynthesis.speak(u); });
    if (!ok) return false;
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
/* cinema: tela cheia que passa sozinha quando a narração termina */
export function cinema(caixa, h, aoFechar) {
  let i = 0, tocando = true; const n = h.cenas.length, antes = document.activeElement;
  const botao = (a, icone, nome, extra = '') => `<button class="btn btn-linha bola ${extra}" data-c="${a}" aria-label="${nome}" ${a === 'volta' && !i ? 'disabled' : ''}>${ic(icone)}</button>`;
  function desenha() { const c = h.cenas[i], fim = i === n - 1;
    caixa.innerHTML = `<div class="cine" role="dialog" aria-modal="true" aria-label="${e(h.titulo)}"><div class="bolas" role="img" aria-label="Cena ${i + 1} de ${n}">${h.cenas.map((_, k) => `<i class="${k <= i ? 'on' : ''}"></i>`).join('')}</div><div class="figs">${(c.figs.length ? c.figs : [null]).map(pic).join('')}</div><p id="narra">${e(c.narracao)}</p>${real(c.real)}<div class="tw:flex tw:gap-3">${botao('volta', 'arrow-left', 'Voltar')}${botao('toca', tocando ? 'pause' : 'play', tocando ? 'Parar' : 'Tocar', 'btn-verde')}${botao('vai', fim ? 'refresh-cw' : 'arrow-right', fim ? 'Ver de novo' : 'Próxima')}${botao('fecha', 'x', 'Fechar')}</div></div>`; }
  async function cena(k, foco = 'toca') { i = k; tocando = true; desenha(); caixa.querySelector(`[data-c=${foco}]:not(:disabled)`)?.focus(); if (!await falar(falaDaCena(h, i, i === 0), .85)) return; await new Promise(r => setTimeout(r, 800)); if (!tocando || i !== k || !caixa.firstChild) return; if (i < n - 1) cena(i + 1, foco); else { tocando = false; desenha(); } }
  const fecha = () => { tocando = false; calar(); caixa.innerHTML = ''; caixa.onclick = caixa.onkeydown = null; antes?.focus?.(); aoFechar?.(); };
  caixa.onclick = ev => { const a = ev.target.closest('[data-c]')?.dataset.c; if (a === 'fecha') fecha(); else if (a === 'volta') cena(i - 1, a); else if (a === 'vai') cena(i === n - 1 ? 0 : i + 1, a); else if (a === 'toca') { if (tocando) { tocando = false; calar(); desenha(); caixa.querySelector('[data-c=toca]').focus(); } else cena(i); } };
  caixa.onkeydown = ev => { if (ev.key === 'Escape') fecha(); else if (ev.key === 'ArrowRight' && i < n - 1) cena(i + 1, 'vai'); else if (ev.key === 'ArrowLeft' && i) cena(i - 1, 'volta'); };
  cena(0);
}
