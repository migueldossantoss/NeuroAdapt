// Login com o Google (OAuth 2.0 com PKCE) e sessões guardadas no banco.
import { createHash, timingSafeEqual } from 'node:crypto';
import { parseCookie, stringifySetCookie } from 'cookie';
import { Router } from 'express';
import { q, pool } from './banco.js';
import { chavesGoogle, validarToken } from './oidc.js';
import { abrir, fechar, indice, resumo, sorteio } from './cofre.js';
import { config } from './config.js';
import { fotoGoogle } from './foto-google.js';

const DURA = 12 * 3600, pre = config.https ? '__Host-' : '', SESSAO = pre + 'sessao', IDA = pre + 'ida';
export const VERSAO_AUTORIZACAO = '2026-12-22';
const PAPEIS = ['responsavel', 'apoio'];
const por = (res, nome, valor, maxAge) => res.append('Set-Cookie', stringifySetCookie({ name: nome, value: valor, httpOnly: true, secure: config.https, sameSite: 'lax', path: '/', maxAge }));
const ler = (req, nome) => parseCookie(req.headers.cookie || '')[nome] || '';
const igual = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && timingSafeEqual(x, y); };

export async function quem(req, _res, next) {
  req.conta = null; req.studio = false;
  const s = ler(req, SESSAO);
  if (s) {
    const [c] = await q('select c.id, c.papel, c.cifrado, c.google_hash from sessoes s join contas c on c.id = s.conta_id where s.hash = $1 and s.expira_em > now() and c.adulto_versao = $2', [resumo(s), VERSAO_AUTORIZACAO]);
    if (c) {
      req.conta = { id: c.id, papel: c.papel, ...abrir(c.cifrado, 'conta:' + c.id) };
      if (config.studioAtivo && Buffer.isBuffer(c.google_hash) && c.google_hash.length === 32) req.studio = timingSafeEqual(c.google_hash, indice('google',config.studioSub));
    }
  }
  next();
}
export const adulto = (req, res, next) => req.conta ? next() : res.status(401).json({ erro: 'Entre como responsável ou professor de apoio.' });

async function entrarNaConta(res, { sub, nome, email, papel, foto }) {
  const g = indice('google', sub);
  // O id é criado antes para a cifra ficar presa à conta certa.
  const c = await pool.connect();
  const s = sorteio(32);
  try {
    await c.query('begin');
    const {rows:[{id}]} = await c.query("insert into contas (google_hash, papel, cifrado, adulto_em, adulto_versao) values ($1,$2,''::bytea,now(),$3) on conflict (google_hash) do update set papel=excluded.papel, adulto_em=now(), adulto_versao=excluded.adulto_versao, ultimo_acesso=now() returning id", [g,papel,VERSAO_AUTORIZACAO]);
    await c.query('update contas set cifrado=$2 where id=$1',[id,fechar({nome:String(nome||'').slice(0,60),email:String(email||'').slice(0,200),foto:fotoGoogle(foto)},'conta:'+id)]);
    await c.query("insert into sessoes (hash,conta_id,expira_em) values ($1,$2,now()+$3*interval '1 second')",[resumo(s),id,DURA]);
    await c.query('commit');
  } catch (x) { await c.query('rollback'); throw x; } finally { c.release(); }
  por(res, SESSAO, s, DURA);
}

export async function sair(req, res) {
  const s = ler(req, SESSAO);
  if (s) await q('delete from sessoes where hash = $1', [resumo(s)]);
  por(res, SESSAO, '', 0);
}

export const entrada = Router();
entrada.use((_req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
const volta = (res, aviso) => res.redirect(303, '/?aviso=' + aviso);
const pedido = req => PAPEIS.includes(req.query.papel) ? req.query.papel : null;

entrada.get('/google', (req, res) => {
  const papel = pedido(req);
  if (!papel) return volta(res, 'papel');
  if (req.query.adulto !== '1') return volta(res, 'idade');
  if (req.query.versao !== VERSAO_AUTORIZACAO) return volta(res, 'versao');
  if (!config.temGoogle) return volta(res, 'sem-google');
  const estado = sorteio(24), nonce = sorteio(24), ver = sorteio(48);
  por(res, IDA, fechar({ estado, nonce, ver, papel, ate: Date.now() + 600_000 }, 'ida').toString('base64url'), 600);
  res.redirect(303, config.google.entrar + '?' + new URLSearchParams({
    client_id: config.google.id, redirect_uri: config.endereco + '/auth/google/callback', response_type: 'code', scope: 'openid email profile', state: estado, nonce, prompt: 'select_account',
    code_challenge: createHash('sha256').update(ver).digest('base64url'), code_challenge_method: 'S256' }));
});

entrada.get('/google/callback', async (req, res) => {
  let p; try { p = abrir(Buffer.from(ler(req, IDA), 'base64url'), 'ida'); } catch { return volta(res, 'expirou'); }
  por(res, IDA, '', 0);
  if (p.ate < Date.now() || !igual(p.estado, req.query.state || '')) return volta(res, 'expirou');
  if (typeof req.query.code !== 'string') return volta(res, 'cancelado');
  let d;
  let etapa = 'troca_token';
  try {
    const r = await fetch(config.google.token, { method: 'POST', redirect: 'error', signal: AbortSignal.timeout(15_000), body: new URLSearchParams({
      code: req.query.code, client_id: config.google.id, client_secret: config.google.segredo, redirect_uri: config.endereco + '/auth/google/callback', grant_type: 'authorization_code', code_verifier: p.ver }) });
    if (!r.ok) { console.error('login: token HTTP', r.status); return volta(res, 'google'); }
    const { id_token } = await r.json();
    etapa = 'chaves_google';
    const chaves = await chavesGoogle(config.googleJwks);
    etapa = 'identidade';
    d = validarToken(id_token, chaves, config.google.id, p.nonce);
  } catch { console.error('login: falha', etapa); return volta(res, 'google'); }
  try {
    await entrarNaConta(res, { sub: d.sub, nome: d.name || d.given_name, email: d.email, papel: p.papel, foto: d.picture });
  } catch (x) {
    const codigo = typeof x?.code === 'string' && /^[0-9A-Z]{5}$/.test(x.code) ? x.code : 'SEM_CODIGO';
    console.error('login: falha ao abrir sessão', codigo); return volta(res, 'banco');
  }
  res.redirect(303, '/app');
});

if (config.loginTeste) entrada.get('/teste', async (req, res) => {
  const papel = pedido(req); if (!papel || req.query.adulto !== '1') return volta(res, 'idade');
  const n = String(req.query.n || '1').slice(0, 10);
  await entrarNaConta(res, { sub: 'teste-' + n, nome: 'Teste ' + n, email: `teste${n}@exemplo.com`, papel });
  res.redirect(303, '/app');
});
