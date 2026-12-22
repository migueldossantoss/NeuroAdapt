// O driver pg permite que a URL sobrescreva opções TLS. Não aceitar isso em produção.
export function opcoesBanco(endereco, producao, exigirSsl = false) {
  const base = { max: 8, connectionTimeoutMillis: 5000, query_timeout: 15000, statement_timeout: 15000, idle_in_transaction_session_timeout: 15000 };
  if (!producao && !exigirSsl) return { ...base, connectionString: endereco };
  let u;
  try { u = new URL(endereco); } catch { throw Error('DATABASE_URL inválida.'); }
  if (!['postgres:', 'postgresql:'].includes(u.protocol) || !u.hostname || !u.pathname.slice(1)) throw Error('DATABASE_URL inválida.');
  for (const [k, v] of u.searchParams) {
    if (k === 'sslmode' && ['require', 'verify-full'].includes(v)) continue;
    if (k === 'channel_binding' && v === 'prefer') continue;
    if (k === 'application_name') continue;
    throw Error('Parâmetro de conexão não permitido com TLS obrigatório.');
  }
  // Não passar opções TLS pela URL; configuração explícita, sem fallback sem TLS.
  u.searchParams.delete('sslmode');
  u.searchParams.delete('channel_binding');
  // O pg suporta channel binding quando o servidor o oferece, mas não impõe seu uso.
  // Não fingir que a opção libpq "require" é efetivamente imposta pelo driver.
  return { ...base, connectionString: u.toString(), ssl: { rejectUnauthorized: true }, enableChannelBinding: true };
}
