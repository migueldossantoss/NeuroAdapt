# NeuroAdapt

Adapta textos para pessoas com TEA, TDAH, dislexia, surdez, baixa visão e deficiência intelectual. O texto pode virar uma história no mundo de que a pessoa gosta, com imagens e voz.

| Parte | Tecnologia | Pasta |
|---|---|---|
| Site | HTML, CSS, JavaScript, Tailwind e Bootstrap | `web/` |
| Servidor | Node.js com Express: login, contas, banco | `servidor/` |
| IA generativa e adaptação | Python com FastAPI | `ia/` |
| Banco de dados | PostgreSQL | `banco/` |
| Visão computacional para Libras | MediaPipe no navegador ([detalhes](docs/VISAO.md)) | `web/js/visao.js` |
| Aplicativo de celular | React Native | próxima etapa |

## Rodar no computador

Precisa do Docker. Copie `.env.exemplo` para `.env`, preencha e rode:

```bash
docker compose up --build
```

Abra <http://localhost:10000>.

## Publicar no Render

[Publicar](https://render.com/deploy?repo=https://github.com/migueldossantoss/NeuroAdapt/tree/fullstack). O `render.yaml` cria o site. Crie antes um PostgreSQL só para o NeuroAdapt, por exemplo no [Neon](https://neon.com), e cole o endereço dele em `DATABASE_URL`. Não use o banco de outro projeto. No Google Cloud, autorize o endereço `https://SEU-ENDERECO.onrender.com/auth/google/callback`.

## Segurança

Veja [SECURITY.md](SECURITY.md).

## Limites

- A IA pode errar: um adulto precisa ler a história antes de mostrar.
- A Câmera Libras não traduz frases e não substitui um intérprete.
- Não é um dispositivo médico e ainda não foi validado com usuários.

## Versão simples

`neuroadapt.py` é a versão de um arquivo só, que roda no computador sem banco: `python3 neuroadapt.py`.

## Créditos

Desenvolvido pela equipe **Vector AI**.

Detecção de mãos: [MediaPipe Hands](https://www.npmjs.com/package/@mediapipe/hands), Google, licença Apache 2.0. Dados de treino das letras: [BenardoKujava](https://github.com/BenardoKujava/Reconhecimento-de-Libras-em-Tempo-Real), licença MIT, em `docs/LICENCA-DADOS-LIBRAS.txt`.

Pictogramas: Sergio Palao, [ARASAAC](https://arasaac.org), propriedade do Governo de Aragão (Espanha), licença CC BY-NC-SA. São baixados durante o uso e só podem ser usados sem fins comerciais.

Ícones: [Lucide](https://lucide.dev), com a licença em `docs/LICENCA-ICONES-LUCIDE.txt`.
