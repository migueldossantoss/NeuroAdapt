// UPSERT atômico, compartilhado por instâncias e persistente após reinícios.
import { q } from './banco.js';
import { indice } from './cofre.js';
export async function reservar(tipo, sujeito, segundos, máximo, custo = 1) {
  if (!Number.isSafeInteger(máximo) || máximo < custo || custo < 1) return false;
  const [{ ok }] = await q(`with limite as (
    insert into cotas (chave, janela, quantidade, expira_em)
    values ($1, to_timestamp(floor(extract(epoch from now()) / $2::int) * $2::int),
       $3, to_timestamp((floor(extract(epoch from now()) / $2::int) + 1) * $2::int))
    on conflict (chave, janela) do update set quantidade = cotas.quantidade + excluded.quantidade
      where cotas.quantidade + excluded.quantidade <= $4
    returning 1
  ) select exists(select 1 from limite) as ok`, [indice('cota:' + tipo, sujeito), segundos, custo, máximo]);
  return ok;
}
