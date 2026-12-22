// Google ID token obtido diretamente do token endpoint; verificação adicional
// de assinatura RS256 usando JWKS HTTPS e claims estritos, sem confiar em jku.
import { createPublicKey, verify, timingSafeEqual } from 'node:crypto';
const igual = (a,b) => typeof a === 'string' && typeof b === 'string' &&
  Buffer.byteLength(a) === Buffer.byteLength(b) && timingSafeEqual(Buffer.from(a), Buffer.from(b));
export function validarToken(token, chaves, audiencia, nonce, agora = Date.now()/1000) {
  if (typeof token !== 'string' || token.length > 20000) throw Error('token inválido');
  const partes = token.split('.');
  if (partes.length !== 3 || partes.some(p => !/^[A-Za-z0-9_-]+$/.test(p))) throw Error('token inválido');
  const [h,p,s] = partes;
  const cab = JSON.parse(Buffer.from(h,'base64url'));
  if (cab.alg !== 'RS256' || typeof cab.kid !== 'string') throw Error('algoritmo inválido');
  const jwk = chaves.find(k=>k.kid === cab.kid && k.kty === 'RSA' && (!k.alg || k.alg === 'RS256') && (!k.use || k.use === 'sig'));
  if (!jwk || !verify('RSA-SHA256', Buffer.from(h+'.'+p), createPublicKey({key:jwk,format:'jwk'}), Buffer.from(s,'base64url'))) throw Error('assinatura inválida');
  const d = JSON.parse(Buffer.from(p,'base64url'));
  if (!['https://accounts.google.com','accounts.google.com'].includes(d.iss) ||
      d.aud !== audiencia || (d.azp !== undefined && d.azp !== audiencia) ||
      !Number.isFinite(d.exp) || d.exp <= agora || !Number.isFinite(d.iat) || d.iat > agora+60 ||
      (d.nbf !== undefined && (!Number.isFinite(d.nbf) || d.nbf > agora)) ||
      !igual(d.nonce, nonce) || d.email_verified !== true ||
      typeof d.email !== 'string' || typeof d.sub !== 'string' || !d.sub) throw Error('identidade recusada');
  return d;
}
let cache = null, pendente = null;
export async function chavesGoogle(url) {
  if (cache?.url === url && cache.ate > Date.now()) return cache.keys;
  if (!pendente) pendente = (async () => {
    const r = await fetch(url, {signal:AbortSignal.timeout(10000),redirect:'error'});
    if (!r.ok) throw Error('chaves indisponíveis');
    const {keys} = await r.json();
    if (!Array.isArray(keys) || !keys.length) throw Error('chaves inválidas');
    const seg = Number(r.headers.get('cache-control')?.match(/max-age=(\d+)/)?.[1] || 300);
    cache = {url,keys,ate:Date.now()+Math.min(seg,3600)*1000};
    return keys;
  })().finally(()=>{pendente=null;});
  return pendente;
}
