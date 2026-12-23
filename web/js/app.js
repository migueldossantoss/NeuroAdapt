import { $, api, ap, aparencia, calar, e, ic } from './base.js';
import { S, aviso, PERFIS } from './estado.js';
import { telaStudio } from './studio.js';
import { telaAdaptar, perfis, selecionarPerfil } from './adaptar.js';
import { desligar, telaAcess, telaAlunos, telaApresentacao, telaConta, telaConversar, telaHistorias, telaLibras, telaQuadro } from './areas.js';
const AREAS = [['adaptar', 'Adaptar', 'layout-dashboard', telaAdaptar], ['historias', 'Histórias', 'book-heart', telaHistorias, 1], ['alunos', 'Alunos', 'users', telaAlunos, 1], ['conversar', 'Conversar', 'message-square', telaConversar, 1], ['quadro', 'Quadro', 'square-kanban', telaQuadro], ['libras', 'Câmera Libras', 'camera', telaLibras], ['apresentacao', 'Apresentação', 'monitor', telaApresentacao], ['studio','AI Studio','brain-circuit',telaStudio,2]];
const vale = () => AREAS.filter(a => a[4] === 2 ? S.studio === true : !a[4] || S.conta); let area = '', navegacao = 0;
try { localStorage.removeItem('neuroadapt_sinais'); } catch {}
let moduloVisao;
function carregarVisao() {
  if (!moduloVisao) moduloVisao = import('./visao.js').catch(x => { moduloVisao = null; throw x; });
  return moduloVisao;
}
async function ir(k) { const vez = ++navegacao; const a = vale().find(x => x[0] === k) || AREAS[0]; calar(); if (area === 'libras') desligar(); area = a[0]; if (location.hash.slice(1) !== area) history.replaceState(null, '', '#' + area);
  $('areas').innerHTML = vale().map(([k, n, i]) => `<li class="nav-item"><button class="nav-link ${k === area ? 'active' : ''}" data-a="${k}" ${k === area ? 'aria-current="page"' : ''}>${ic(i)}${n}</button></li>`).join(''); const menu = $('menu');
  if (menu.classList.contains('show')) menu.addEventListener('hidden.bs.offcanvas', () => { if(vez === navegacao) requestAnimationFrame(() => $('tela').focus({preventScroll:true})); }, {once:true});
  if (menu.classList.contains('show')) bootstrap.Offcanvas.getInstance(menu)?.hide(); if (area === 'libras') {
    $('tela').textContent = 'Carregando a câmera Libras…';
    try { await carregarVisao(); } catch {
      if (vez === navegacao) { $('tela').textContent = 'Não foi possível carregar a câmera.'; aviso('Tente abrir a câmera novamente.'); }
      return;
    }
    if (vez !== navegacao) return;
  }
  a[3]($('tela')); if (vez === navegacao && vez > 1) $('tela').focus({preventScroll:true}); }
// O drawer móvel precisa fechar antes de abrir uma janela, evitando dois focos modais.
function depoisMenu(fn) {
  const menu = $('menu');
  if (!menu.classList.contains('show')) return fn();
  menu.addEventListener('hidden.bs.offcanvas', () => requestAnimationFrame(() => { $('abrirMenu').focus(); fn(); }), {once:true});
  bootstrap.Offcanvas.getInstance(menu)?.hide();
}
function acoes() {
  $('acoes').innerHTML = `<button class="nav-link" id="aTema" aria-label="Trocar o tema">${ic(ap.tema === 'dark' ? 'sun' : 'moon')}<span>${ap.tema === 'dark' ? 'Tema claro' : 'Tema escuro'}</span></button><button class="nav-link" id="aAc">${ic('person-standing')}<span>Acessibilidade</span></button>${S.conta ? `<button class="nav-link" id="aConta" aria-label="Minha conta">${ic('user')}<span>Minha conta <small class="d-block suave">${e(S.conta.nome.split(' ')[0])}</small></span></button>` : `<a class="nav-link" href="/">${ic('log-in')}<span>Entrar</span></a>`}<a class="nav-link" href="/privacidade">${ic('shield')}<span>Privacidade</span></a>`;
  $('aTema').onclick = () => { ap.tema = ap.tema === 'dark' ? 'light' : 'dark'; aparencia(); acoes(); $('aTema').focus(); };
  $('aAc').onclick = () => depoisMenu(telaAcess);
  if (S.conta) $('aConta').onclick = () => depoisMenu(telaConta);
}
$('menu').addEventListener('shown.bs.offcanvas', () => $('abrirMenu').setAttribute('aria-expanded','true'));
$('menu').addEventListener('hidden.bs.offcanvas', () => $('abrirMenu').setAttribute('aria-expanded','false'));
document.querySelector('.atalho').onclick = ev => { ev.preventDefault(); $('tela').focus(); $('tela').scrollIntoView({block:'start'}); };
$('areas').onclick = ev => { const b = ev.target.closest('[data-a]'); if (b) ir(b.dataset.a); };
addEventListener('ir', ev => ir(ev.detail)); addEventListener('hashchange', () => { if (location.hash.slice(1) !== area) ir(location.hash.slice(1)); });
addEventListener('keydown', ev => { if (area === 'apresentacao' && !/INPUT|TEXTAREA|SELECT/.test(ev.target.tagName) && !ev.target.isContentEditable && !$('janela').classList.contains('show') && !$('cinema').firstChild) { if (ev.key === 'ArrowRight') { ev.preventDefault(); $('prox')?.click(); } if (ev.key === 'ArrowLeft') { ev.preventDefault(); $('ant')?.click(); } } });
addEventListener('pagehide', () => { calar(); desligar(); });
try { const eu = await api('GET', '/eu'); S.conta = eu.conta; S.studio = eu.studio === true; S.ilustracaoIa = eu.ilustracaoIa === true; if (S.conta) S.alunos = await api('GET', '/perfis'); } catch (x) { aviso(x.message); }
$('perfis').onclick = async ev => {
  const b = ev.target.closest('[data-p]');
  if (!b || !Object.hasOwn(PERFIS,b.dataset.p)) return;
  const k = b.dataset.p;
  if (area !== 'adaptar') await ir('adaptar');
  else if ($('menu').classList.contains('show')) {
    depoisMenu(() => { selecionarPerfil(k); $('tela').focus({preventScroll:true}); });
    return;
  }
  selecionarPerfil(k);
};
acoes(); perfis(); ir(location.hash.slice(1));
