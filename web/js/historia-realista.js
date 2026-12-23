export const TEMAS = [
  ['escola','Escola',/\b(escola|aula|colegio)\b/],
  ['livro','Leitura',/\b(livro|ler|leitura)\b/],
  ['mochila','Mochila',/\b(mochila|material escolar)\b/],
  ['relogio','Horário',/\b(relogio|horario|horas)\b/],
  ['agua','Água',/\b(agua|beber)\b/],
  ['casa','Casa',/\b(casa|quarto)\b/],
  ['natureza','Natureza',/\b(arvore|jardim|natureza)\b/],
  ['ciencia','Ciência',/\b(ciencia|laboratorio|experimento)\b/],
  ['rotina','Rotina (genérico)',/\b(rotina|tarefa)\b/]
];
export function sugerirTema(cena) {
  const t = String(cena.real || cena.narracao || '').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  return TEMAS.find(([, , regex]) => regex.test(t))?.[0] || 'rotina';
}
export function corpoHistoriaRealista(temas) {
  if (!Array.isArray(temas) || temas.length < 1 || temas.length > 4 || temas.some(t => !TEMAS.some(([k]) => k === t))) throw Error('Escolha de um a quatro temas.');
  return { conceitos: [...temas], revisao: true };
}
