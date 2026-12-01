# Build
FROM node:alpine AS builder

WORKDIR /app

COPY package*.json ./

RUN npm ci

COPY . .

RUN npm run build

# Solo dependencias de producción en la imagen final: el tooling de
# desarrollo (eslint, vitest, typescript, etc.) no debe llegar a runtime.
RUN npm prune --omit=dev

# Producción
FROM gcr.io/distroless/nodejs22-debian13

WORKDIR /app

ENV NODE_ENV=production

COPY --from=builder /app/package*.json ./
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/public ./public
COPY --from=builder /app/next.config.* ./

EXPOSE 3000

CMD ["node_modules/next/dist/bin/next", "start"]