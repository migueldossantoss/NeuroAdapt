// Um contêiner, dois programas: a IA em Python só escuta dentro da máquina; o Node.js atende a internet.
// Cada um recebe apenas os segredos de que precisa.
import { spawn } from 'node:child_process';
import { supervisionar } from './src/supervisor.js';
import { diagnosticoInicial } from './src/falha-inicial.js';
const e = process.env, passa = ['PATH', 'HOME', 'LANG', 'SEGREDO_INTERNO', 'GROQ_API_KEY', 'GROQ_URL', 'MODELO_IA', 'LIMITE_IA_DIA', 'PASTA_IMAGENS', 'ARASAAC_URL', 'ARASAAC_IMG', 'NANO_BANANA_ATIVO', 'NANO_BANANA_CUSTO_AUTORIZADO', 'NANO_BANANA_PROJETO', 'NANO_BANANA_TOKEN'];
const env = Object.fromEntries(passa.filter(k => e[k]).map(k => [k, e[k]])); delete e.GROQ_API_KEY; delete e.NANO_BANANA_TOKEN;
const parar = supervisionar(() => spawn('python', ['-m', 'uvicorn', 'main:app', '--host', '127.0.0.1', '--port', '8001', '--log-level', 'warning', '--no-access-log'], { cwd: e.PASTA_IA || new URL('../ia', import.meta.url).pathname, env, stdio: 'inherit' }));
for (const s of ['SIGTERM', 'SIGINT']) process.once(s, parar);
e.IA_URL = 'http://127.0.0.1:8001';
try { await import('./src/index.js'); } catch (erro) { parar(); console.error(JSON.stringify(diagnosticoInicial(erro))); process.exitCode = 1; }
