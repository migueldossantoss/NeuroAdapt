import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import pg from 'pg';
import { opcoesBanco, ClienteVinculado } from '../src/conexao.js';
import { prontidao } from '../src/saude.js';
import { supervisionar } from '../src/supervisor.js';

test('TLS obrigatório em produção, inclusive URL padrão do Neon', () => {
  for (const query of ['', '?sslmode=require', '?sslmode=verify-full&channel_binding=prefer']) {
    const c = new pg.Client(opcoesBanco('postgres://fake:fake@db.example.invalid/test' + query, true));
    assert.equal(c.connectionParameters.ssl.rejectUnauthorized, true);
    assert.equal(c.connectionParameters.host, 'db.example.invalid');
  }
  for (const query of ['sslmode=disable', 'sslmode=no-verify','sslmode=prefer','sslmode=verify-ca','ssl=0','sslrootcert=/tmp/fake','uselibpqcompat=true','host=other','channel_binding=disable','channel_binding=require&channel_binding=prefer','SSLMode=disable','sslmode=require&sslmode=disable']) {
    assert.throws(() => opcoesBanco('postgres://fake:fake@db.example.invalid/test?' + query, true), /não permitido/);
  }
  assert.throws(() => opcoesBanco('https://fake:secret@host/db', true), /inválida/);
  assert.equal(new pg.Client(opcoesBanco('postgres://fake:fake@localhost/test', false)).connectionParameters.ssl, false);
});

test('prontidão coalesce consultas e não divulga falha', async () => {
  let consultas = 0, falha = true;
  const verifica = prontidao(async () => { consultas++; return true; }, async () => {
    if (falha) throw new Error('segredo fictício');
    return true;
  }, 0);
  assert.deepEqual(await Promise.all([verifica(), verifica(), verifica()]), [false,false,false]);
  assert.equal(consultas, 1);
  falha = false;
  assert.equal(await verifica(), true);
  assert.equal(consultas, 2);
});

test('supervisor aplica backoff, ignora duplicatas e cancela no shutdown', () => {
  let filho, chamadas = [], cancelado, morto = false;
  const parar = supervisionar(() => {
    filho = new EventEmitter();
    filho.kill = () => { morto = true; filho.emit('exit', 0); };
    return filho;
  }, { agendar: (fn, ms) => { chamadas.push({ fn, ms }); return chamadas.length; }, cancelar: x => { cancelado = x; }, log: () => {} });
  filho.emit('error', Error('fake'));
  filho.emit('exit', 1);
  assert.deepEqual(chamadas.map(x => x.ms), [2000]);
  chamadas[0].fn(); filho.emit('exit', 1);
  assert.deepEqual(chamadas.map(x => x.ms), [2000,4000]);
  chamadas[1].fn(); parar(); parar();
  assert.equal(cancelado, 2);
  assert.equal(morto, true);
  assert.equal(chamadas.length, 2);
});

test('diagnóstico inicial não imprime segredos nem stack', async () => {
  const { diagnosticoInicial } = await import('../src/falha-inicial.js');
  const erro = Object.assign(Error('postgres://user:segredo@host/db'), {code: '28P01'});
  assert.deepEqual(diagnosticoInicial(erro), {evento:'falha_inicializacao',codigo:'28P01',categoria:'nao_classificada'});
  assert.equal(diagnosticoInicial(Error('timeout exceeded when trying to connect')).categoria,'tempo_conexao');
  assert.equal(diagnosticoInicial(Error('Parâmetro de conexão não permitido com TLS obrigatório.')).categoria,'parametro_tls');
});


test('URL Neon com channel_binding=require preserva TLS e exige SCRAM-PLUS', async () => {
  const ops = opcoesBanco('postgresql://fake:fake@db.example.invalid/test?sslmode=require&channel_binding=require',true);
  assert.equal(ops.Client,ClienteVinculado);
  assert.equal(ops.ssl.rejectUnauthorized,true);
  assert.equal(ops.enableChannelBinding,true);
  assert.equal(new URL(ops.connectionString).search,'');
  const c = new ops.Client(ops);
  c.connection.stream.authorized=true;
  c.recusarVinculo=()=>{ throw Error('Canal recusado'); };
  assert.throws(()=>c._handleAuthSASL({mechanisms:['SCRAM-SHA-256']}),/Canal recusado/);
  assert.throws(()=>c._handleAuthMD5Password(),/Canal recusado/);
  assert.throws(()=>c._handleAuthCleartextPassword(),/Canal recusado/);
  assert.throws(()=>ops.onConnect(c),/SCRAM-PLUS obrigatório/);
  c.on('error',()=>{});
  c.connection.on('error',()=>{});
  c.saslSession={mechanism:'SCRAM-SHA-256-PLUS',message:'SASLResponse',serverSignature:'falsa'};
  c._handleAuthSASLFinal({data:'v=inválido'});
  assert.equal(c.vinculoConfirmado,false);
});
