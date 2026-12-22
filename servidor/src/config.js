const e = process.env;
const producao = e.NODE_ENV === 'production';
const falta = [];
const inteiro = (nome, padrao, max) => {
  const v = Number(e[nome] ?? padrao);
  if (!Number.isSafeInteger(v) || v < 1 || v > max) { falta.push(nome + ' (inteiro fora da faixa)'); return padrao; }
  return v;
};
const exigir = (nome, min) => { const v = (e[nome] || '').trim(); if (v.length < min) falta.push(`${nome} (mínimo de ${min} caracteres)`); return v; };

export const config = {
  producao,
  porta: Number(e.PORT || 10000),
  banco: exigir('DATABASE_URL', 10),
  bancoSsl: e.BANCO_SSL === '1',
  chaveDados: exigir('CHAVE_DADOS', 32),
  segredoInterno: exigir('SEGREDO_INTERNO', 24),
  ia: (e.IA_URL || 'http://127.0.0.1:8001').replace(/\/$/, ''),
  endereco: (e.ENDERECO || e.RENDER_EXTERNAL_URL || `http://localhost:${e.PORT || 10000}`).replace(/\/$/, ''),
  google: {
    id: (e.GOOGLE_CLIENT_ID || '').trim(), segredo: (e.GOOGLE_CLIENT_SECRET || '').trim(),
    entrar: (!producao && e.GOOGLE_AUTH_URL) || 'https://accounts.google.com/o/oauth2/v2/auth', token: (!producao && e.GOOGLE_TOKEN_URL) || 'https://oauth2.googleapis.com/token',
  },
  // Entrada sem Google, só para desenvolvimento. Nunca liga em produção.
  loginTeste: !producao && e.LOGIN_TESTE === '1',
  concorrenciaIa: inteiro('IA_CONCORRENCIA', 3, 16),
  concorrenciaLocal: inteiro('ADAPTACAO_CONCORRENCIA', 8, 32),
  concorrenciaImagens: inteiro('IMAGENS_CONCORRENCIA', 2, 8),
  studioAtivo: e.STUDIO_ATIVO === '1',
  studioSub: (e.STUDIO_GOOGLE_SUB || '').trim(),
  nanoBanana: e.NANO_BANANA_ATIVO === '1' && e.NANO_BANANA_CUSTO_AUTORIZADO === '1',
  metricas: e.METRICAS_LOCAIS === '1',
  iaPorHora: Number(e.LIMITE_IA_CONTA_HORA || 15),
  iaPorDia: Number(e.LIMITE_IA_DIA || 90),
  chaveDadosVersao: e.CHAVE_DADOS_VERSAO || '1',
  chavesDados: e.CHAVES_DADOS_JSON || '{}',
  googleJwks: !producao && e.GOOGLE_JWKS_URL ? e.GOOGLE_JWKS_URL : 'https://www.googleapis.com/oauth2/v3/certs',
  web: e.PASTA_WEB || new URL('../../web/dist', import.meta.url).pathname,
  migracoes: e.PASTA_BANCO || new URL('../../banco', import.meta.url).pathname,
};
if (falta.length) { console.error('Faltam configurações: ' + falta.join(', ')); process.exit(1); }
config.studioAtivo = config.studioAtivo && Boolean(config.studioSub) && !config.studioSub.startsWith('teste-');
config.temGoogle = Boolean(config.google.id && config.google.segredo);
config.https = config.endereco.startsWith('https');
