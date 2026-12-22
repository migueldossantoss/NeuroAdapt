// Um contêiner, dois programas: a IA em Python só escuta dentro da máquina; o Node.js atende a internet.
// Cada um recebe apenas os segredos de que precisa.
import { spawn } from 'node:child_process';
const e = process.env, passa = ['PATH', 'HOME', 'LANG', 'SEGREDO_INTERNO', 'GROQ_API_KEY', 'GROQ_URL', 'MODELO_IA', 'LIMITE_IA_DIA', 'PASTA_IMAGENS', 'ARASAAC_URL', 'ARASAAC_IMG'];
const env = Object.fromEntries(passa.filter(k => e[k]).map(k => [k, e[k]])); delete e.GROQ_API_KEY;
let fim = false;
(function ligar() {
  const p = spawn('python', ['-m', 'uvicorn', 'main:app', '--host', '127.0.0.1', '--port', '8001', '--log-level', 'warning', '--no-access-log'], { cwd: e.PASTA_IA || new URL('../ia', import.meta.url).pathname, env, stdio: 'inherit' });
  p.on('exit', c => { if (!fim) { console.error('IA parou com código', c, '- reiniciando'); setTimeout(ligar, 2000); } });
  p.on('error', x => console.error('IA:', x.message));
  for (const s of ['SIGTERM', 'SIGINT']) process.once(s, () => { fim = true; p.kill(); });
})();
e.IA_URL = 'http://127.0.0.1:8001';
await import('./src/index.js');
