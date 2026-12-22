import test from 'node:test';
import assert from 'node:assert/strict';
Object.assign(process.env,{DATABASE_URL:'postgres://local:test@127.0.0.1/teste',CHAVE_DADOS:'chave-ficticia-original-de-teste-12345',SEGREDO_INTERNO:'segredo-ficticio-local-12345678',CHAVE_DADOS_VERSAO:'1',CHAVES_DADOS_JSON:'{}'});
const anterior=await import('../src/cofre.js?anterior');
const legado=anterior.fechar({texto:'fictício'},'perfil:x');
process.env.CHAVE_DADOS_VERSAO='2';
process.env.CHAVES_DADOS_JSON=JSON.stringify({2:'nova-chave-ficticia-de-teste-12345678'});
// Configuração ESM é cacheada; use processo separado para testar leitura da chave rotacionada.
import {spawnSync} from 'node:child_process';
test('chave versionada lê legado e escreve novo formato',()=>{
  const r=spawnSync(process.execPath,['--input-type=module','-e',`import assert from 'node:assert/strict'; import {abrir,fechar,indice} from './src/cofre.js'; const b=Buffer.from('${legado.toString('base64')}','base64'); assert.deepEqual(abrir(b,'perfil:x'),{texto:'fictício'}); const novo=fechar({a:1},'perfil:x'); assert.equal(novo[0],2); assert.deepEqual(abrir(novo,'perfil:x'),{a:1}); assert.throws(()=>abrir(novo,'perfil:y')); assert.equal(indice('google','x').toString('hex'),'${anterior.indice('google','x').toString('hex')}');`],{cwd:new URL('../',import.meta.url),encoding:'utf8',env:process.env});
  assert.equal(r.status,0,r.stderr);
});
