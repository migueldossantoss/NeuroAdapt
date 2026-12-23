import { $, fontesRag, api, anunciar, lembrarFoco, ap, aparencia, calar, e, falar, forte, guarda, ic, pic } from './base.js';
import { aviso, fecharJanela, janela, ocupado, PERFIS, S } from './estado.js';
import { situarConversa } from './conversa.js';
import { mostrarCodigo } from './adaptar.js';
const titulo = (t, s) => `<h1 class="tw:text-2xl! tw:mb-1">${t}</h1><p class="suave">${s}</p>`, meio = h => `<div class="tw:max-w-5xl tw:mx-auto">${h}</div>`;
/* ---- conversar ---- */
export function telaConversar(t) {
  const chat = situarConversa(S);
  const pronto = !!chat.texto.trim();
  const falas = chat.falas;
  t.innerHTML = meio(`<section class="v8-chat" id="chat-raiz"><header class="v8-chat-head"><div><h1>NeuroAdapt AI</h1><p class="suave">Converse sobre seu texto de referência.</p></div><button type="button" class="btn btn-linha" id="chatNovo" ${chat.pendente || !falas.length ? 'disabled' : ''}>${ic('refresh-cw')}Nova conversa</button></header>
  <div class="v8-contexto"><span>${ic('file-text')}<strong>${pronto ? 'Texto de referência disponível' : 'Nenhum texto de referência'}</strong> · ${e(PERFIS[chat.perfil][0])}</span><button type="button" class="btn btn-linha" id="chatFonte">${pronto ? 'Editar texto' : 'Adicionar texto'}</button></div>
  <div class="painel v8-chat-painel"><div id="log" class="v8-log" role="log" aria-label="Conversa" aria-live="polite" aria-busy="${chat.pendente}">${falas.length ? falas.map((f,i) => `<article class="v8-msg ${f.quem==='user'?'v8-msg-eu':''}"><span class="v8-msg-avatar" aria-hidden="true">${ic(f.quem==='user'?'user-round':'brain-circuit')}</span><div class="fala ${f.quem==='user'?'eu':''}"><strong class="v8-msg-nome">${f.quem==='user'?'Você':'NeuroAdapt AI'}</strong><p>${e(f.texto)}</p>${fontesRag(f)}${f.quem==='assistant'?`<button type="button" class="btn btn-sm btn-linha" data-ouvir="${i}">${ic('volume-2')}Ouvir resposta</button>`:''}</div></article>`).join('') : `<div class="v8-chat-vazio">${ic('message-square')}<h2>Como posso ajudar?</h2><p>${pronto?'Escolha uma pergunta ou escreva a sua.':'Adicione primeiro um texto em Adaptar para começar.'}</p></div>`}${chat.pendente?'<p role="status">Aguardando resposta…</p>':''}</div>
  <div class="v8-sugestoes">${['O que é este texto?', 'O que eu preciso fazer?', 'Quando?'].map(q=>`<button type="button" class="btn btn-sm btn-linha" data-q="${q}" ${!pronto||chat.pendente?'disabled':''}>${q}</button>`).join('')}</div>
  <form id="fMsg" class="v8-compositor"><label for="msg">Sua pergunta</label><textarea class="form-control" id="msg" rows="2" maxlength="500" placeholder="Digite sua pergunta" autocomplete="off" ${!pronto||chat.pendente?'disabled':''}></textarea><div class="v8-compositor-acoes"><span id="chatContagem" class="suave">0 / 500</span><button type="submit" class="btn btn-verde" id="bMsg" ${!pronto||chat.pendente?'disabled':''}>${ic('send')}Enviar</button></div></form></div>
  <p class="suave v8-nota">O texto e as perguntas são enviados ao Groq somente após sua confirmação. A IA pode errar. O histórico fica apenas nesta sessão.</p></section>`);
  const log = $('log'), msg = $('msg');
  log.scrollTop = log.scrollHeight;
  msg.value = chat.rascunho;
  const contar = () => $('chatContagem').textContent = msg.value.length + ' / 500';
  contar(); msg.oninput = () => { chat.rascunho = msg.value; contar(); };
  $('chatFonte').onclick = () => dispatchEvent(new CustomEvent('ir',{detail:'adaptar'}));
  $('chatNovo').onclick = () => { if (chat.pendente) return; chat.falas = []; chat.rascunho = ''; calar(); telaConversar(t); $('msg').focus(); anunciar('Nova conversa iniciada.'); };
  t.querySelectorAll('[data-ouvir]').forEach(b => b.onclick = () => falar(falas[Number(b.dataset.ouvir)].texto));
  async function vai(q) {
    q=q.trim(); if (!q || q.length>500 || !pronto || chat.pendente) return;
    if (!confirm('Confirme que o texto e a pergunta não contêm dados pessoais ou sensíveis. Serão enviados à Groq.')) return;
    chat.pendente=true; chat.rascunho=''; chat.falas.push({quem:'user',texto:q});
    const payload={texto:chat.texto,perfil:chat.perfil,falas:chat.falas.slice(-9).map(({quem,texto})=>({quem,texto})),revisaoPrivacidade:true};
    telaConversar(t);
    try {
      const r=await api('POST','/conversar',payload);
      chat.falas.push({quem:'assistant',texto:r.texto.slice(0,2000),fontes:r.fontes,agentes:r.agentes});
      chat.falas=chat.falas.slice(-40);
    } catch(x) { chat.falas.pop(); chat.rascunho=q; if (S.chat===chat) aviso(x.message); }
    finally { chat.pendente=false; if (S.chat===chat && $('chat-raiz')) { telaConversar(t); $('msg').focus(); } }
  }
  $('fMsg').onsubmit=ev=>{ev.preventDefault();vai(msg.value);};
  t.querySelectorAll('[data-q]').forEach(b=>b.onclick=()=>vai(b.dataset.q));
}
/* ---- quadro ---- */
export function telaQuadro(t) {
  const restaurar = lembrarFoco(t);
  t.innerHTML = meio(`${titulo('Quadro', 'Use as setas para mover. O quadro permanece apenas enquanto esta página estiver aberta.')}<form class="input-group tw:mb-4" id="fCart"><input class="form-control" id="novo" maxlength="300" placeholder="Escreva uma tarefa" aria-label="Nova tarefa" autocomplete="off"><button class="btn btn-verde">Adicionar</button></form><div class="row g-3">${['A fazer', 'Fazendo', 'Feito'].map((n, c) => `<div class="col-md-4"><div class="painel tw:h-full"><h2 class="tw:text-lg!">${n} · ${S.quadro.filter(x => x.c === c).length}</h2>${S.quadro.map((x, i) => x.c === c ? `<div class="bloco"><p>${e(x.t)}</p><div class="tw:flex tw:gap-2 tw:mt-2">${c ? `<button class="btn btn-sm btn-linha" data-m="${i},-1" aria-label="Mover para a esquerda">${ic('arrow-left')}</button>` : ''}${c < 2 ? `<button class="btn btn-sm btn-linha" data-m="${i},1" aria-label="Mover para a direita">${ic('arrow-right')}</button>` : ''}<button class="btn btn-sm btn-linha" data-m="${i},0" aria-label="Apagar">${ic('trash')}</button></div></div>` : '').join('')}</div></div>`).join('')}</div>`);
  restaurar('#novo');
  $('fCart').onsubmit = ev => { ev.preventDefault(); const v = $('novo').value.trim(); if (v) { S.quadro.push({ t: v, c: 0 }); telaQuadro(t); $('novo').focus(); } };
  t.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { const [i, d] = b.dataset.m.split(',').map(Number); d ? S.quadro[i].c += d : S.quadro.splice(i, 1); telaQuadro(t); anunciar(d ? 'Tarefa movida.' : 'Tarefa apagada.'); });
}
/* ---- apresentação ---- */
export function telaApresentacao(t) {
  const restaurar = lembrarFoco(t);
  const l = S.h ? S.h.cenas.map(c => [c.narracao, c.figs[0]]) : S.r ? S.r.frases.map((s, i) => [s, S.figs?.[i]?.principais[0]]) : [['Adapte um texto primeiro.', null]], i = S.slide = Math.min(S.slide, l.length - 1);
  t.innerHTML = meio(`<div class="tw:flex tw:justify-between tw:gap-3"><div>${titulo('Apresentação', 'Uma ideia por tela. Use as setas do teclado.')}</div><button class="btn btn-linha tw:self-start" id="cheia">${ic('maximize')}Tela cheia</button></div><div class="painel palco" id="palco" tabindex="0" aria-label="Conteúdo da apresentação">${pic(l[i][1])}<p>${forte(l[i][0])}</p></div><div class="tw:flex tw:justify-center tw:items-center tw:gap-3 tw:mt-3"><button class="btn btn-linha" id="ant" ${i ? '' : 'disabled'}>Anterior</button><span class="mono">${i + 1} / ${l.length}</span><button class="btn btn-verde" id="prox" ${i < l.length - 1 ? '' : 'disabled'}>Próxima</button></div>`);
  restaurar('#palco');
  $('ant').onclick = () => { S.slide--; telaApresentacao(t); anunciar('Tela ' + (S.slide+1) + ' de ' + l.length); }; $('prox').onclick = () => { S.slide++; telaApresentacao(t); anunciar('Tela ' + (S.slide+1) + ' de ' + l.length); }; $('cheia').onclick = () => t.requestFullscreen?.().catch(() => {});
}
/* ---- histórias com código ---- */
export async function telaHistorias(t) {
  t.innerHTML = meio(titulo('Histórias com código', 'O aluno abre com o código, sem conta. Elas somem sozinhas no fim do prazo.') + '<div id="lh"><p>Carregando…</p></div>');
  try { const l = await api('GET', '/historias'); if (!$('lh')) return;
    $('lh').innerHTML = l.length ? `<div class="row g-3">${l.map((h, i) => `<div class="col-md-6"><div class="painel tw:h-full"><h2 class="tw:text-lg!">${e(h.titulo)}</h2><div class="mono tw:text-xl tw:font-bold">${e(h.codigo)}</div><p class="suave">${h.cenas} cenas · vale até ${new Date(h.expira).toLocaleDateString('pt-BR')}</p><div class="tw:flex tw:flex-wrap tw:gap-2"><a class="btn btn-linha" href="/historia#${e(h.codigo)}" target="_blank">Abrir</a><button class="btn btn-linha" data-c="${i}">Mostrar código</button><button class="btn btn-linha" data-x="${i}">${ic('trash')}Apagar</button></div></div></div>`).join('')}</div>` : '<div class="painel">Nenhuma história ainda. Conte uma em Adaptar e clique em Revisar e criar código.</div>';
    t.querySelectorAll('[data-c]').forEach(b => b.onclick = () => mostrarCodigo(l[b.dataset.c]));
    t.querySelectorAll('[data-x]').forEach(b => b.onclick = () => confirmar('Apagar esta história?', 'O código para de funcionar na hora.', async () => { await api('DELETE', '/historias/' + l[b.dataset.x].id); telaHistorias(t); }));
  } catch (x) { if ($('lh')) $('lh').innerHTML = `<div class="alert alert-warning">${e(x.message)}</div>`; }
}
export function confirmar(tit, txt, f, bt = 'Apagar') { janela(tit, `<p>${txt}</p><div class="tw:flex tw:gap-2"><button class="btn btn-danger" id="cSim">${bt}</button><button class="btn btn-linha" data-bs-dismiss="modal">Cancelar</button></div>`); $('cSim').onclick = () => ocupado($('cSim'), 'Aguarde…', async () => { await f(); fecharJanela(); }); }
/* ---- alunos ---- */
export function telaAlunos(t) {
  t.innerHTML = meio(`<div class="tw:flex tw:flex-wrap tw:justify-between tw:gap-3"><div>${titulo('Alunos', 'Guarde o jeito de cada um para não preencher toda vez. Só você vê.')}</div><button class="btn btn-verde tw:self-start" data-n>${ic('plus')}Novo aluno</button></div><div class="row g-3">${S.alunos.map((a, i) => `<div class="col-md-6 col-xl-4"><div class="painel tw:h-full"><h2 class="tw:text-lg!">${e(a.apelido)}</h2><p>${PERFIS[a.perfil][0]} · ${a.verbal ? 'verbal' : 'não verbal'} · ${a.le ? 'sabe ler' : 'não sabe ler'}</p><p class="suave">Hiperfoco: ${e(a.foco || 'não informado')}</p><div class="tw:flex tw:gap-2"><button class="btn btn-linha" data-e="${i}">Editar</button><button class="btn btn-linha" data-x="${i}">${ic('trash')}Apagar</button></div></div></div>`).join('') || '<div class="col-12"><div class="painel">Nenhum aluno ainda.</div></div>'}</div>`);
  t.querySelector('[data-n]').onclick = () => formAluno(t); t.querySelectorAll('[data-e]').forEach(b => b.onclick = () => formAluno(t, S.alunos[b.dataset.e]));
  t.querySelectorAll('[data-x]').forEach(b => b.onclick = () => { const a = S.alunos[b.dataset.x]; confirmar('Apagar este perfil?', `O perfil de ${e(a.apelido)} será apagado de vez.`, async () => { await api('DELETE', '/perfis/' + a.id); S.alunos = S.alunos.filter(x => x !== a); if (S.aluno === a.id) S.aluno = ''; telaAlunos(t); }); });
}
function formAluno(t, a) {
  const v = a || { apelido: '', foco: '', personagem: true, verbal: true, le: true, perfil: 'tea' }, op = (n, x, ops) => ops.map(([k, r]) => `<option value="${k}" ${String(x) === k ? 'selected' : ''}>${r}</option>`).join('');
  janela(a ? 'Editar aluno' : 'Novo aluno', `<form id="fAl" class="row g-3"><div class="col-sm-6"><label class="form-label" for="aAp">Apelido</label><input class="form-control" id="aAp" maxlength="40" required value="${e(v.apelido)}" autocomplete="off"><div class="form-text suave">Não use o nome completo.</div></div><div class="col-sm-6"><label class="form-label" for="aPe">Perfil</label><select class="form-select" id="aPe">${op('', v.perfil, Object.entries(PERFIS).map(([k, p]) => [k, p[0] + ', ' + p[1]]))}</select></div><div class="col-sm-8"><label class="form-label" for="aFo">Hiperfoco</label><input class="form-control" id="aFo" maxlength="80" value="${e(v.foco)}" autocomplete="off"></div><div class="col-sm-4"><label class="form-label" for="aTi">Tipo</label><select class="form-select" id="aTi">${op('', v.personagem, [['true', 'Personagem'], ['false', 'Assunto']])}</select></div><div class="col-sm-6"><label class="form-label" for="aVe">Fala</label><select class="form-select" id="aVe">${op('', v.verbal, [['true', 'Verbal'], ['false', 'Não verbal']])}</select></div><div class="col-sm-6"><label class="form-label" for="aLe">Leitura</label><select class="form-select" id="aLe">${op('', v.le, [['true', 'Sabe ler'], ['false', 'Não sabe ler']])}</select></div><div class="col-12"><div class="form-check"><input class="form-check-input tw:mr-2" type="checkbox" id="aOk" required><label class="form-check-label" for="aOk">Declaro que sou responsável legal ou possuo autorização documentada dele para guardar este perfil exclusivamente para apoio educacional. Posso revogar a autorização apagando o perfil.</label></div></div><div class="col-12"><button class="btn btn-verde btn-lg w-100" id="aBt">Salvar</button></div></form>`);
  $('fAl').onsubmit = ev => { ev.preventDefault(); ocupado($('aBt'), 'Salvando…', async () => { const d = await api(a ? 'PUT' : 'POST', '/perfis' + (a ? '/' + a.id : ''), { apelido: $('aAp').value, perfil: $('aPe').value, foco: $('aFo').value, personagem: $('aTi').value === 'true', verbal: $('aVe').value === 'true', le: $('aLe').value === 'true', autorizado: $('aOk').checked, autorizacaoVersao: '2026-12-22' }); a ? Object.assign(a, d) : S.alunos.push(d); fecharJanela(); telaAlunos(t); }); };
}
/* ---- câmera Libras ---- */
let visitaLibras = 0;
const L = { modo: 'letras', texto: '', op: [], c: 0, sinais: {}, ligada: false, conta: '', pronto: false, frase: 'Olá! Eu uso Libras.' };
export function telaLibras(t) {
  const visita = ++visitaLibras;
  t.innerHTML = meio(`${titulo('Câmera Libras', 'O computador vê a sua mão e escreve a letra ou o sinal.')}<div class="row g-3"><div class="col-lg-7"><div class="tela"><video id="video" muted playsinline></video><canvas id="pontos"></canvas></div><div class="tw:text-center tw:text-4xl tw:font-bold tw:min-h-12" id="lConta" role="status" aria-live="polite"></div><button class="btn btn-verde" id="lCam">${ic('camera')}Ligar câmera</button><p class="suave tw:mt-3">A imagem é analisada no navegador. Ela não é gravada nem enviada. O site pode errar e não substitui um intérprete.</p></div><div class="col-lg-5"><div class="painel" id="lDir"></div></div></div>`);
  $('lCam').onclick = async () => { if (L.ligada) { Visao.desligar(); L.ligada = false; $('lCam').innerHTML = ic('camera') + 'Ligar câmera'; return; } await ocupado($('lCam'), 'Abrindo a câmera…', async () => { const r = await Visao.ligar(); if (visita !== visitaLibras) return; if (r === 'ok') { L.ligada = true; Visao.modo(L.modo); } else if (r) aviso(r); }); if (visita === visitaLibras && $('lCam')) $('lCam').innerHTML = ic('camera') + (L.ligada ? 'Desligar câmera' : 'Ligar câmera'); };
  L.pronto = !S.conta; Visao.trocar({});
  if (S.conta) { const conta = S.conta; api('GET', '/sinais').then(r => { if (visita === visitaLibras && S.conta === conta && $('lCam')) { Visao.trocar(r.sinais); L.pronto = true; } }).catch(x => aviso('Não foi possível carregar seus sinais; volte à área para tentar novamente.')); }
  painel();
}
export function desligar() { visitaLibras++; window.Visao?.desligar(); L.pronto = false; L.ligada = false; L.conta = ''; if ($('lCam')) { $('lCam').innerHTML = ic('camera') + 'Ligar câmera'; $('lConta').textContent = ''; } }
const soma = x => { L.texto = (L.texto + x).slice(-300); painel(); };
function opcoes() { const o = $('lOp'); if (!o) return; const letra = L.modo === 'letras'; o.innerHTML = L.op.length ? `<p class="suave tw:mb-2">${letra ? `Parece com (certeza ${L.c}%). Toque para escolher:` : 'Pode ser um destes:'}</p><div class="tw:flex tw:flex-wrap tw:gap-2">${L.op.flatMap(x => letra ? x.split('/') : [x]).map(x => `<button class="btn btn-linha tw:text-xl!" data-op="${e(x)}">${e(x)}</button>`).join('')}</div>` : `<p class="suave tw:mb-0">${letra ? 'Mostre uma letra e segure por um segundo.' : 'Clique em Reconhecer e faça o sinal.'}</p>`; }
function painel() {
  const d = $('lDir'); if (!d) return; const restaurar = lembrarFoco(d), v = L.texto.trim() ? '' : 'disabled';
  d.innerHTML = `<div class="pilulas tw:mb-3" role="group" aria-label="Modo da câmera">${[['letras', 'Letras'], ['sinais', 'Sinais'], ['frases', 'Mostrar frases']].map(([k, n]) => `<button data-lm="${k}" aria-pressed="${k === L.modo}">${n}</button>`).join('')}</div>` + (L.modo === 'frases' ? `<div class="grande">${e(L.frase)}</div><form class="input-group tw:my-3" id="lF"><input class="form-control" id="lFr" maxlength="200" placeholder="Escreva uma frase" aria-label="Frase"><button class="btn btn-verde">Mostrar</button></form><div class="tw:flex tw:flex-wrap tw:gap-2">${['Olá! Eu uso Libras.', 'Pode escrever, por favor?', 'Preciso de um intérprete.', 'Não entendi.', 'Obrigado!'].map(s => `<button class="btn btn-sm btn-linha" data-fr="${s}">${s}</button>`).join('')}</div>`
    : `<div class="grande">${e(L.texto) || '&nbsp;'}</div><div class="tw:flex tw:flex-wrap tw:gap-2 tw:my-3"><button class="btn btn-linha" data-t="espaco" ${v}>Espaço</button><button class="btn btn-linha" data-t="apaga" ${v}>Apagar</button><button class="btn btn-linha" data-t="limpa" ${v}>Limpar</button><button class="btn btn-linha" data-t="fala" ${v}>${ic('volume-2')}Falar</button><button class="btn btn-verde" data-t="usa" ${v}>Usar como texto</button></div><div id="lOp"></div>` + (L.modo === 'letras' ? '<p class="suave tw:mt-3 tw:mb-0">Reconhece A, B, C, D, E, F, G, I, L, M, N, O, P, Q, R, S, T, U, V e W. As letras H, J, K, X, Y e Z têm movimento: ensine em Sinais.</p>'
    : `<button class="btn btn-verde tw:mt-3" data-t="reconhece">${ic('hand')}Reconhecer um sinal</button><div class="bloco tw:mt-3"><h4>Ensinar um sinal</h4><p class="suave tw:text-sm">Grave de 3 a 5 exemplos, de preferência com um professor de Libras ou uma pessoa surda.${S.conta ? ' Fica guardado na sua conta.' : ''}</p><form class="input-group tw:my-2" id="lE"><input class="form-control" id="lNome" maxlength="40" placeholder="água" aria-label="Nome do sinal" value="${e(L.nome || '')}"><button class="btn btn-verde">Gravar exemplo</button></form><div class="tw:flex tw:flex-wrap tw:gap-2">${Object.entries(L.sinais).map(([n, q]) => `<button class="btn btn-sm btn-linha" data-ap="${e(n)}" aria-label="Apagar o sinal ${e(n)}">${ic('trash')}${e(n)} · ${q}</button>`).join('') || '<span class="suave tw:text-sm">Nenhum sinal ensinado.</span>'}</div></div>`));
  opcoes(); restaurar('[data-lm][aria-pressed=true]'); const precisa = f => !L.pronto ? aviso('Aguarde o carregamento dos sinais.') : L.ligada ? f() : aviso('Ligue a câmera primeiro.');
  if ($('lE')) $('lE').onsubmit = ev => { ev.preventDefault(); L.nome = $('lNome').value.trim(); L.nome ? precisa(() => Visao.ensinar(L.nome)) : aviso('Escreva o nome do sinal.'); };
  if ($('lF')) $('lF').onsubmit = ev => { ev.preventDefault(); if ($('lFr').value.trim()) { L.frase = $('lFr').value.trim(); painel(); } };
  d.onclick = ev => { const b = ev.target.closest('button'); if (!b) return; const x = b.dataset;
    if (x.lm) { L.modo = x.lm; L.op = []; Visao.modo(x.lm); painel(); } else if (x.op) soma(x.op + (L.modo === 'sinais' ? ' ' : '')); else if (x.fr) { L.frase = x.fr; painel(); } else if (x.ap && L.pronto) { Visao.apagar(x.ap); salvarSinais(); }
    else if (x.t === 'espaco') soma(' '); else if (x.t === 'apaga') { L.texto = L.texto.slice(0, -1); painel(); } else if (x.t === 'limpa') { L.texto = ''; painel(); } else if (x.t === 'fala') falar(L.texto); else if (x.t === 'usa') { S.texto = L.texto.trim(); S.r = S.h = S.figs = null; dispatchEvent(new CustomEvent('ir', { detail: 'adaptar' })); } else if (x.t === 'reconhece') Object.keys(L.sinais).length ? precisa(() => Visao.reconhecer()) : aviso('Ensine pelo menos um sinal primeiro.'); };
}
const salvarSinais = () => { if (S.conta && L.pronto) api('PUT', '/sinais', { sinais: Visao.dados() }).catch(x => aviso(x.message)); };
addEventListener('libras', ({ detail: d }) => {
  if (d.t === 'ops') { L.op = d.v; L.c = d.c; opcoes(); } else if (d.t === 'letra') soma(d.v[0]);
  else if (d.t === 'sinal') { if (d.certo) { soma((L.texto && !L.texto.endsWith(' ') ? ' ' : '') + d.v[0] + ' '); aviso('Reconheci: ' + d.v[0]); L.op = []; } else { L.op = d.v; aviso('Não tenho certeza. Escolha uma opção ou faça de novo.'); } opcoes(); }
  else if (d.t === 'conta') { if ($('lConta')) $('lConta').textContent = d.v; } else if (d.t === 'sinais') { L.sinais = d.v; if (L.modo === 'sinais') painel(); } else if (d.t === 'gravou') { aviso(`Exemplo ${d.n} de "${d.v}" gravado.`); salvarSinais(); } else if (d.t === 'erro') aviso(d.m);
});
/* ---- conta e acessibilidade ---- */
export function telaConta() {
  const c = S.conta; if (!c) return;
  const nome=c.nome?.trim() || 'Minha conta', iniciais=nome.split(/\s+/).slice(0,2).map(p=>p[0]).join('').toUpperCase();
  const foto=typeof c.foto==='string' && /^https:\/\/lh3\.googleusercontent\.com\/a-?\/[A-Za-z0-9_=-]+$/.test(c.foto) ? c.foto : '';
  janela('Minha conta', `<div class="v8-profile"><div class="v8-profile-head"><span class="avatar-conta v8-profile-avatar" aria-hidden="true"><span>${e(iniciais)}</span>${foto?`<img id="kFoto" src="${e(foto)}" alt="" referrerpolicy="no-referrer" width="72" height="72">`:''}</span><div><h3>${e(nome)}</h3><p class="suave">${e(c.email)}</p><span>${c.papel==='apoio'?'Professor de apoio':'Responsável'}</span></div></div>
  <section class="v8-profile-section"><h3>Preferências</h3><p>Perfil de aprendizagem selecionado: <strong>${e(PERFIS[S.perfil][0])}</strong>. Mude o perfil pelo menu lateral.</p><button class="btn btn-linha" id="kAcess">${ic('person-standing')}Acessibilidade e leitura</button></section>
  <section class="v8-profile-section"><h3>Privacidade e dados</h3><div class="v8-profile-actions"><a class="btn btn-linha" href="/api/meus-dados" download>${ic('download')}Baixar meus dados</a><a class="btn btn-linha" href="/privacidade">${ic('shield')}Política de privacidade</a></div></section>
  <section class="v8-profile-section"><h3>Conta</h3><div class="v8-profile-actions"><button class="btn btn-linha" id="kSair">${ic('log-out')}Sair</button><button class="btn btn-outline-danger" id="kFim">Apagar a conta e todos os dados</button></div></section></div>`);
  const img=$('kFoto'); if(img){img.onerror=()=>img.remove();if(img.complete&&!img.naturalWidth)img.remove();}
  $('kAcess').onclick=telaAcess;
  const fim = () => { calar(); window.Visao?.trocar({}); guarda.limpar(); location.href = '/'; };
  $('kSair').onclick = () => ocupado($('kSair'), 'Saindo…', async () => { await api('POST', '/sair'); fim(); });
  $('kFim').onclick = () => confirmar('Apagar a conta?', 'Perfis de alunos, histórias com código e sinais ensinados serão apagados. Não dá para desfazer.', async () => { await api('DELETE', '/conta'); fim(); }, 'Apagar tudo');
}
export function telaAcess() {
  const s = (k, r, o) => `<div class="tw:mb-3"><label class="form-label" for="x${k}">${r}</label><select class="form-select" id="x${k}">${o.map(([v, n]) => `<option value="${v}" ${ap[k] === v ? 'selected' : ''}>${n}</option>`).join('')}</select></div>`;
  janela('Acessibilidade', s('fs', 'Tamanho da letra', [['1rem', 'Normal'], ['1.2rem', 'Grande'], ['1.45rem', 'Muito grande'], ['2rem', '200%']]) + s('lh', 'Espaço entre linhas', [['1.6', 'Normal'], ['2', 'Maior'], ['2.4', 'Bem maior']]) + s('ls', 'Espaço entre letras', [['0em', 'Normal'], ['.06em', 'Maior'], ['.12em', 'Bem maior']]) + s('ws', 'Espaço entre palavras', [['0em','Normal'],['.16em','Maior'],['.25em','Bem maior']]) + `<div class="form-check form-switch"><input class="form-check-input tw:mr-2" type="checkbox" role="switch" id="xct" ${ap.contraste ? 'checked' : ''}><label class="form-check-label" for="xct">Alto contraste</label></div><div class="form-check form-switch tw:mt-3"><input class="form-check-input tw:mr-2" type="checkbox" id="xcalmo" ${ap.calmo ? 'checked' : ''}><label class="form-check-label" for="xcalmo">Modo sensorial tranquilo (menos cores e movimento)</label></div><button class="btn btn-linha tw:mt-4" id="xreset">Restaurar padrões</button>`);
  for (const k of ['fs', 'lh', 'ls','ws']) $('x' + k).onchange = ev => { ap[k] = ev.target.value; aparencia(); }; $('xct').onchange = ev => { ap.contraste = ev.target.checked; aparencia(); };
  $('xcalmo').onchange = ev => { ap.calmo = ev.target.checked; aparencia(); };
  $('xreset').onclick = () => { Object.assign(ap,{fs:'1rem',lh:'1.6',ls:'0em',ws:'0em',contraste:false,calmo:false}); aparencia(); for(const k of ['fs','lh','ls','ws']) $('x'+k).value=ap[k]; $('xct').checked=false; $('xcalmo').checked=false; anunciar('Preferências restauradas.'); };
}
