// Só códigos e categorias conhecidos. Mensagens de drivers podem conter credenciais.
export function diagnosticoInicial(erro) {
  const mensagens = {
    'DATABASE_URL inválida.': 'url_invalida',
    'Parâmetro de conexão não permitido com TLS obrigatório.': 'parametro_tls',
    'timeout exceeded when trying to connect': 'tempo_conexao',
    'Connection terminated due to connection timeout': 'tempo_conexao',
    'Query read timeout': 'tempo_consulta',
    'versão ativa desconhecida': 'versao_cifra',
    'chave versionada inválida': 'config_cifra',
  };
  const codigo = typeof erro?.code === 'string' && /^[0-9A-Z_]{3,40}$/.test(erro.code) ? erro.code : 'SEM_CODIGO';
  // Nunca imprimir a mensagem original, nem o stack, a URL ou parâmetros.
  return { evento: 'falha_inicializacao', codigo, categoria: Object.hasOwn(mensagens, erro?.message) ? mensagens[erro.message] : 'nao_classificada' };
}
