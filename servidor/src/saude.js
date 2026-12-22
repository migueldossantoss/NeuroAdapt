// Coalesce probes and cache for a short period to avoid loading dependencies.
export function prontidao(banco, python, janela = 3000) {
  let ultimo, ate = 0, pendente;
  const checar = async (fn) => { try { return Boolean(await fn()); } catch { return false; } };
  return async () => {
    if (Date.now() < ate) return ultimo;
    if (!pendente) pendente = Promise.all([checar(banco), checar(python)]).then(([db, ia]) => {
      ultimo = db && ia; ate = Date.now() + janela; return ultimo;
    }).finally(() => { pendente = null; });
    return pendente;
  };
}
