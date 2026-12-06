# Backend (NestJS + Prisma 7) - çok aşamalı imaj
# NOT: Bu dosya geliştirme ortamında (Docker daemon yok) ÇALIŞTIRILIP DOĞRULANMADI.
FROM node:24-slim AS build
# Prisma motoru için openssl gerekir
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
# Prisma client üretilir (src/generated/prisma), sonra TypeScript derlenir (dist/)
RUN npx prisma generate && npm run build

FROM node:24-slim AS run
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /app
ENV NODE_ENV=production
# devDependencies (tsx) bilinçli olarak kalır: `npm run seed` konteynerde çalışabilsin
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY --from=build /app/src/generated ./src/generated
COPY --from=build /app/prisma ./prisma
COPY --from=build /app/prisma7.config.ts /app/package.json /app/tsconfig.json ./
EXPOSE 3000
# Açılışta bekleyen migration'lar uygulanır, sonra API başlar
CMD ["sh", "-c", "npx prisma migrate deploy && node dist/main"]
