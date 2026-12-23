# 1. monta o site
FROM node:22-bookworm-slim AS web
WORKDIR /w/web
COPY web/package*.json ./
RUN npm ci --ignore-scripts
COPY ia/nucleo.py /w/ia/nucleo.py
COPY web/ ./
RUN npm run build
# 2. dependências do servidor
FROM node:22-bookworm-slim AS servidor
WORKDIR /s
COPY servidor/package*.json ./
RUN npm ci --omit=dev --ignore-scripts
# 3. imagem final, sem npm e sem usuário root
FROM python:3.13-slim-bookworm
ENV NODE_ENV=production PYTHONUNBUFFERED=1 PYTHONDONTWRITEBYTECODE=1 PASTA_IMAGENS=/tmp/imagens
COPY --from=web /usr/local/bin/node /usr/local/bin/node
WORKDIR /app
COPY ia/requirements.txt ia/requirements.txt
RUN pip install --no-cache-dir -r ia/requirements.txt && useradd --create-home app
COPY ia/main.py ia/agentes.py ia/nucleo.py ia/privacidade.py ia/rag.py ia/avaliar_rag.py ia/nano_banana.py ia/studio.py ia/
COPY ia/treino/dados.py ia/treino/dataset.jsonl ia/treino/
COPY banco/ banco/
COPY servidor/package.json servidor/iniciar.js servidor/
COPY servidor/src/ servidor/src/
COPY --from=servidor /s/node_modules servidor/node_modules
COPY --from=web /w/web/dist web/dist
USER app
EXPOSE 10000
CMD ["node", "servidor/iniciar.js"]
