# Kare64 — uygulama imajı (Next.js + Socket.io custom server)
FROM node:24-bookworm-slim

# Prisma'nın SQL Server bağlantısı için OpenSSL gerekli
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*

WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npx prisma generate && npm run build

ENV NODE_ENV=production \
    HOSTNAME=0.0.0.0 \
    PORT=3000
EXPOSE 3000

# Açılışta bekleyen migration'ları uygula, sonra sunucuyu başlat.
# (.env dosyası imaja girmez; değişkenler docker-compose'dan gelir)
CMD ["sh", "-c", "npx prisma migrate deploy && npx tsx server.ts --production"]
