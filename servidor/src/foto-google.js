// Apenas fotos de perfil Google, provenientes de um ID token verificado.
// Nunca fazemos download no servidor nem aceitamos URLs de terceiros.
export function fotoGoogle(valor) {
  if (typeof valor !== 'string' || valor.length > 1024) return null;
  try {
    const u = new URL(valor);
    if (u.origin !== 'https://lh3.googleusercontent.com' || u.username || u.password || u.search || u.hash || !/^\/a(?:-)?\/[A-Za-z0-9_=-]+$/.test(u.pathname)) return null;
    return u.href;
  } catch { return null; }
}
