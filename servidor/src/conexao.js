import pg from 'pg';

// O driver pg permite que a URL sobrescreva opções TLS. Não aceitar isso em produção.
export function opcoesBanco(endereco, producao, exigirSsl = false) {
  const base = { max: 8, connectionTimeoutMillis: 5000, query_timeout: 15000, statement_timeout: 15000, idle_in_transaction_session_timeout: 15000 };
  if (!producao && !exigirSsl) return { ...base, connectionString: endereco };
  let u;
  try { u = new URL(endereco); } catch { throw Error('DATABASE_URL inválida.'); }
  if (!['postgres:', 'postgresql:'].includes(u.protocol) || !u.hostname || !u.pathname.slice(1)) throw Error('DATABASE_URL inválida.');
  const vistos = new Set();
  for (const [k, v] of u.searchParams) {
    if (vistos.has(k)) throw Error('Parâmetro de conexão não permitido com TLS obrigatório.');
    vistos.add(k);
    if (k === 'sslmode' && ['require', 'verify-full'].includes(v)) continue;
    if (k === 'channel_binding' && ['prefer', 'require'].includes(v)) continue;
    if (k === 'application_name') continue;
    throw Error('Parâmetro de conexão não permitido com TLS obrigatório.');
  }
  // Não passar opções TLS pela URL; configuração explícita, sem fallback sem TLS.
  const vinculoObrigatorio = u.searchParams.get('channel_binding') === 'require';
  u.searchParams.delete('sslmode');
  u.searchParams.delete('channel_binding');
  return { ...base, connectionString: u.toString(), ssl: { rejectUnauthorized: true }, enableChannelBinding: true,
    ...(vinculoObrigatorio ? { Client: ClienteVinculado, onConnect: cliente => {
      if (!cliente.vinculoConfirmado) throw erroVinculo();
    }} : {}) };
}


const erroVinculo = () => Object.assign(Error('Canal SCRAM-PLUS obrigatório.'), {code: 'CANAL_SCRAM_OBRIGATORIO'});

// pg 8.23 oferece preferência por SCRAM-PLUS. Quando a URL exige vínculo,
// rejeitamos qualquer autenticação alternativa e comprovamos o final SCRAM.
export class ClienteVinculado extends pg.Client {
  vinculoConfirmado = false;
  recusarVinculo() {
    this.connection.emit('error', erroVinculo());
    this.connection.stream.destroy();
  }
  _handleAuthCleartextPassword() { this.recusarVinculo(); }
  _handleAuthMD5Password() { this.recusarVinculo(); }
  _handleAuthSASL(msg) {
    if (!this.enableChannelBinding || !this.connection.stream.authorized ||
        !msg.mechanisms.includes('SCRAM-SHA-256-PLUS')) return this.recusarVinculo();
    super._handleAuthSASL(msg);
  }
  _handleAuthSASLFinal(msg) {
    const plus = this.saslSession?.mechanism === 'SCRAM-SHA-256-PLUS';
    super._handleAuthSASLFinal(msg);
    this.vinculoConfirmado = plus && this.saslSession === null;
  }
}
