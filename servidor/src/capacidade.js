// Sem fila de espera em memória. O limite é por processo, e a cota continua no PostgreSQL.
export function portao(maximo) {
  if (!Number.isSafeInteger(maximo) || maximo < 1) throw Error('Limite inválido.');
  let ativos = 0, recusados = 0, pico = 0;
  return {
    async executar(fn) {
      if (ativos >= maximo) {
        recusados++;
        throw Object.assign(Error('Serviço ocupado. Tente novamente em alguns segundos.'), { status: 503 });
      }
      ativos++; pico = Math.max(pico, ativos);
      try { return await fn(); } finally { ativos--; }
    },
    estado: () => ({ ativos, recusados, pico, maximo }),
  };
}
