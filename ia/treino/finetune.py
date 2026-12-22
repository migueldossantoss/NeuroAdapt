"""Preparação e treino LoRA opcional em modelo local existente, sem download.
Dataset demonstrativo fictício, não apto para promoção. Não executa treino por padrão.
"""
import argparse
import hashlib
import json
import os
from pathlib import Path

os.environ.update(HF_HUB_OFFLINE='1', TRANSFORMERS_OFFLINE='1', HF_DATASETS_OFFLINE='1',
                  HF_HUB_DISABLE_TELEMETRY='1', WANDB_DISABLED='true')
BASE=Path(__file__).resolve().parent / 'dataset.jsonl'
PERFIS={'tea','tdah','dislexia','visual','libras','di'}

def carregar(path=BASE):
    dados={k:[] for k in ('train','validation','test')}
    grupos={}; entradas=set()
    for linha in Path(path).read_text(encoding='utf8').splitlines():
        d=json.loads(linha)
        if set(d)!={'grupo','split','perfil','entrada','saida'} or d['split'] not in dados or d['perfil'] not in PERFIS:
            raise ValueError('Registro inválido.')
        if any(not isinstance(d[k],str) or not d[k].strip() or len(d[k])>6000 for k in ('grupo','entrada','saida')):
            raise ValueError('Registro vazio ou extenso.')
        if d['grupo'] in grupos and grupos[d['grupo']]!=d['split']: raise ValueError('Vazamento de grupo entre splits.')
        chave=hashlib.sha256(d['entrada'].strip().casefold().encode()).hexdigest()
        if chave in entradas: raise ValueError('Entrada duplicada.')
        entradas.add(chave); grupos[d['grupo']]=d['split']
        dados[d['split']].append(d)
    if not all(dados.values()): raise ValueError('Splits vazios.')
    return dados

def mensagens(d):
    return [{'role':'system','content':'Adapte um texto educacional fictício em português claro, sem mudar datas, números, condições ou negações.'},
            {'role':'user','content':f"Perfil: {d['perfil']}\nTexto: {d['entrada']}"},
            {'role':'assistant','content':d['saida']}]

def treinar(modelo, saida, dados):
    # Imports somente após autorização e checagem do modelo.
    import torch
    from transformers import AutoTokenizer, AutoModelForCausalLM, Trainer, TrainingArguments
    from peft import LoraConfig, get_peft_model
    if not torch.cuda.is_available(): raise RuntimeError('GPU CUDA local necessária para este ensaio LoRA.')
    tok=AutoTokenizer.from_pretrained(modelo,local_files_only=True,trust_remote_code=False)
    if not tok.chat_template: raise ValueError('Modelo precisa de chat template definido.')
    if tok.pad_token is None: tok.pad_token=tok.eos_token
    model=AutoModelForCausalLM.from_pretrained(modelo,local_files_only=True,trust_remote_code=False,torch_dtype=torch.float16)
    model=get_peft_model(model,LoraConfig(r=8,lora_alpha=16,lora_dropout=.05,task_type='CAUSAL_LM',target_modules='all-linear'))
    class Dados(torch.utils.data.Dataset):
        def __init__(self, linhas): self.linhas=linhas
        def __len__(self): return len(self.linhas)
        def __getitem__(self,i):
            m=mensagens(self.linhas[i])
            prefix=tok.apply_chat_template(m[:-1],tokenize=True,add_generation_prompt=True)
            ids=tok.apply_chat_template(m,tokenize=True,add_generation_prompt=False)
            if ids[:len(prefix)]!=prefix or len(ids)>1024 or len(ids)<=len(prefix):
                raise ValueError('Template incompatível, sequência longa ou sem resposta.')
            return {'input_ids':ids,'labels':[-100]*len(prefix)+ids[len(prefix):]}
    def collate(linhas):
        t=max(len(x['input_ids']) for x in linhas)
        return {k:torch.tensor([x[k]+[pad]*(t-len(x[k])) for x in linhas]) for k,pad in [('input_ids',tok.pad_token_id),('labels',-100)]} | {'attention_mask':torch.tensor([[1]*len(x['input_ids'])+[0]*(t-len(x['input_ids'])) for x in linhas])}
    trainer=Trainer(model=model,args=TrainingArguments(output_dir=str(saida),num_train_epochs=1,per_device_train_batch_size=1,per_device_eval_batch_size=1,report_to=[],save_strategy='no',logging_steps=1,seed=42),train_dataset=Dados(dados['train']),eval_dataset=Dados(dados['validation']),data_collator=collate)
    trainer.train()
    print(json.dumps({'validacao':trainer.evaluate()}))
    trainer.save_model(str(saida)); tok.save_pretrained(saida)

if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('--treinar-local',action='store_true');p.add_argument('--modelo',type=Path);p.add_argument('--saida',type=Path)
    a=p.parse_args(); dados=carregar()
    print(json.dumps({'dataset_ficticio':{k:len(v) for k,v in dados.items()},'treino':False}))
    if a.treinar_local:
        if not a.modelo or not a.modelo.is_dir() or not (a.modelo/'config.json').is_file() or not a.saida or a.saida.exists():
            p.error('Modelo local existente e saída nova são obrigatórios.')
        treinar(a.modelo.resolve(),a.saida.resolve(),dados)
