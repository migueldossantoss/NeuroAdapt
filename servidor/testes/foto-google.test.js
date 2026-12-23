import test from 'node:test';
import assert from 'node:assert/strict';
import { fotoGoogle } from '../src/foto-google.js';
test('URL de avatar aceita exclusivamente host e caminho de foto Google HTTPS',()=>{
  for(const url of ['https://lh3.googleusercontent.com/a/ficticio=s96-c','https://lh3.googleusercontent.com/a-/FICTICIO_1=s96-c']) assert.equal(fotoGoogle(url),url);
  for(const url of [null,{},'http://lh3.googleusercontent.com/a/foto','https://lh3.googleusercontent.com.evil.invalid/a/foto','https://lh3.googleusercontent.com@evil.invalid/a/foto','https://lh3.googleusercontent.com:444/a/foto','https://lh3.googleusercontent.com/a/foto?email=secreto','https://lh3.googleusercontent.com/a/foto#fragment','https://lh3.googleusercontent.com/redirect','javascript:alert(1)']) assert.equal(fotoGoogle(url),null);
});
