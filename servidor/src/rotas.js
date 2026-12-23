import { randomInt, randomUUID } from 'node:crypto';
import { Router } from 'express';
import { rateLimit, ipKeyGenerator } from 'express-rate-limit';
import { z } from 'zod';
import { q } from './banco.js';
import { abrir, fechar, indice } from './cofre.js';
import { config } from './config.js';
import { rotasStudio, listarStudio } from './studio.js';
import { portao } from './capacidade.js';
import { reservar } from './cotas.js';
import { adulto, sair, VERSAO_AUTORIZACAO } from './entrada.js';

export const api = Router();
const limite = (min, max, erro, chave) => rateLimit({ windowMs: min * 60_000, limit: max, standardHeaders: 'draft-8', legacyHeaders: false, message: { erro }, keyGenerator: chave || (r => ipKeyGenerator(r.ip)) });
// Uma escola inteira pode sair pelo mesmo endereço, por isso os limites por IP são folgados.
api.use(limite(1, 600, 'Muitos pedidos ao mesmo tempo. Espere um minuto.'));
const usoIa = async (req) => {
  // História pode chamar o provedor duas vezes; reserva conservadora.
  const custo = req.path === '/historia' ? 2 : 1;
  if (!await reservar('ia-conta', req.conta.id, 3600, config.iaPorHora, custo) ||
      !await reservar('ia-dia', 'global', 86400, config.iaPorDia, custo))
    throw Object.assign(Error('Limite de IA atingido. Tente mais tarde.'), { status: 429 });
};
const tentaCodigo = async (req,res,next) => {
  if (!await reservar('codigo',ipKeyGenerator(req.ip),600,80) || !await reservar('codigo-global','global',600,1000)) return res.status(429).json({erro:'Muitas tentativas de código.'});
  next();
};

const PERFIL = z.enum(['tea', 'tdah', 'dislexia', 'libras', 'visual', 'di']);
const texto = z.string().trim().min(1, 'Cole um texto.').max(6000, 'O texto passou de 6000 caracteres. Cole uma parte por vez.');
const foco = z.string().trim().min(1, 'Escreva o hiperfoco.').max(80);
const Adaptar = z.object({ texto, perfil: PERFIL.default('tea'), ia: z.boolean().default(false), revisaoPrivacidade: z.boolean().default(false) });
const Historia = Adaptar.extend({ foco, personagem: z.boolean().default(true), verbal: z.boolean().default(true), le: z.boolean().default(false) });
const Conversa = z.object({ revisaoPrivacidade: z.literal(true), texto, perfil: PERFIL.default('tea'), falas: z.array(z.object({ quem: z.enum(['user', 'assistant']), texto: z.string().max(2000) })).min(1).max(12) });
const Imagens = z.object({ cenas: z.array(z.object({ texto: z.string().max(2000), escolhidas: z.array(z.string().max(60)).max(4).default([]) })).max(80), fora: z.array(z.string().max(80)).max(4).default([]) });
const PerfilAluno = z.object({ apelido: z.string().trim().min(1, 'Escreva um apelido.').max(40), foco: z.string().trim().max(80).default(''), personagem: z.boolean().default(true), verbal: z.boolean().default(true), le: z.boolean().default(true), perfil: PERFIL, autorizado: z.literal(true, { error: 'Confirme a autorização do responsável legal.' }), autorizacaoVersao: z.literal(VERSAO_AUTORIZACAO) });
const figura = z.object({ palavra: z.string().max(60), img: z.string().regex(/^\d{1,9}\.png$/).nullable(), icone: z.string().regex(/^[a-z0-9-]{1,40}$/) });
const Guardada = z.object({ titulo: z.string().trim().min(1).max(160), ideia: z.string().max(400).default(''), dias: z.union([z.literal(1), z.literal(7), z.literal(30)]).default(7), revisada: z.literal(true, { error: 'Leia a história e confirme a revisão antes de criar o código.' }),
  cenas: z.array(z.object({ narracao: z.string().trim().min(1).max(600), real: z.string().max(600).default(''), figs: z.array(figura).max(3).default([]) })).min(1).max(40) });
const mao = z.array(z.number().min(-50).max(50)).length(62).nullable();
const Sinais = z.object({ sinais: z.record(z.string().min(1).max(40), z.array(z.array(z.tuple([mao, mao])).length(14)).min(1).max(8)).refine(s => Object.keys(s).length <= 60, 'São no máximo 60 sinais.') });
const Id = z.uuid();
const valida = (esquema, v) => { const r = esquema.safeParse(v); if (!r.success) throw Object.assign(new Error(r.error.issues[0].message), { status: 422 }); return r.data; };
const id = req => { const r = Id.safeParse(req.params.id); if (!r.success) throw Object.assign(new Error('Não encontrado.'), { status: 404 }); return r.data; };

export async function ia(caminho, corpo) {
  let r;
  try { r = await fetch(config.ia + caminho, { method: corpo ? 'POST' : 'GET', headers: { 'X-Segredo': config.segredoInterno, ...(corpo && { 'Content-Type': 'application/json' }) }, body: corpo && JSON.stringify(corpo), redirect: 'error', signal: AbortSignal.timeout(200_000) }); }
  catch { throw Object.assign(new Error('O serviço de adaptação não respondeu. Tente de novo em um minuto.'), { status: 503 }); }
  return r;
}
async function pedeIa(caminho, corpo) {
  const r = await ia(caminho, corpo), j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(j.erro || 'Não consegui adaptar este texto.'), { status: r.status === 503 ? 503 : 502 });
  return j;
}
// Autorizar e validar antes de ocupar vaga. Sobrecarga não consome cota.
const cloud = portao(config.concorrenciaIa), local = portao(config.concorrenciaLocal), imagens = portao(config.concorrenciaImagens);
const ilustracoes = portao(1);
export const capacidadeIa = () => ({ cloud: cloud.estado(), local: local.estado(), imagens: imagens.estado() });
const seIa = (req, res, next) => req.body?.ia === true ? adulto(req, res, () => req.body.revisaoPrivacidade === true ? next() : res.status(422).json({ erro: 'Confirme a revisão de privacidade.' })) : next();
const adaptarCom = (esquema, caminho) => async (req, res) => {
  const corpo = valida(esquema, req.body);
  const resultado = await (corpo.ia ? cloud : local).executar(async () => {
    if (corpo.ia) await usoIa(req);
    return pedeIa(caminho, corpo);
  });
  res.json(resultado);
};

api.get('/eu', (req, res) => res.json({ conta: req.conta && { nome: req.conta.nome, email: req.conta.email, papel: req.conta.papel }, google: config.temGoogle, teste: config.loginTeste, ilustracaoIa: config.nanoBanana, studio: req.studio === true }));
api.use('/studio', rotasStudio(pedeIa));
api.post('/sair', async (req, res) => { await sair(req, res); res.json({ ok: true }); });
api.post('/adaptar', seIa, adaptarCom(Adaptar, '/adaptar'));
api.post('/historia', seIa, adaptarCom(Historia, '/historia'));
api.post('/conversar', adulto, async (req, res) => {
  const corpo = valida(Conversa, req.body);
  res.json(await cloud.executar(async () => { await usoIa(req); return pedeIa('/conversar', corpo); }));
});
api.post('/imagens', async (req, res) => {
  const corpo = valida(Imagens, req.body);
  res.json(await imagens.executar(() => pedeIa('/imagens', corpo)));
});

const TemaImagem = z.enum(['escola','livro','mochila','relogio','agua','casa','natureza','ciencia','rotina']);
const Ilustracao = z.object({ conceito: TemaImagem, estilo: z.enum(['calmo','quadrinhos']), revisao: z.literal(true) }).strict();
const HistoriaRealista = z.object({ conceitos: z.array(TemaImagem).min(1).max(4), revisao: z.literal(true) }).strict();
const gerarImagem = (esquema, caminho) => async (req,res) => {
  if(!config.nanoBanana) return res.status(503).json({erro:'Geração de imagens não habilitada.'});
  const {revisao: _, ...corpo} = valida(esquema,req.body);
  res.json(await ilustracoes.executar(async () => {
    if (!await reservar('ilustracao-conta',req.conta.id,86400,2) || !await reservar('ilustracao-global','global',86400,5)) throw Object.assign(Error('Limite diário de imagens atingido.'),{status:429});
    return pedeIa(caminho,corpo);
  }));
};
api.post('/ilustracao-ia', adulto, gerarImagem(Ilustracao,'/ilustracao-ia'));
api.post('/historia-realista', adulto, gerarImagem(HistoriaRealista,'/historia-realista'));

/* ---- histórias com código ---- */
const CORES = ['AZUL', 'VERDE', 'ROSA', 'ROXO', 'LARANJA', 'BRANCO', 'CINZA', 'DOURADO'];
const COISAS = ['GATO', 'SOL', 'LUA', 'TREM', 'BOLA', 'PEIXE', 'LIVRO', 'NUVEM', 'FLOR', 'BARCO', 'PATO', 'ROBO', 'ILHA', 'URSO', 'PIPA', 'SAPO', 'MAR', 'VIOLA', 'LEAO', 'NAVIO'];
const novoCodigo = () => `${CORES[randomInt(CORES.length)]}-${COISAS[randomInt(COISAS.length)]}-${String(randomInt(10_000)).padStart(4, '0')}`;
const arruma = c => String(c).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 30);

api.post('/historias', adulto, async (req, res) => {
  const { dias, revisada: _, ...h } = valida(Guardada, req.body);
  const [{ n }] = await q('select count(*)::int n from historias where conta_id = $1 and expira_em > now()', [req.conta.id]);
  if (n >= 100) return res.status(409).json({ erro: 'Você já tem 100 histórias. Apague alguma antes.' });
  for (let t = 0; t < 5; t++) {
    const uid = randomUUID(), codigo = novoCodigo();
    const [r] = await q("insert into historias (id, conta_id, codigo_hash, cifrado, expira_em) values ($1, $2, $3, $4, now() + $5 * interval '1 day') on conflict (codigo_hash) do nothing returning expira_em", [uid, req.conta.id, indice('codigo', arruma(codigo)), fechar({ codigo, ...h }, 'historia:' + uid), dias]);
    if (r) return res.status(201).json({ id: uid, codigo, expira: r.expira_em });
  }
  res.status(503).json({ erro: 'Não consegui criar o código. Tente de novo.' });
});
api.get('/historias', adulto, async (req, res) => {
  const l = await q('select id, cifrado, expira_em from historias where conta_id = $1 and expira_em > now() order by criada_em desc', [req.conta.id]);
  res.json(l.map(h => { const d = abrir(h.cifrado, 'historia:' + h.id); return { id: h.id, codigo: d.codigo, titulo: d.titulo, cenas: d.cenas.length, expira: h.expira_em }; }));
});
api.delete('/historias/:id', adulto, async (req, res) => { const l = await q('delete from historias where id = $1 and conta_id = $2 returning id', [id(req), req.conta.id]); res.status(l.length ? 200 : 404).json(l.length ? { ok: true } : { erro: 'Não encontrado.' }); });
api.post('/codigo', tentaCodigo, async (req, res) => {
  const { codigo } = valida(z.object({ codigo: z.string().min(1).max(60) }), req.body);
  const [h] = await q('select id, cifrado from historias where codigo_hash = $1 and expira_em > now()', [indice('codigo', arruma(codigo))]);
  if (!h) return res.status(404).json({ erro: 'Não achei esse código. Confira com o professor.' });
  const { codigo: _, ...d } = abrir(h.cifrado, 'historia:' + h.id); res.json(d);
});

/* ---- perfis dos alunos ---- */
api.get('/perfis', adulto, async (req, res) => {
  const l = await q('select id, cifrado, autorizado_em from perfis where conta_id = $1 order by criado_em', [req.conta.id]);
  res.json(l.map(p => ({ id: p.id, autorizado_em: p.autorizado_em, ...abrir(p.cifrado, 'perfil:' + p.id) })));
});
api.post('/perfis', adulto, async (req, res) => {
  const { autorizado: _, autorizacaoVersao: versao, ...d } = valida(PerfilAluno, req.body), uid = randomUUID();
  const [{ n }] = await q('select count(*)::int n from perfis where conta_id = $1', [req.conta.id]);
  if (n >= 60) return res.status(409).json({ erro: 'São no máximo 60 perfis por conta.' });
  await q('insert into perfis (id, conta_id, cifrado, autorizado_em, autorizacao_versao) values ($1, $2, $3, now(), $4)', [uid, req.conta.id, fechar(d, 'perfil:' + uid), versao]);
  res.status(201).json({ id: uid, ...d });
});
api.put('/perfis/:id', adulto, async (req, res) => {
  const uid = id(req), { autorizado: _, autorizacaoVersao: versao, ...d } = valida(PerfilAluno, req.body);
  const l = await q('update perfis set cifrado = $3, autorizado_em = now(), autorizacao_versao = $4 where id = $1 and conta_id = $2 returning id', [uid, req.conta.id, fechar(d, 'perfil:' + uid), versao]);
  res.status(l.length ? 200 : 404).json(l.length ? { id: uid, ...d } : { erro: 'Não encontrado.' });
});
api.delete('/perfis/:id', adulto, async (req, res) => { const l = await q('delete from perfis where id = $1 and conta_id = $2 returning id', [id(req), req.conta.id]); res.status(l.length ? 200 : 404).json(l.length ? { ok: true } : { erro: 'Não encontrado.' }); });

/* ---- sinais de Libras ensinados: só pontos da mão, nunca imagem ---- */
api.get('/sinais', adulto, async (req, res) => { const [s] = await q('select cifrado from sinais where conta_id = $1', [req.conta.id]); res.json({ sinais: s ? abrir(s.cifrado, 'sinais:' + req.conta.id) : {} }); });
api.put('/sinais', adulto, async (req, res) => {
  const { sinais } = valida(Sinais, req.body);
  await q('insert into sinais (conta_id, cifrado) values ($1, $2) on conflict (conta_id) do update set cifrado = excluded.cifrado, atualizado_em = now()', [req.conta.id, fechar(sinais, 'sinais:' + req.conta.id)]);
  res.json({ ok: true });
});

/* ---- direitos sobre os dados ---- */
api.get('/meus-dados', adulto, async (req, res) => {
  const c = req.conta.id, abre = tipo => l => l.map(x => ({ ...x, cifrado: undefined, ...abrir(x.cifrado, `${tipo}:${x.id}`) }));
  const [s] = await q('select cifrado from sinais where conta_id = $1', [c]);
  res.attachment('meus-dados-neuroadapt.json').json({ conta: { nome: req.conta.nome, email: req.conta.email, papel: req.conta.papel },
    perfis: abre('perfil')(await q('select id, cifrado, autorizado_em, criado_em from perfis where conta_id = $1', [c])), historias: abre('historia')(await q('select id, cifrado, criada_em, expira_em from historias where conta_id = $1', [c])),
    sinais: s ? abrir(s.cifrado, 'sinais:' + c) : {}, experimentosStudio: await listarStudio(c) });
});
api.delete('/conta', adulto, async (req, res) => { await q('delete from contas where id = $1', [req.conta.id]); await sair(req, res); res.json({ ok: true }); });
