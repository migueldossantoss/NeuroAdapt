# Fase 5 — RAG, Fine-tuning e ilustrações multimodais

Base: 9b5d231c41859ee16d9822dd514ac813204209e8 (Fase 4).
Sem merge, deploy, alterações no banco de produção, treinamento real ou chamadas externas.

## IA-01 — RAG local incorporado

ia/rag.py recupera até três diretrizes de uma base editorial estática versionada (dez registros), por perfil, tarefa e sobreposição de termos. O contexto entra em mensagem de sistema na adaptação e história e integrada na conversa. Os IDs de diretrizes são retornados como metadados de recuperação. O texto do usuário não entra no índice; não há persistência de consultas, embeddings externos nem acesso a prontuários.
É RAG lexical, não RAG vetorial, e as diretrizes são orientações editoriais originais pendentes de revisão por educadores, não referências clínicas ou fontes de fatos do texto. Não confundir recuperação com verificação de veracidade.

## IA-02 — Fine-tuning local opcional (preparação)

ia/treino/dataset.jsonl é uma amostra inteiramente fictícia (6 treino, 2 validação, 2 teste), separada por grupo e sem duplicatas. O script valida os splits e prepara mensagens. O pipeline opcional utiliza Transformers e PEFT LoRA, limita a sequência, mascara o prompt na loss, mantém avaliação separada, salva adaptador local e não busca modelos online. O conjunto piloto é pequeno demais para obter qualidade de produção.
Validação executada:
```bash
python3 ia/treino/finetune.py
```
Treino futuro exclusivamente local, com modelo aberto de licença compatível já disponível, CUDA, PyTorch, Transformers e PEFT previamente instalados:
```bash
python3 ia/treino/finetune.py --treinar-local --modelo /caminho/modelo-local --saida /caminho/novo-adaptador
```
Não foi executado: ambiente não possui as dependências/modelo local necessário. Não há pesos ajustados, métricas pós-treino ou modelo integrado à Groq. Nunca treinar com dados de alunos, diagnósticos, câmera ou conversas. Antes de treino de qualidade, criar conjunto revisado e licenciado, separar avaliação por cenário, comparar base/LoRA e avaliar omissões, negações, datas, segurança, linguagem respeitosa e revisão humana. O split test não participa do treinamento.

## IA-03 — Nano Banana 3

Modelo Google Gemini Platform: gemini-nano-banana-3. Adaptador REST usa endpoint global generateContent documentado:
https://docs.cloud.google.com/gemini/platform/models/guides/gemini-nano-banana-3
https://docs.cloud.google.com/gemini/platform/models/gemini/nano-banana-3

O gerador de texto continua Groq/regras; Nano Banana cuida da imagem. A interface permite que um adulto escolha um tema fixo para ilustrar a história, sem enviar texto, nome, foto, hiperfoco ou diagnóstico. Não é geração automática por cena nem consistência de personagem validada. A imagem é pré-visualizada na memória da página, não integra o código compartilhado nem o banco; não há bucket, fila paga ou armazenamento externo próprio.
O recurso fica desabilitado por padrão. Dois controles explícitos (NANO_BANANA_ATIVO e NANO_BANANA_CUSTO_AUTORIZADO) devem estar ambos em 1 para habilitar, além de projeto e token OAuth de acesso do Gemini Platform. O client ID/secret de login Google não substitui essa credencial. Token de curta duração, não armazenar no Git; integração de renovação de credencial e IAM mínimo ainda pendente. A API de imagem pode ser tarifada; orçamento real e habilitação só com aprovação separada. Não definir esses valores no Render nesta fase.
Limites: 1 chamada simultânea por instância, 2 imagens por adulto por dia e 5 globais por dia persistentes; controles locais são limites de uso, não garantia de custo zero quando o serviço for ativado. Valida tema/estilo por enum, restringe host e modelo, impede redirects, limita tempo e tamanho de resposta, aceita somente PNG/JPEG com assinatura. Sem retry automático. A imagem contém alt genérico pelo tema e exige revisão do adulto.

## IA-04 — Próximas evoluções

- RAG vetorial e híbrido, embeddings locais, índice de documentos aprovados com metadados, citabilidade, versionamento e permissões por escopo. Não importar dados de estudantes.
- Avaliação offline de recuperação (recall@k), qualidade factual, rubrica pedagógica e ataques de prompt injection, benchmark base vs LoRA e registro de modelos; não declarar resultados inexistentes.
- Pipeline de geração por cena, consistência visual com personagens originais, revisão de imagens, alt text revisado, modo pictograma e fallback local. Antes de ativar, validar direitos, adequação etária, custos e latência.
- MLOps local: versionamento de dados, reprodutibilidade, monitoramento agregado e rollback; homologar antes de produção.

## Ensaios

Python: 20 testes, incluindo cinco novos testes RAG, prompt simulado, bloqueio da rede Nano Banana, imagem fictícia e separação de dados. Node: regressão de autorização e feature flag de imagem além das suítes anteriores. Build web aprovado. Sem treinamento, imagem real, uso de GPU paga, chamada à Google/Groq, deploy ou migração em produção.
