import { app } from './app.js';
import { limpar, migrar, pool } from './banco.js';
import { config } from './config.js';

await migrar(); await limpar();
setInterval(() => limpar().catch(x => console.error('limpeza:', x.message)), 3_600_000).unref();
const s = app.listen(config.porta, '0.0.0.0', () => console.log('NeuroAdapt em ' + config.endereco));
for (const sinal of ['SIGTERM', 'SIGINT']) process.on(sinal, () => { s.close(() => pool.end().then(() => process.exit(0))); setTimeout(() => process.exit(0), 5000).unref(); });
