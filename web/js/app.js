import { $, api, ap, aparencia, calar, e, ic } from './base.js';
import { S, aviso } from './estado.js';
import { telaAdaptar } from './adaptar.js';
import { desligar, telaAcess, telaAlunos, telaApresentacao, telaConta, telaConversar, telaHistorias, telaLibras, telaQuadro } from './areas.js';
const AREAS = [['adaptar', 'Adaptar', 'layout-dashboard', telaAdaptar], ['historias', 'Histórias', 'book-heart', telaHistorias, 1], ['alunos', 'Alunos', 'users', telaAlunos, 1], ['conversar', 'Conversar', 'message-square', telaConversar, 1], ['quadro', 'Quadro', 'square-kanban', telaQuadro], ['libras', 'Câmera Libras', 'camera', telaLibras], ['apresentacao', 'Apresentação', 'monitor', telaApresentacao]];
const vale = () => AREAS.filter(a => !a[4] || S.conta); let area = '';
function ir(k) { const a = vale().find(x => x[0] === k) || AREAS[0]; calar(); if (area === 'libras') desligar(); area = a[0]; if (location.hash.slice(1) !== area) history.replaceState(null, '', '#' + area);
  $('areas').innerHTML = vale().map(([k, n, i]) => `<li class="nav-item"><button class="nav-link ${k === area ? 'active' : ''}" data-a="${k}" ${k === area ? 'aria-current="page"' : ''}>${ic(i)}${n}</button></li>`).join(''); bootstrap.Offcanvas.getInstance($('menu'))?.hide(); a[3]($('tela')); }
function acoes() { $('acoes').innerHTML = `<button class="btn btn-linha" id="aTema" aria-label="Trocar o tema">${ic(ap.tema === 'dark' ? 'moon' : 'sun')}</button><button class="btn btn-linha" id="aAc" aria-label="Acessibilidade">${ic('person-standing')}</button>${S.conta ? `<button class="btn btn-linha" id="aConta" aria-label="Minha conta">${ic('user')}<span class="d-none d-md-inline">${e(S.conta.nome.split(' ')[0])}</span></button>` : `<a class="btn btn-linha" href="/" aria-label="Entrada">${ic('log-in')}<span class="d-none d-md-inline">Entrada</span></a>`}<button class="btn btn-linha d-xl-none" data-bs-toggle="offcanvas" data-bs-target="#menu" aria-label="Abrir menu">${ic('menu')}</button>`;
  $('aTema').onclick = () => { ap.tema = ap.tema === 'dark' ? 'light' : 'dark'; aparencia(); acoes(); }; $('aAc').onclick = telaAcess; if (S.conta) $('aConta').onclick = telaConta; }
$('areas').onclick = ev => { const b = ev.target.closest('[data-a]'); if (b) ir(b.dataset.a); };
addEventListener('ir', ev => ir(ev.detail)); addEventListener('hashchange', () => { if (location.hash.slice(1) !== area) ir(location.hash.slice(1)); });
addEventListener('keydown', ev => { if (area === 'apresentacao' && !/INPUT|TEXTAREA/.test(ev.target.tagName)) { if (ev.key === 'ArrowRight') $('prox')?.click(); if (ev.key === 'ArrowLeft') $('ant')?.click(); } });
addEventListener('pagehide', () => { calar(); desligar(); });
try { S.conta = (await api('GET', '/eu')).conta; if (S.conta) S.alunos = await api('GET', '/perfis'); } catch (x) { aviso(x.message); }
acoes(); ir(location.hash.slice(1));
