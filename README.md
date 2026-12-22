# NeuroAdapt

Adapta textos em português (editais, avisos, consultas, comunicados) para seis perfis: TEA, TDAH, dislexia, Libras, leitor de tela e deficiência intelectual. Feito em Python com [NiceGUI](https://nicegui.io).

![Tela da história com hiperfoco](docs/tela-historia.png)

## Como abrir

```bash
python3 neuroadapt.py
```

Na primeira vez, o programa instala a NiceGUI em `~/.neuroadapt/venv` e depois abre em <http://localhost:10001>. Se essa porta estiver ocupada, ele usa a próxima livre e mostra o endereço no terminal. No Ubuntu, pode ser preciso rodar antes `sudo apt install python3-venv`.

## Perfil TEA

- **Verbal ou não verbal:** perguntas para conversar, ou botões com figuras que falam ao toque.
- **Sabe ler:** resumo literal e passo a passo.
- **Não sabe ler:** a família escreve o hiperfoco, e o texto vira uma história em páginas, com figuras e voz.

## IA (opcional)

Clique no botão do cérebro.

- **Groq:** gratuito, com limite diário. A chave é colada na janela do programa.
- **Ollama:** roda no próprio computador.

Sem IA, o programa usa regras prontas. Com IA, as datas, os horários e os valores da história são comparados com o texto original.

## História a partir do hiperfoco

Com a IA ligada, a história não lê o texto: ela leva a ideia do texto para dentro do mundo de que a pessoa gosta. Cada cena tem narração, imagens e o significado na vida real. "Assistir à história" passa as cenas sozinho, com voz, para quem não sabe ler.

## Privacidade

- Os dados e a chave ficam em `~/.neuroadapt/dados.json`, fora deste repositório.
- Com o Groq, o texto colado e o hiperfoco são enviados pela internet. O conteúdo do campo Nome não é.
- Para buscar as imagens, palavras soltas do texto são enviadas ao ARASAAC. Números, o nome da pessoa e o hiperfoco não são. Os desenhos ficam guardados no computador.
- No computador, o programa só abre em `localhost`. Para a internet, use o modo online descrito abaixo.

## Publicar no Render

[Publicar no Render](https://render.com/deploy?repo=https://github.com/migueldossantoss/NeuroAdapt/tree/render)

O `render.yaml` cria o serviço com Docker e pede a `GROQ_API_KEY`. Com `NEUROADAPT_ONLINE=1`:

- nada do visitante é gravado: ao fechar a página, tudo some;
- a chave da IA fica só no servidor, e a IA começa desligada;
- há limite de uso da IA por dia (`LIMITE_IA_DIA`) e por visitante (`LIMITE_IA_VISITANTE_HORA`).

### Entradas

| Quem | Conta | IA |
|---|---|---|
| Aluno | sem conta, nenhum dado pessoal pedido | desligada |
| Responsável | Google, 18 anos ou mais | opcional |
| Professor de apoio | Google, 18 anos ou mais | opcional |

### Login com o Google

1. No [Google Cloud](https://console.cloud.google.com/auth/clients), crie um cliente OAuth do tipo Aplicativo da Web.
2. Em URIs de redirecionamento autorizados, coloque `https://SEU-ENDERECO.onrender.com/auth/google/callback`.
3. No Render, em Environment, preencha `GOOGLE_CLIENT_ID` e `GOOGLE_CLIENT_SECRET`.

Sem essas duas variáveis, os adultos veem "Continuar sem conta". O site usa só `openid`, `email` e `profile`, e a conta fica em um cookie assinado por até 12 horas.

É uma demonstração. Antes de usar com alunos ou pacientes, avalie a LGPD, o ECA Digital (Lei 15.211/2025) e os termos dos serviços usados.

## Limites

- A Câmera Libras reconhece letras paradas e sinais ensinados. Não traduz frases e não substitui um intérprete. Veja [docs/VISAO.md](docs/VISAO.md).
- A glosa é aproximada.
- As histórias devem ser lidas por um adulto antes de serem mostradas.
- Não é um dispositivo médico e ainda não foi validado com usuários.

## Testes

```bash
pip install -r requirements.txt
python -m unittest discover -s testes
```

## Créditos

Detecção de mãos: [MediaPipe Hands](https://www.npmjs.com/package/@mediapipe/hands), Google, licença Apache 2.0. Dados de treino das letras: [BenardoKujava](https://github.com/BenardoKujava/Reconhecimento-de-Libras-em-Tempo-Real), licença MIT, em `docs/LICENCA-DADOS-LIBRAS.txt`.

Pictogramas: Sergio Palao, [ARASAAC](https://arasaac.org), propriedade do Governo de Aragão (Espanha), licença CC BY-NC-SA. São baixados durante o uso e só podem ser usados sem fins comerciais.

Ícones: [Lucide](https://lucide.dev), com a licença em `docs/LICENCA-ICONES-LUCIDE.txt`.
