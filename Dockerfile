FROM node:22-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends poppler-utils unzip && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY --chown=node:node package*.json ./
RUN npm install --omit=optional --no-audit --no-fund && chown -R node:node /app
COPY --chown=node:node public ./public
COPY --chown=node:node src ./src
USER node
ENV PORT=3000
EXPOSE 3000
CMD ["node", "src/server.mjs"]
