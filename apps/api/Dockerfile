# API de Inventario. Contexto: apps/api
#   docker build -t inventory-api apps/api
# Al arrancar aplica las migraciones de Prisma (migrate deploy) y luego inicia la API.
# La semilla (SeedService) crea superadmin y datos de demostración si faltan.
# El build deja main.js en dist/src/ porque prisma/ está fuera de src/ (rootDir común).
FROM node:22-slim

# Prisma necesita OpenSSL en la imagen.
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npx prisma generate && npm run build

ENV PORT=3001
EXPOSE 3001

HEALTHCHECK --interval=10s --timeout=5s --start-period=40s --retries=6 \
  CMD node -e "fetch('http://localhost:'+(process.env.PORT||3001)+'/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["sh", "-c", "npx prisma migrate deploy && node dist/src/main.js"]
