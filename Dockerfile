# ── Dependencies ────────────────────────────────────────────────────────────
FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
COPY server/package.json ./server/
COPY client/package.json ./client/
RUN npm ci --no-audit --no-fund

# ── Client build ────────────────────────────────────────────────────────────
FROM deps AS build
COPY client ./client
COPY shared ./shared
RUN npm run build --workspace client

# ── Runtime ─────────────────────────────────────────────────────────────────
FROM node:22-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production \
    PORT=4000

COPY package.json package-lock.json ./
COPY server/package.json ./server/
COPY client/package.json ./client/
RUN npm ci --omit=dev --no-audit --no-fund \
    && npm cache clean --force

COPY server ./server
COPY shared ./shared
COPY --from=build /app/client/dist ./client/dist

RUN mkdir -p /app/server/storage/thumbnails \
    && chown -R node:node /app/server/storage

USER node
EXPOSE 4000

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||4000)+'/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "server/src/server.js"]
