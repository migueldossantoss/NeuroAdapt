// Precisa de um PostgreSQL vazio em TEST_DATABASE_URL.
import assert from 'node:assert/strict';
import { createHash, generateKeyPairSync, sign } from 'node:crypto';
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { after, before, test } from 'node:test';

const db = new URL(process.env.TEST_DATABASE_URL || 'postgresql://invalid.invalid/db');
if (!['localhost','127.0.0.1','[::1]'].includes(db.hostname)) throw Error('testes exigem banco local descartável');
const {privateKey,publicKey}=generateKeyPairSync('rsa',{modulusLength:2048});
const jwk={...publicKey.export({format:'jwk'}),kid:'teste',alg:'RS256',use:'sig'};
const P = 18080, U = `http://localhost:${P}`, seg = 'segredo-interno-de-teste-1234567890';
const g = { q: {}, mau: '' };
const ouvir = (porta, f) => new Promise(r => { const s = createServer(async (a, b) => { let c = ''; for await (const x of a) c += x; f(a, b, c); }).listen(porta, '127.0.0.1', () => r(s)); });
const google = await ouvir(18081, (a, b, c) => {
  if(a.url === '/jwks') return b.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify({keys:[jwk]}));
  const f = new URLSearchParams(c), ok = f.get('client_secret') === 'seg' && createHash('sha256').update(f.get('code_verifier')).digest('base64url') === g.q.code_challenge;
  const d = { iss: 'https://accounts.google.com', aud: g.mau === 'aud' ? 'outro' : 'cid', exp: Date.now() / 1e3 + 600, iat: Date.now()/1e3, nonce: g.mau === 'nonce' ? 'x' : g.q.nonce, email: 'ana@gmail.com', email_verified: g.mau !== 'email', sub: '77', given_name: 'Ana' };
  const parte = Buffer.from(JSON.stringify({alg:'RS256',kid:'teste'})).toString('base64url')+'.'+Buffer.from(JSON.stringify(d)).toString('base64url');
  const assinatura = g.mau === 'assinatura' ? 'AA' : sign('RSA-SHA256',Buffer.from(parte),privateKey).toString('base64url');
  b.writeHead(ok ? 200 : 400).end(JSON.stringify({ id_token: parte+'.'+assinatura }));
});
const visto = [];
let atrasoIa = 0, iaAtiva = 0, picoIa = 0, bloqueioIa, studioMal=false;
const falsaIa = await ouvir(18082, (a, b, c) => {
  visto.push([a.url, a.headers['x-segredo'], c]);
  iaAtiva++; picoIa = Math.max(picoIa, iaAtiva);
  const responder = () => {
    iaAtiva--; let payload={ok:a.url==='/saude'?true:1};
    if(a.url==='/studio/resumo') payload={versao:'studio-1',modelos:[],dataset:{splits:{train:6,validation:2,test:2}},rag:{documentos:[]},cenarios:[]};
    if(a.url==='/studio/experimento') payload={...JSON.parse(c),motor:studioMal?'externo':'local',versao:'studio-1',checks:[{nome:'fictício',ok:true}],detalhes:{frases:['Texto fictício']}};
    b.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify(payload));
  };
  if (bloqueioIa) bloqueioIa.then(responder); else if (atrasoIa) setTimeout(responder, atrasoIa); else responder();
});
Object.assign(process.env, { PORT: String(P), PASTA_WEB: new URL('../../web/',import.meta.url).pathname, DATABASE_URL: process.env.TEST_DATABASE_URL, CHAVE_DADOS: 'chave-de-teste-com-mais-de-32-caracteres!!', SEGREDO_INTERNO: seg, IA_URL: 'http://127.0.0.1:18082', LOGIN_TESTE: '1', LIMITE_IA_CONTA_HORA: '3', IA_CONCORRENCIA:'3', ADAPTACAO_CONCORRENCIA:'8', NANO_BANANA_ATIVO:'0', NANO_BANANA_CUSTO_AUTORIZADO:'0', STUDIO_ATIVO:'1', STUDIO_GOOGLE_SUB:'77',
  GOOGLE_CLIENT_ID: 'cid', GOOGLE_CLIENT_SECRET: 'seg', GOOGLE_AUTH_URL: 'http://localhost:18081/a', GOOGLE_TOKEN_URL: 'http://localhost:18081/t', GOOGLE_JWKS_URL: 'http://localhost:18081/jwks' });
const { app } = await import('../src/app.js'), { limpar, migrar, pool, q } = await import('../src/banco.js');
let s;
before(async () => { await q('drop schema public cascade; create schema public'); await migrar(); await migrar(); s = app.listen(P); });
after(() => { s.close(); s.closeAllConnections(); google.close(); falsaIa.close(); pool.end(); });

const pega = (r, nome) => r.headers.getSetCookie().find(c => c.startsWith(nome + '='))?.split(';')[0];
const vai = (c, m, u, b, h = {}) => fetch(U + u, { method: m, redirect: 'manual', headers: { ...(c && { Cookie: c }), ...(m !== 'GET' && { 'X-NeuroAdapt': '1', 'Content-Type': 'application/json' }), ...h }, body: b && JSON.stringify(b) });
const entrar = async n => pega(await vai('', 'GET', `/auth/teste?papel=apoio&adulto=1&n=${n}`), 'sessao');
const perfil = { apelido: 'Estrela', foco: 'Super Mario', perfil: 'tea', verbal: false, le: false, autorizado: true, autorizacaoVersao: '2026-12-22' };
const historia = { titulo: 'Mario vai ao médico', revisada: true, dias: 7, cenas: [{ narracao: 'Mario arruma a mochila.', real: 'Leve o documento.', figs: [{ palavra: 'mochila', img: '123.png', icone: 'package' }] }] };

test('aluno usa sem conta, mas não usa a IA nem áreas de adulto', async () => {
  assert.equal((await vai('', 'POST', '/api/adaptar', { texto: 'Oi.' })).status, 200);
  assert.equal(visto.at(-1)[1], seg);
  for (const [m, u, b] of [['POST', '/api/adaptar', { texto: 'Oi.', ia: true }], ['POST', '/api/historia', { texto: 'Oi.', foco: 'x', ia: true }], ['POST', '/api/conversar', {}], ['GET', '/api/perfis'], ['GET', '/api/historias'], ['POST', '/api/historias', historia], ['GET', '/api/sinais'], ['GET', '/api/meus-dados'], ['DELETE', '/api/conta']])
    assert.equal((await vai('', m, u, b)).status, 401, u);
});
test('pedido de outro site é recusado', async () => {
  const c = await entrar(1);
  assert.equal((await vai(c, 'DELETE', '/api/conta', null, { 'X-NeuroAdapt': '' })).status, 403);
  assert.equal((await vai(c, 'DELETE', '/api/conta', null, { Origin: 'https://mau.com' })).status, 403);
  assert.equal((await vai(c, 'GET', '/api/perfis')).status, 200);
});
test('login com o Google e tentativas falsas', async () => {
  const tenta = async (mau, estado) => { g.mau = mau; const i = await vai('', 'GET', '/auth/google?papel=responsavel&adulto=1&versao=2026-12-22'); g.q = Object.fromEntries(new URL(i.headers.get('location')).searchParams); return vai(pega(i, 'ida'), 'GET', `/auth/google/callback?code=c&state=${estado || g.q.state}`); };
  const r = await tenta(''); assert.equal(r.headers.get('location'), '/app');
  assert.match(r.headers.getSetCookie().find(c => c.startsWith('sessao=')), /HttpOnly.*SameSite=Lax/i);
  assert.equal((await (await vai(pega(r, 'sessao'), 'GET', '/api/eu')).json()).conta.email, 'ana@gmail.com');
  for (const m of ['aud', 'nonce', 'email', 'assinatura']) assert.equal((await tenta(m)).headers.get('location'), '/?aviso=google', m);
  assert.equal((await tenta('', 'outro')).headers.get('location'), '/?aviso=expirou');
  assert.equal((await vai('', 'GET', '/auth/google?papel=apoio')).headers.get('location'), '/?aviso=idade');
  assert.equal((await vai('', 'GET', '/auth/google?papel=apoio&adulto=1')).headers.get('location'), '/?aviso=versao');
  assert.equal((await vai('', 'GET', '/auth/google?papel=apoio&adulto=1&versao=antiga')).headers.get('location'), '/?aviso=versao');
});
test('formulário nativo envia declaração e versão sem JavaScript e preserva OAuth', async () => {
  const pagina = await vai('', 'GET', '/');
  assert.equal(pagina.status,200);
  assert.equal(pagina.headers.get('cache-control'),'no-store');
  const script = await vai('', 'GET', '/js/entrada.js?v=oauth-2');
  assert.equal(script.status,200);
  assert.equal(script.headers.get('cache-control'),'no-store');
  const html = await pagina.text();
  const form = html.match(/<form\b[^>]*id="fAdulto"[^>]*>[\s\S]*?<\/form>/)[0];
  const atributos = tag => Object.fromEntries([...tag.matchAll(/([a-z-]+)="([^"]*)"/g)].map(m=>[m[1],m[2]]));
  const f = atributos(form.match(/<form[^>]*>/)[0]);
  assert.equal(f.action, '/auth/google'); assert.equal(f.method, 'get');
  const entradas = [...form.matchAll(/<input[^>]*>/g)].map(m=>({ ...atributos(m[0]), required: /\brequired\b/.test(m[0]) }));
  const adulto = entradas.find(x=>x.name==='adulto');
  assert.equal(adulto.type,'checkbox'); assert.equal(adulto.required,true); assert.equal(adulto.value,'1');
  const versao = entradas.find(x=>x.name==='versao'); assert.equal(versao.type,'hidden');
  const papel = entradas.find(x=>x.name==='papel'&&x.value==='apoio');
  const query = new URLSearchParams([[versao.name,versao.value],[adulto.name,adulto.value],[papel.name,papel.value]]);
  const r = await vai('', 'GET', f.action+'?'+query);
  assert.equal(r.status,303); assert.equal(r.headers.get('cache-control'),'no-store');
  g.q = Object.fromEntries(new URL(r.headers.get('location')).searchParams); g.mau='';
  assert.equal(g.q.code_challenge_method,'S256'); assert.equal(g.q.redirect_uri,U+'/auth/google/callback');
  assert.ok(g.q.state && g.q.nonce && g.q.code_challenge);
  const cb=await vai(pega(r,'ida'),'GET','/auth/google/callback?code=c&state='+g.q.state);
  assert.equal(cb.headers.get('location'),'/app');
  assert.equal(cb.headers.get('cache-control'),'no-store');
  assert.equal((await (await vai(pega(cb,'sessao'),'GET','/api/eu')).json()).conta.papel,'apoio');
  const js=readFileSync(new URL('../../web/js/entrada.js',import.meta.url),'utf8');
  assert.doesNotMatch(js,/fAdulto['"]\)\.onsubmit/);
  assert.match(html,/entrada\.js\?v=oauth-2/);
});

test('perfil exige autorização, fica cifrado e só o dono vê', async () => {
  const a = await entrar(1), b = await entrar(2);
  assert.equal((await vai(a, 'POST', '/api/perfis', { ...perfil, autorizado: false })).status, 422);
  const p = await (await vai(a, 'POST', '/api/perfis', perfil)).json();
  assert.equal((await (await vai(a, 'GET', '/api/perfis')).json())[0].foco, 'Super Mario');
  assert.deepEqual(await (await vai(b, 'GET', '/api/perfis')).json(), []);
  assert.equal((await vai(b, 'PUT', '/api/perfis/' + p.id, perfil)).status, 404);
  assert.equal((await vai(b, 'DELETE', '/api/perfis/' + p.id)).status, 404);
  assert.equal((await vai(a, 'DELETE', "/api/perfis/1'or'1")).status, 404);
  const tudo = JSON.stringify([await q("select encode(cifrado,'escape') c from perfis"), await q("select encode(cifrado,'escape') c, encode(google_hash,'escape') g from contas")]);
  for (const x of ['Estrela', 'Mario', 'ana@gmail', 'exemplo.com']) assert.ok(!tudo.includes(x), x);
  // Trocar a cifra de lugar no banco não abre os dados.
  const p2 = await (await vai(b, 'POST', '/api/perfis', perfil)).json();
  await q('update perfis set cifrado = (select cifrado from perfis where id = $1) where id = $2', [p.id, p2.id]);
  assert.equal((await vai(b, 'GET', '/api/perfis')).status, 500);
  await q('delete from perfis where id = $1', [p2.id]);
});
test('história com código: revisão, abertura sem conta, prazo e dono', async () => {
  const a = await entrar(1), b = await entrar(2);
  assert.equal((await vai(a, 'POST', '/api/historias', { ...historia, revisada: false })).status, 422);
  assert.equal((await vai(a, 'POST', '/api/historias', { ...historia, cenas: [{ narracao: 'x', figs: [{ palavra: 'x', img: '../../a.png', icone: 'x' }] }] })).status, 422);
  const h = await (await vai(a, 'POST', '/api/historias', historia)).json(); assert.match(h.codigo, /^[A-Z]+-[A-Z]+-\d{4}$/);
  const v = await vai('', 'POST', '/api/codigo', {codigo:h.codigo.toLowerCase().replaceAll('-', ' ')}); assert.equal(v.status, 200);
  const j = await v.json(); assert.equal(j.cenas[0].real, 'Leve o documento.'); assert.ok(!JSON.stringify(j).match(/exemplo|Teste|conta/));
  assert.equal((await vai(b, 'DELETE', '/api/historias/' + h.id)).status, 404);
  await q("update historias set expira_em = now() - interval '1 minute' where id = $1", [h.id]);
  assert.equal((await vai('', 'POST', '/api/codigo', {codigo:h.codigo})).status, 404);
  await limpar(); assert.equal((await q('select 1 from historias where id = $1', [h.id])).length, 0);
});
test('sinais: guarda pontos e recusa outros formatos', async () => {
  const a = await entrar(1), m = Array(62).fill(0.5), ok = { 'água': [Array(14).fill([m, null])] };
  assert.equal((await vai(a, 'PUT', '/api/sinais', { sinais: ok })).status, 200);
  assert.deepEqual((await (await vai(a, 'GET', '/api/sinais')).json()).sinais, ok);
  assert.equal((await vai(a, 'PUT', '/api/sinais', { sinais: { x: ['foto'] } })).status, 422);
});
test('limite de IA por conta', async () => {
  const c = await entrar(9), r = [];
  for (let i = 0; i < 4; i++) r.push((await vai(c, 'POST', '/api/adaptar', { texto: 'Oi.', ia: true, revisaoPrivacidade: true })).status);
  assert.deepEqual(r, [200, 200, 200, 429]);
});
test('exportar e apagar a conta leva tudo', async () => {
  const a = await entrar(1);
  assert.equal((await (await vai(a, 'GET', '/api/meus-dados')).json()).perfis[0].apelido, 'Estrela');
  assert.equal((await vai(a, 'DELETE', '/api/conta')).status, 200);
  assert.equal((await vai(a, 'GET', '/api/perfis')).status, 401);
  assert.equal((await q('select count(*)::int n from perfis'))[0].n, 0); assert.equal((await q('select count(*)::int n from sinais'))[0].n, 0);
});
test('cabeçalhos de segurança e erros sem detalhes internos', async () => {
  const r = await vai('', 'GET', '/saude'); assert.match(r.headers.get('content-security-policy'), /default-src 'none'/); assert.equal(r.headers.get('x-powered-by'), null);
  const e = await fetch(U + '/api/adaptar', { method: 'POST', headers: { 'X-NeuroAdapt': '1', 'Content-Type': 'application/json' }, body: '{ruim' }); assert.equal(e.status, 400); assert.deepEqual(await e.json(), { erro: 'Pedido inválido.' });
  assert.equal((await vai('', 'GET', '/imagens/..%2f..%2fetc')).status, 404);
});

test('privacidade: revisão obrigatória e código fora da URL', async () => {
  const c = await entrar(2);
  assert.equal((await vai(c,'POST','/api/adaptar',{texto:'Texto fictício',ia:true})).status,422);
  assert.equal((await vai('', 'GET','/api/codigo/AZUL-GATO-0000')).status,404);
  assert.equal((await vai(c,'POST','/api/perfis',{...perfil,autorizacaoVersao:'antiga'})).status,422);
});
test('cotas persistentes e concorrentes', async () => {
  const {reservar}=await import('../src/cotas.js');
  const r=await Promise.all(Array.from({length:8},()=>reservar('test','ficticio',600,3)));
  assert.equal(r.filter(Boolean).length,3);
  assert.equal(await reservar('test','ficticio',600,3),false);
});

 test('liveness e prontidão sem consulta externa', async () => {
  const a = await vai('', 'GET', '/vivo');
  assert.equal(a.status, 200);
  const b = await vai('', 'GET', '/saude');
  assert.equal(b.status, 200);
  assert.deepEqual(await b.json(), {ok:true});
  assert.equal(b.headers.get('cache-control'), 'no-store');
  assert.equal(visto.at(-1)[0], '/saude');
  assert.equal(visto.at(-1)[1], seg);
});

test('carga local em 40 e 80 requisições simultâneas sem Groq', async () => {
  atrasoIa = 150;
  try {
    for (const tamanho of [40, 80]) {
      picoIa = 0; const ini = performance.now();
      const latencias = [];
      const status = await Promise.all(Array.from({length:tamanho}, async () => {
        const t = performance.now();
        const r = await vai('', 'POST', '/api/adaptar', {texto:'Texto fictício'});
        await r.arrayBuffer(); latencias.push(performance.now() - t); return r.status;
      }));
      latencias.sort((a,b) => a-b);
      const ok = status.filter(s => s === 200).length, ocupado = status.filter(s => s === 503).length;
      console.log('CARGA_LOCAL', JSON.stringify({tamanho, ok, ocupado, picoIa, ms:Math.round(performance.now()-ini), p95Ms:Math.round(latencias[Math.ceil(tamanho*.95)-1])}));
      assert.equal(ok + ocupado, tamanho); assert.ok(ok >= 1 && ocupado >= 1); assert.ok(picoIa <= 8);
    }
  } finally { atrasoIa = 0; }
  assert.equal((await vai('', 'POST', '/api/adaptar', {texto:'Recuperação fictícia'})).status, 200);
});

test('índice de retenção reduz leitura de buffers em dados sintéticos', async () => {
  const c = await pool.connect();
  try {
    await c.query('begin');
    await c.query(`insert into sessoes(hash, conta_id, expira_em)
      select decode(md5('sintetico-' || g),'hex'), (select id from contas limit 1),
      now() + case when g <= 20 then interval '-1 day' else interval '1 day' end
      from generate_series(1,20000) g`);
    await c.query('analyze sessoes');
    const plano = async () => (await c.query('explain (analyze, buffers, format json) select hash from sessoes where expira_em < now()')).rows[0]['QUERY PLAN'][0].Plan;
    const novo = await plano();
    await c.query('drop index sessoes_expira_idx');
    const antigo = await plano();
    function blocos(p) { return p['Shared Hit Blocks'] + p['Shared Read Blocks']; }
    console.log('PLANO_LOCAL', JSON.stringify({semIndice:{tipo:antigo['Node Type'],blocos:blocos(antigo)},comIndice:{tipo:novo['Node Type'],blocos:blocos(novo)}}));
    assert.ok(blocos(novo) < blocos(antigo)); assert.match(novo['Node Type'], /Index|Bitmap/);
  } finally { await c.query('rollback'); c.release(); }
});

test('saturação cloud não consome cota antes de admissão', async () => {
  const cookies = [];
  for (let i = 30; i < 34; i++) cookies.push(await entrar(i));
  const corpo = { texto:'Texto fictício', ia:true, revisaoPrivacidade:true };
  let liberar;
  bloqueioIa = new Promise(r => { liberar = r; });
  const ativos = cookies.slice(0,3).map(c => vai(c, 'POST', '/api/adaptar', corpo));
  try {
    const fim = Date.now() + 5000;
    while (iaAtiva < 3 && Date.now() < fim) await new Promise(r => setTimeout(r,10));
    assert.equal(iaAtiva,3);
    assert.equal((await vai(cookies[3], 'POST', '/api/adaptar', corpo)).status,503);
  } finally { bloqueioIa = null; liberar(); await Promise.all(ativos); }
  const status = [];
  for (let i = 0; i < 4; i++) status.push((await vai(cookies[3], 'POST', '/api/adaptar', corpo)).status);
  assert.deepEqual(status, [200,200,200,429]);
});

test('Nano Banana desativado e inacessível para alunos; nenhuma chamada ao upstream', async () => {
  const tamanho=visto.length, corpo={conceito:'livro',estilo:'calmo',revisao:true};
  assert.equal((await vai('', 'POST','/api/ilustracao-ia',corpo)).status,401);
  const c=await entrar(50);
  assert.equal((await vai(c,'POST','/api/ilustracao-ia',corpo)).status,503);
  assert.equal((await (await vai(c,'GET','/api/eu')).json()).ilustracaoIa,false);
  assert.equal(visto.length,tamanho);
});

test('Studio exige proprietário Google verificado; aluno e outros adultos não acessam', async () => {
  const fake=await entrar(77), tamanho=visto.length;
  assert.equal((await vai('', 'GET','/api/studio/resumo')).status,401);
  assert.equal((await vai(fake,'GET','/api/studio/resumo')).status,403);
  assert.equal((await vai(fake,'POST','/api/studio/experimentos',{tipo:'rag',cenario:'rotina',perfil:'tea'})).status,403);
  assert.equal((await (await vai(fake,'GET','/api/eu')).json()).studio,false);
  assert.equal(visto.length,tamanho);
});

test('Studio registra apenas escolhas sintéticas, exporta e apaga resultados', async () => {
  // Google simulado, assinatura RSA validada; sem autenticação externa.
  g.mau='';
  const i=await vai('','GET','/auth/google?papel=responsavel&adulto=1&versao=2026-12-22');
  g.q=Object.fromEntries(new URL(i.headers.get('location')).searchParams);
  const login=await vai(pega(i,'ida'),'GET','/auth/google/callback?code=c&state='+g.q.state);
  const owner=pega(login,'sessao');
  assert.ok(owner);
  assert.equal((await (await vai(owner,'GET','/api/eu')).json()).studio,true);
  const r=await vai(owner,'GET','/api/studio/resumo');
  assert.equal(r.status,200); assert.equal(r.headers.get('cache-control'),'no-store');
  const corpo={tipo:'rag',cenario:'rotina',perfil:'tea'};
  const tamanho=visto.length;
  assert.equal((await vai(owner,'POST','/api/studio/experimentos',{...corpo,texto:'não aceito'})).status,422);
  assert.equal(visto.length,tamanho);
  studioMal=true;
  try {assert.equal((await vai(owner,'POST','/api/studio/experimentos',corpo)).status,502);}
  finally {studioMal=false;}
  assert.deepEqual(await (await vai(owner,'GET','/api/studio/experimentos')).json(),[]);
  const criado=await vai(owner,'POST','/api/studio/experimentos',corpo);
  assert.equal(criado.status,201);const row=await criado.json();
  assert.equal(row.resultado.motor,'local');assert.equal(row.resultado.checks[0].ok,true);
  const lista=await (await vai(owner,'GET','/api/studio/experimentos')).json();
  assert.ok(lista.some(x=>x.id===row.id));
  const outro=await entrar(99);
  assert.equal((await vai(outro,'DELETE','/api/studio/experimentos/'+row.id)).status,403);
  const exportado=await (await vai(owner,'GET','/api/meus-dados')).json();
  assert.ok(exportado.experimentosStudio.some(x=>x.id===row.id));
  assert.equal((await vai(owner,'DELETE','/api/studio/experimentos/'+row.id)).status,200);
  assert.equal((await vai(owner,'DELETE','/api/studio/experimentos/'+row.id)).status,404);
  for(let i=0;i<51;i++) assert.equal((await vai(owner,'POST','/api/studio/experimentos',corpo)).status,201);
  const limite=await (await vai(owner,'GET','/api/studio/experimentos')).json();
  assert.equal(limite.length,50);
  assert.equal((await q('select count(*)::int n from studio_experimentos'))[0].n,50);
  const {config}=await import('../src/config.js');
  config.studioAtivo=false;
  try {assert.equal((await vai(owner,'GET','/api/studio/resumo')).status,403);}
  finally {config.studioAtivo=true;}
});

test('história realista exige adulto, revisão, temas fixos e compartilha cotas', async () => {
  const { config } = await import('../src/config.js');
  const c = await entrar(971);
  const url='/api/historia-realista', corpo={conceitos:['mochila','escola','livro'],revisao:true};
  assert.equal((await vai('', 'POST',url,corpo)).status,401);
  assert.equal((await vai(c,'POST',url,corpo)).status,503);
  config.nanoBanana=true;
  try {
    const antes=visto.length;
    for(const b of [{...corpo,revisao:false},{...corpo,texto:'dados fictícios'}, {...corpo,conceitos:['nome fictício']},{...corpo,conceitos:[]},{...corpo,conceitos:Array(5).fill('livro')}])
      assert.equal((await vai(c,'POST',url,b)).status,422);
    assert.equal(visto.length,antes);
    assert.equal((await vai(c,'POST',url,corpo)).status,200);
    assert.deepEqual(visto.at(-1),['/historia-realista',seg,JSON.stringify({conceitos:corpo.conceitos})]);
    assert.equal((await vai(c,'POST','/api/ilustracao-ia',{conceito:'livro',estilo:'calmo',revisao:true})).status,200);
    assert.equal((await vai(c,'POST',url,corpo)).status,429);
  } finally {config.nanoBanana=false;}
});
