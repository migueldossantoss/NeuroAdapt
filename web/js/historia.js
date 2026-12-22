import { $, api, cinema, CREDITO, e, ic, pic, real } from './base.js';
async function abre() {
  const t = $('tela');
  try {
    const h = await api('POST', '/codigo', { codigo: decodeURIComponent(location.hash.slice(1)) }); document.title = h.titulo;
    t.innerHTML = `<h1 class="tw:mb-4">${e(h.titulo)}</h1><button class="btn btn-verde btn-lg w-100 tw:mb-6" id="ver">${ic('play')}Assistir à história</button><div class="tw:grid tw:gap-4">${h.cenas.map(c => `<div class="livro"><div class="figs">${(c.figs.length ? c.figs : [null]).map(pic).join('')}</div><p>${e(c.narracao)}</p>${real(c.real).replace('id="real"', '')}</div>`).join('')}</div>${CREDITO}<p class="tw:mt-4"><a href="/">Voltar</a></p><div id="cinema"></div>`;
    $('ver').onclick = () => cinema($('cinema'), h);
  } catch (x) { t.innerHTML = `<h1>Não abriu</h1><p>${e(x.message)}</p><a class="btn btn-verde" href="/">Voltar</a>`; }
}
addEventListener('hashchange', abre); abre();
