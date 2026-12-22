import { performance } from 'node:perf_hooks';
const limites = [10, 50, 100, 250, 500, 1000, 5000, 30000, Infinity];
// Categorias fixas; nunca persistir caminhos, consultas, cabeçalhos, IP ou payload.
const grupos = ['api', 'auth', 'saude', 'imagem', 'estatico'];
export function metricas() {
  let inicio = performance.now(), ativos = 0;
  const criar = () => Object.fromEntries(grupos.map(g => [g, { total: 0, erros: 0, recusas: 0, abortados: 0, latencia: limites.map(() => 0) }]));
  let dados = criar();
  return {
    middleware(req, res, next) {
      const p = req.path, grupo = p === '/api' || p.startsWith('/api/') ? 'api' : p === '/auth' || p.startsWith('/auth/') ? 'auth' : ['/saude','/vivo'].includes(p) ? 'saude' : p.startsWith('/imagens/') ? 'imagem' : 'estatico';
      const t = performance.now(); ativos++;
      let terminou = false;
      const finalizar = abortado => {
        if (terminou) return; terminou = true; ativos--;
        const d = dados[grupo]; d.total++; d.erros += Number(!abortado && res.statusCode >= 500);
        d.recusas += Number(!abortado && [429,503].includes(res.statusCode)); d.abortados += Number(abortado);
        d.latencia[limites.findIndex(x => performance.now() - t <= x)]++;
      };
      res.once('finish', () => finalizar(false)); res.once('close', () => finalizar(!res.writableFinished));
      next();
    },
    colher() {
      const ms = Math.round(performance.now() - inicio), memoria = process.memoryUsage();
      const r = { janelaMs: ms, ativos, rssBytes: memoria.rss, heapBytes: memoria.heapUsed, limitesMs: limites.map(x => Number.isFinite(x) ? x : '+Inf'), grupos: dados };
      dados = criar(); inicio = performance.now(); return r;
    }
  };
}
export const telemetria = metricas();
