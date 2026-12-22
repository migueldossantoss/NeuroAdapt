import { Router } from 'express';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { q, pool } from './banco.js';
import { portao } from './capacidade.js';

// Somente enumerações: não há execução de shell, prompt arbitrário, upload ou chamadas comerciais.
const Escolha = z.object({
  tipo:z.enum(['rag','adaptacao','historia','seguranca']),
  cenario:z.enum(['biblioteca','rotina','ciencia']),
  perfil:z.enum(['tea','tdah','dislexia','libras','visual','di'])
}).strict();
const breve=z.string().max(1000);
const list=z.array(breve).max(30);
const referencia=z.object({id:z.string().max(30),regra:breve}).strict();
const detalhes=z.object({
  diretrizes:z.union([z.array(referencia).max(3),z.array(breve).max(3)]).optional(),
  frases:list.optional(),marcadores:z.number().int().nonnegative().optional(),preservado:z.number().min(0).max(100).optional(),
  falta:list.optional(),demais:list.optional(),cenas:list.optional(),descricao:breve.optional()
}).strict();
const Resultado=Escolha.extend({
  motor:z.literal('local'),versao:z.literal('studio-1'),
  checks:z.array(z.object({nome:z.string().max(100),ok:z.boolean()}).strict()).min(1).max(10),
  detalhes
}).strict();

export async function listarStudio(contaId) {
  return q('select id,tipo,cenario,perfil,resultado,criado_em from studio_experimentos where conta_id=$1 order by criado_em desc,id desc limit 50',[contaId]);
}
async function registrar(contaId, escolha, retorno) {
  const val=Resultado.safeParse(retorno);
  if(!val.success || Object.keys(escolha).some(k=>val.data[k]!==escolha[k]) || JSON.stringify(val.data).length>30000)
    throw Object.assign(Error('Resultado local inválido.'),{status:502});
  const cliente=await pool.connect(), id=randomUUID();
  try {
    await cliente.query('begin');
    const dono=await cliente.query('select id from contas where id=$1 for update',[contaId]);
    if(!dono.rowCount) throw Object.assign(Error('Conta não encontrada.'),{status:401});
    const {rows:[row]}=await cliente.query('insert into studio_experimentos(id,conta_id,tipo,cenario,perfil,resultado) values($1,$2,$3,$4,$5,$6::jsonb) returning id,tipo,cenario,perfil,resultado,criado_em',
      [id,contaId,escolha.tipo,escolha.cenario,escolha.perfil,JSON.stringify(val.data)]);
    await cliente.query('delete from studio_experimentos where conta_id=$1 and id in (select id from studio_experimentos where conta_id=$1 order by criado_em desc,id desc offset 50)',[contaId]);
    await cliente.query('commit');return row;
  } catch(x) {await cliente.query('rollback').catch(()=>{});throw x;} finally {cliente.release();}
}

export function rotasStudio(pedeIa) {
  const r=Router(), vaga=portao(1);
  r.use((req,res,next)=>{
    if(!req.conta) return res.status(401).json({erro:'Entre na sua conta.'});
    if(!req.studio) return res.status(403).json({erro:'Studio reservado ao proprietário.'});
    next();
  });
  r.get('/resumo',async(_req,res)=>res.json(await pedeIa('/studio/resumo')));
  r.get('/experimentos',async(req,res)=>res.json(await listarStudio(req.conta.id)));
  r.post('/experimentos',async(req,res)=>{
    const parsed=Escolha.safeParse(req.body);
    if(!parsed.success) return res.status(422).json({erro:'Escolha apenas um cenário, perfil e teste predefinidos.'});
    const escolha=parsed.data;
    const row=await vaga.executar(async()=>registrar(req.conta.id,escolha,await pedeIa('/studio/experimento',escolha)));
    res.status(201).json(row);
  });
  r.delete('/experimentos/:id',async(req,res)=>{
    if(!z.uuid().safeParse(req.params.id).success) return res.status(422).json({erro:'Identificador inválido.'});
    const l=await q('delete from studio_experimentos where conta_id=$1 and id=$2 returning id',[req.conta.id,req.params.id]);
    res.status(l.length?200:404).json(l.length?{ok:true}:{erro:'Experimento não encontrado.'});
  });
  return r;
}
