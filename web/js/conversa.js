// Histórico somente em memória e vinculado ao texto e ao perfil atuais.
export function situarConversa(s) {
  if (!s.chat || s.chat.texto !== s.texto || s.chat.perfil !== s.perfil) {
    s.chat = { texto: s.texto, perfil: s.perfil, falas: [], pendente: false, rascunho: '' };
  }
  return s.chat;
}
