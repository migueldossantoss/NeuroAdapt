// Criptografia dos dados pessoais. Cada registro fica preso ao seu dono: copiar para outra linha não abre.
import { createCipheriv, createDecipheriv, createHash, createHmac, hkdfSync, randomBytes } from 'node:crypto';
import { config } from './config.js';

const chave = uso => Buffer.from(hkdfSync('sha256', config.chaveDados, 'neuroadapt', uso, 32));
const kDados = chave('dados'), kIndice = chave('indice');

export function fechar(valor, dono) {
  const iv = randomBytes(12), c = createCipheriv('aes-256-gcm', kDados, iv).setAAD(Buffer.from(dono));
  const corpo = Buffer.concat([c.update(JSON.stringify(valor), 'utf8'), c.final()]);
  return Buffer.concat([Buffer.from([1]), iv, c.getAuthTag(), corpo]);
}
export function abrir(b, dono) {
  if (b[0] !== 1) throw new Error('versão de cifra desconhecida');
  const d = createDecipheriv('aes-256-gcm', kDados, b.subarray(1, 13), { authTagLength: 16 }).setAAD(Buffer.from(dono)).setAuthTag(b.subarray(13, 29));
  return JSON.parse(Buffer.concat([d.update(b.subarray(29)), d.final()]).toString('utf8'));
}
export const indice = (tipo, v) => createHmac('sha256', kIndice).update(`${tipo}:${v}`).digest();
export const resumo = v => createHash('sha256').update(v).digest();
export const sorteio = n => randomBytes(n).toString('base64url');
