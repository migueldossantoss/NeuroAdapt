// Monta o site em dist/: páginas, JavaScript, Bootstrap, Tailwind, fontes, ícones e o detector de mãos.
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
const m = 'node_modules/', copia = (de, para) => cpSync(m + de, 'dist/' + para);
rmSync('dist', { recursive: true, force: true }); for (const d of ['js', 'css', 'fontes', 'visao']) mkdirSync('dist/' + d, { recursive: true });
for (const f of readdirSync('.')) if (f.endsWith('.html')) cpSync(f, 'dist/' + f);
cpSync('js', 'dist/js', { recursive: true }); cpSync('icone.svg', 'dist/icone.svg');
copia('bootstrap/dist/css/bootstrap.min.css', 'css/bootstrap.min.css'); copia('bootstrap/dist/js/bootstrap.bundle.min.js', 'js/bootstrap.bundle.min.js');
for (const [p, f] of [['fraunces', 'fraunces-latin-opsz-normal'], ['atkinson-hyperlegible-next', 'atkinson-hyperlegible-next-latin-wght-normal'], ['atkinson-hyperlegible-mono', 'atkinson-hyperlegible-mono-latin-wght-normal']]) copia(`@fontsource-variable/${p}/files/${f}.woff2`, `fontes/${p}.woff2`);
for (const f of ['hands.js', 'hands.binarypb', 'hands_solution_packed_assets.data', 'hands_solution_packed_assets_loader.js', 'hands_solution_simd_wasm_bin.data', 'hands_solution_simd_wasm_bin.js', 'hands_solution_simd_wasm_bin.wasm', 'hands_solution_wasm_bin.js', 'hands_solution_wasm_bin.wasm', 'hand_landmark_full.tflite']) copia('@mediapipe/hands/' + f, 'visao/' + f);
const nomes = new Set(); for (const f of [...readdirSync('js').map(x => 'js/' + x), ...readdirSync('.').filter(x => x.endsWith('.html')), '../ia/nucleo.py']) for (const x of readFileSync(f, 'utf8').matchAll(/['"]([a-z][a-z0-9]*(?:-[a-z0-9]+)*)['"]/g)) nomes.add(x[1]);
const ic = {}; for (const n of [...nomes].sort()) { const f = `${m}lucide-static/icons/${n}.svg`; if (existsSync(f)) ic[n] = readFileSync(f, 'utf8').replace(/<!--[^]*?-->/, '').replace(/^[^]*?<svg[^>]*>|<\/svg>\s*$/g, '').replace(/\s*\n\s*/g, ''); }
writeFileSync('dist/js/icones.js', 'export default ' + JSON.stringify(ic) + ';\n');
execFileSync(process.execPath, [m + '@tailwindcss/cli/dist/index.mjs', '-i', 'css/site.css', '-o', 'dist/css/site.css', '--minify'], { stdio: ['ignore', 'ignore', 'inherit'] });
console.log('site montado,', Object.keys(ic).length, 'ícones');
