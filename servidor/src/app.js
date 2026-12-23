import express from 'express';
import { rateLimit } from 'express-rate-limit';
import helmet from 'helmet';
import { q } from './banco.js';
import { config } from './config.js';
import { entrada, quem } from './entrada.js';
import { api, ia } from './rotas.js';
import { prontidao } from './saude.js';
import { telemetria } from './metricas.js';

export const app = express();
app.disable('x-powered-by');
app.use(telemetria.middleware);
app.set('trust proxy', config.producao ? 1 : false);
app.use(helmet({
  contentSecurityPolicy: { useDefaults: false, directives: {
    defaultSrc: ["'none'"], scriptSrc: ["'self'", "'wasm-unsafe-eval'"], styleSrc: ["'self'"], styleSrcAttr: ["'unsafe-inline'"], imgSrc: ["'self'", 'data:', 'https://lh3.googleusercontent.com'], fontSrc: ["'self'"], connectSrc: ["'self'"],
    mediaSrc: ["'self'", 'blob:'], manifestSrc: ["'self'"], baseUri: ["'none'"], formAction: ["'self'", 'https://accounts.google.com'], frameAncestors: ["'none'"], ...(config.https && { upgradeInsecureRequests: [] }) } },
  strictTransportSecurity: config.https ? { maxAge: 31_536_000 } : false, referrerPolicy: { policy: 'no-referrer' }, crossOriginEmbedderPolicy: false,
}));
app.use((_q, res, next) => { res.set('Permissions-Policy', 'camera=(self), microphone=(), geolocation=(), payment=(), usb=()'); next(); });

const pronto = prontidao(
  async () => { await q({ text: 'select 1', query_timeout: 2500 }); return true; },
  async () => {
    const r = await fetch(config.ia + '/saude', { headers: { 'X-Segredo': config.segredoInterno }, signal: AbortSignal.timeout(2000), redirect: 'error' });
    return r.ok && (await r.json()).ok === true;
  }
);
app.get('/vivo', (_q, res) => res.set('Cache-Control', 'no-store').json({ ok: true }));
app.get('/saude', async (_q, res) => {
  const ok = await pronto();
  res.set('Cache-Control', 'no-store').status(ok ? 200 : 503).json({ ok });
});
app.use('/auth', rateLimit({ windowMs: 600_000, limit: 200 }), entrada);

// Pedidos que mudam algo só valem se vierem do próprio site.
app.use('/api', (req, res, next) => {
  res.set('Cache-Control', 'no-store');
  if (['GET', 'HEAD'].includes(req.method)) return next();
  const o = req.get('origin');
  if (req.get('x-neuroadapt') !== '1' || (o && o !== config.endereco)) return res.status(403).json({ erro: 'Pedido recusado.' });
  next();
});
app.use('/api/sinais', express.json({ limit: '5mb' }));
app.use('/api', express.json({ limit: '300kb' }), quem, api, (_q, res) => res.status(404).json({ erro: 'Não encontrado.' }));

app.get('/imagens/:nome', async (req, res) => {
  if (!/^\d{1,9}\.png$/.test(req.params.nome)) return res.sendStatus(404);
  const r = await ia('/imagens/' + req.params.nome);
  if (!r.ok) return res.sendStatus(404);
  res.set({ 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=2592000' }).send(Buffer.from(await r.arrayBuffer()));
});
app.use(express.static(config.web, { extensions: ['html'], maxAge: '1h', setHeaders(res, file) { if (/(?:^|\/)(index\.html|entrada\.js)$/.test(file)) res.set('Cache-Control','no-store'); else if (/\.(html|js|css)$/.test(file)) res.set('Cache-Control','no-cache'); } }));
app.use((_q, res) => res.status(404).type('text').send('Página não encontrada.'));
app.use((x, req, res, _next) => {
  const s = x.status || x.statusCode || 500;
  if (s >= 500 && s !== 503) console.error('erro de aplicação', req.method, s);
  res.status(s).json({ erro: s === 413 ? 'O arquivo é grande demais.' : x.type === 'entity.parse.failed' ? 'Pedido inválido.' : s === 500 ? 'Algo deu errado aqui. Tente de novo.' : x.message });
});
