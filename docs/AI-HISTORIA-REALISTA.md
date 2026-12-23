# Narrativa visual fotorrealista — Nano Banana 3

A história continua sendo construída pelo NeuroAdapt. O endpoint autenticado
`POST /api/historia-realista` recebe de um a quatro temas em ordem:

```json
{"conceitos":["mochila","escola","livro"],"revisao":true}
```

O serviço interno usa o modelo Vertex AI `gemini-nano-banana-3` por REST
`generateContent`, solicitando uma imagem 1K 16:9 em uma única operação.
Os painéis são uma interpretação fictícia e podem errar a ordem ou detalhes.
A interface exibe o texto original separadamente e pede revisão. Os temas
são selecionados no navegador, sem transmitir nomes, hiperfoco, fotos ou
narrativa ao Google; cenas além da quarta permanecem disponíveis em texto.
A imagem não é armazenada nem compartilhada por código.

A rota exige sessão de adulto, revisão explícita, lista fechada de temas,
segredo interno, concorrência 1 e as mesmas cotas das ilustrações existentes
(2 por conta e 5 globais por dia). Não cria tabelas nem serviços.

Por padrão permanece desativada. A ativação exige autorização de custo e
projeto Google Cloud habilitado para Vertex AI, com credencial OAuth de
acesso ao modelo. As variáveis existentes são NANO_BANANA_ATIVO,
NANO_BANANA_CUSTO_AUTORIZADO, NANO_BANANA_PROJETO e NANO_BANANA_TOKEN.
O token é temporário; antes de uso contínuo deve-se configurar renovação
segura. As credenciais do login Google não substituem essa credencial.
Nenhuma chamada real é exigida pelos testes. O plano gratuito do Render
não torna gratuita a API externa.
