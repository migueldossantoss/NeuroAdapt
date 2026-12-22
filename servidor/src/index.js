import { app } from './app.js';
import { limpar, migrar, pool } from './banco.js';
import { config } from './config.js';

try { await migrar(); } catch (x) { await pool.end(); throw x; }
let encerrando = false, limpeza;
const limparSeguro = () => {
  if (encerrando || limpeza) return;
  limpeza = limpar().catch(() => console.error('limpeza: falha na execução')).finally(() => { limpeza = null; });
};
limparSeguro();
const timer = setInterval(limparSeguro, 3_600_000).unref();
const s = app.listen(config.porta, '0.0.0.0', () => console.log('NeuroAdapt iniciado'));
s.once('error', () => { console.error('Falha ao iniciar HTTP'); encerrar(1); });
function encerrar(codigo = 0) {
  if (encerrando) return;
  encerrando = true; clearInterval(timer);
  const limite = setTimeout(() => process.exit(1), 8000);
  s.close(async () => {
    try { await limpeza; await pool.end(); } catch { codigo = 1; }
    clearTimeout(limite); process.exit(codigo);
  });
}
for (const sinal of ['SIGTERM', 'SIGINT']) process.once(sinal, () => encerrar());
