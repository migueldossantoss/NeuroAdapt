// Uma única tentativa agendada; backoff limitado e reinício sem acumular listeners.
export function supervisionar(criar, { agendar = setTimeout, cancelar = clearTimeout, agora = Date.now, log = console.error } = {}) {
  let filho, timer, fim = false, falhas = 0;
  function ligar() {
    if (fim) return;
    const inicio = agora();
    let terminou = false;
    function reiniciar() {
      if (terminou) return;
      terminou = true; filho = null;
      if (fim) return;
      if (agora() - inicio >= 60000) falhas = 0;
      const espera = Math.min(30000, 2000 * 2 ** Math.min(falhas++, 4));
      log('IA local indisponível; reinício em ' + espera + ' ms');
      timer = agendar(ligar, espera);
    }
    try {
      filho = criar();
      filho.once('error', reiniciar);
      filho.once('exit', reiniciar);
    } catch { reiniciar(); }
  }
  ligar();
  return () => {
    if (fim) return;
    fim = true; cancelar(timer);
    if (filho) filho.kill('SIGTERM');
  };
}
