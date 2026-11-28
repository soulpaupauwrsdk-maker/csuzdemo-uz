# CSUZDEMO (csuzdemo.uz) — Production Single-Container Build (Node 24 + CS2 DemoParser2)
FROM node:24-slim AS builder

WORKDIR /app
COPY frontend/package*.json ./frontend/
COPY backend/package*.json ./backend/
RUN npm --prefix frontend ci && npm --prefix backend ci

COPY frontend ./frontend
COPY backend ./backend
RUN npm --prefix frontend run build && npm --prefix backend run build

FROM node:24-slim AS runner
WORKDIR /app/backend
ENV NODE_ENV=production
ENV PORT=4000

RUN apt-get update && apt-get install -y --no-install-recommends ffmpeg && rm -rf /var/lib/apt/lists/*

COPY backend/package*.json ./
RUN npm ci --omit=dev
COPY --from=builder /app/backend/dist ./dist
COPY --from=builder /app/frontend/dist ../frontend/dist

EXPOSE 4000
CMD ["node", "dist/index.js"]
