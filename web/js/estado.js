import { guarda, $ } from './base.js';
export const PERFIS = { tea: ['TEA', 'Autismo', '#8b5cf6', 'Linguagem literal, sem metáforas nem ironias, passos objetivos.'], tdah: ['TDAH', 'Atenção', '#f59e0b', 'O mais importante primeiro e tarefas para marcar.'], dislexia: ['Dislexia', 'Leitura', '#10b981', 'Uma frase por bloco, letras e linhas mais espaçadas.'], libras: ['Libras', 'Surdez', '#22d3ee', 'Frases diretas e glosa aproximada.'], visual: ['Visual', 'Leitor de tela', '#f472b6', 'Texto linear com títulos, sem símbolos.'], di: ['DI', 'Leitura Fácil', '#fb923c', 'Frases curtas e uma imagem por ideia.'] };
export const MODELOS = {
  Consulta: 'Sua consulta foi agendada para 20 de janeiro de 2027, às 9h30. Chegue 15 minutos antes. Traga seu documento e a carteirinha. Se não puder vir, ligue para remarcar.',
  'Aviso da escola': 'Senhores responsáveis, a reunião de pais será realizada na quinta-feira, 11/02/2027, às 19h, no auditório. Solicitamos que tragam o caderno do aluno. Caso não possam comparecer, enviem um e-mail para a secretaria.',
  Ciências: 'A água do mar esquenta com o sol e vira vapor. O vapor sobe e forma as nuvens. Quando as nuvens ficam cheias, a água cai como chuva. A chuva volta para os rios e para o mar. Isso se chama ciclo da água.' };
try { localStorage.removeItem('na_quadro'); } catch {}
export const S = { conta: null, texto: '', perfil: 'tea', verbal: true, le: true, foco: '', personagem: true, ia: false, aluno: '', vista: 'adaptado', r: null, figs: null, h: null, passo: 0, feitos: new Set(), alunos: [], conversa: [], quadro: [], slide: 0 };
let t; export function aviso(m) { $('toast').firstElementChild.textContent = m; clearTimeout(t); bootstrap.Toast.getOrCreateInstance($('toast'), { delay: 4500 }).show(); }
export function janela(titulo, html) { $('jTitulo').textContent = titulo; $('jCorpo').innerHTML = html; const m = $('janela'), j = bootstrap.Modal.getOrCreateInstance(m); if (m.classList.contains('show')) m.focus(); else j.show(); return j; }
export const fecharJanela = () => bootstrap.Modal.getInstance($('janela'))?.hide();
// Enquanto um pedido roda, o botão fica travado e mostra o que está acontecendo.
export async function ocupado(b, texto, f) { const antes = b?.innerHTML; if (b) { b.disabled = true; b.innerHTML = `<span class="spinner-border spinner-border-sm" aria-hidden="true"></span> ${texto}`; } try { return await f(); } catch (x) { aviso(x.message); } finally { if (b?.isConnected) { b.disabled = false; b.innerHTML = antes; } } }
