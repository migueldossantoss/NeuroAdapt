// Login com o Google (OAuth 2.0 com PKCE) e sessões guardadas no banco.
import { createHash, timingSafeEqual } from 'node:crypto';
import { parseCookie, stringifySetCookie } from 'cookie';
import { Router } from 'express';
import { q } from './banco.js';
import { abrir, fechar, indice, resumo, sorteio } from './cofre.js';
import { config } from './config.js';

const DURA = 12 * 3600, pre = config.https ? '__Host-' : '', SESSAO = pre + 'sessao', IDA = pre + 'ida';
const PAPEIS = ['responsavel', 'apoio'];
const por = (res, nome, valor, maxAge) => res.append('Set-Cookie', stringifySetCookie({ name: nome, value: valor, httpOnly: true, secure: config.https, sameSite: 'lax', path: '/', maxAge }));
const ler = (req, nome) => parseCookie(req.headers.cookie || '')[nome] || '';
const igual = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && timingSafeEqual(x, y); };

export async function quem(req, _res, next) {
  req.conta = null;
  const s = ler(req, SESSAO);
  if (s) {
    const [c] = await q('select c.id, c.papel, c.cifrado from sessoes s join contas c on c.id = s.conta_id where s.hash = $1 and s.expira_em > now()', [resumo(s)]);
    if (c) req.conta = { id: c.id, papel: c.papel, ...abrir(c.cifrado, 'conta:' + c.id) };
  }
  next();
}
export const adulto = (req, res, next) => req.conta ? next() : res.status(401).json({ erro: 'Entre como responsável ou professor de apoio.' });

async function entrarNaConta(res, { sub, nome, email, papel }) {
  const g = indice('google', sub);
  // O id é criado antes para a cifra ficar presa à conta certa.
  const [{ id }] = await q("insert into contas (google_hash, papel, cifrado, adulto_em) values ($1, $2, ''::bytea, now()) on conflict (google_hash) do update set papel = excluded.papel, ultimo_acesso = now() returning id", [g, papel]);
  await q('update contas set cifrado = $2 where id = $1', [id, fechar({ nome: String(nome || '').slice(0, 60), email: String(email || '').slice(0, 200) }, 'conta:' + id)]);
  const s = sorteio(32);
  await q("insert into sessoes (hash, conta_id, expira_em) values ($1, $2, now() + $3 * interval '1 second')", [resumo(s), id, DURA]);
  por(res, SESSAO, s, DURA);
}

export async function sair(req, res) {
  const s = ler(req, SESSAO);
  if (s) await q('delete from sessoes where hash = $1', [resumo(s)]);
  por(res, SESSAO, '', 0);
}

export const entrada = Router();
const volta = (res, aviso) => res.redirect(303, '/?aviso=' + aviso);
const pedido = req => PAPEIS.includes(req.query.papel) ? req.query.papel : null;

entrada.get('/google', (req, res) => {
  const papel = pedido(req);
  if (!papel) return volta(res, 'papel');
  if (req.query.adulto !== '1') return volta(res, 'idade');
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
  try {
    const r = await fetch(config.google.token, { method: 'POST', signal: AbortSignal.timeout(15_000), body: new URLSearchParams({
      code: req.query.code, client_id: config.google.id, client_secret: config.google.segredo, redirect_uri: config.endereco + '/auth/google/callback', grant_type: 'authorization_code', code_verifier: p.ver }) });
    // O id_token vem direto do Google por HTTPS; conferimos emissor, destino, validade, nonce e e-mail verificado.
    const d = JSON.parse(Buffer.from((await r.json()).id_token.split('.')[1], 'base64url').toString('utf8'));
    if (!r.ok || !['https://accounts.google.com', 'accounts.google.com'].includes(d.iss) || d.aud !== config.google.id || d.exp * 1000 < Date.now() || !igual(d.nonce, p.nonce) || d.email_verified !== true || !d.sub) throw new Error('identidade recusada');
    await entrarNaConta(res, { sub: d.sub, nome: d.given_name || d.name, email: d.email, papel: p.papel });
  } catch (x) { console.error('login:', x.message); return volta(res, 'google'); }
  res.redirect(303, '/app');
});

if (config.loginTeste) entrada.get('/teste', async (req, res) => {
  const papel = pedido(req); if (!papel || req.query.adulto !== '1') return volta(res, 'idade');
  const n = String(req.query.n || '1').slice(0, 10);
  await entrarNaConta(res, { sub: 'teste-' + n, nome: 'Teste ' + n, email: `teste${n}@exemplo.com`, papel });
  res.redirect(303, '/app');
});
