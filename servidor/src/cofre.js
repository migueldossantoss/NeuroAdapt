// Criptografia dos dados pessoais. Cada registro fica preso ao seu dono: copiar para outra linha não abre.
import { createCipheriv, createDecipheriv, createHash, createHmac, hkdfSync, randomBytes } from 'node:crypto';
import { config } from './config.js';

const chave = uso => Buffer.from(hkdfSync('sha256', config.chaveDados, 'neuroadapt', uso, 32));
const kIndice = chave('indice'); // índice estável; CHAVE_DADOS original não é rotacionada automaticamente
const chaves = new Map([[1, chave('dados')]]);
const ativa = Number(config.chaveDadosVersao);
const outras = JSON.parse(config.chavesDados);
for (const [versao, segredo] of Object.entries(outras)) {
  const v = Number(versao);
  if (!Number.isInteger(v) || v < 2 || v > 255 || typeof segredo !== 'string' || segredo.length < 32) throw Error('chave versionada inválida');
  chaves.set(v, Buffer.from(hkdfSync('sha256', segredo, 'neuroadapt', 'dados', 32)));
}
if (!chaves.has(ativa)) throw Error('versão ativa desconhecida');
export const versaoAtiva = ativa;

export function fechar(valor, dono) {
  const iv = randomBytes(12), c = createCipheriv('aes-256-gcm', chaves.get(ativa), iv).setAAD(Buffer.from(dono));
  const corpo = Buffer.concat([c.update(JSON.stringify(valor), 'utf8'), c.final()]);
  return Buffer.concat([Buffer.from([ativa]), iv, c.getAuthTag(), corpo]);
}
export function abrir(b, dono) {
  if (!Buffer.isBuffer(b) || b.length < 29 || !chaves.has(b[0])) throw new Error('versão de cifra desconhecida');
  const d = createDecipheriv('aes-256-gcm', chaves.get(b[0]), b.subarray(1, 13), { authTagLength: 16 }).setAAD(Buffer.from(dono)).setAuthTag(b.subarray(13, 29));
  return JSON.parse(Buffer.concat([d.update(b.subarray(29)), d.final()]).toString('utf8'));
}
export const indice = (tipo, v) => createHmac('sha256', kIndice).update(`${tipo}:${v}`).digest();
export const resumo = v => createHash('sha256').update(v).digest();
export const sorteio = n => randomBytes(n).toString('base64url');
