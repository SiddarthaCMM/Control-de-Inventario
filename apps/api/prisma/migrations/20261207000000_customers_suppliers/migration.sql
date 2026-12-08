-- AlterTable
ALTER TABLE "products" ADD COLUMN     "supplierId" TEXT;

-- AlterTable
ALTER TABLE "vehicle_units" ADD COLUMN     "customerId" TEXT;

-- CreateTable
CREATE TABLE "suppliers" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "contactName" TEXT,
    "phone" TEXT,
    "email" TEXT,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "suppliers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "customers" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "phone" TEXT,
    "email" TEXT,
    "address" TEXT,
    "city" TEXT,
    "state" TEXT,
    "postalCode" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "customers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "vehicle_ownerships" (
    "id" TEXT NOT NULL,
    "unitId" TEXT NOT NULL,
    "customerId" TEXT NOT NULL,
    "source" TEXT NOT NULL DEFAULT 'SALE',
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "endedAt" TIMESTAMP(3),
    "actorType" TEXT NOT NULL DEFAULT 'USER',
    "actorId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "vehicle_ownerships_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "suppliers_name_key" ON "suppliers"("name");

-- CreateIndex
CREATE INDEX "customers_phone_idx" ON "customers"("phone");

-- CreateIndex
CREATE INDEX "vehicle_ownerships_unitId_startedAt_idx" ON "vehicle_ownerships"("unitId", "startedAt");

-- CreateIndex
CREATE INDEX "vehicle_ownerships_customerId_idx" ON "vehicle_ownerships"("customerId");

-- CreateIndex
CREATE INDEX "products_supplierId_idx" ON "products"("supplierId");

-- CreateIndex
CREATE INDEX "vehicle_units_customerId_idx" ON "vehicle_units"("customerId");

-- AddForeignKey
ALTER TABLE "products" ADD CONSTRAINT "products_supplierId_fkey" FOREIGN KEY ("supplierId") REFERENCES "suppliers"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vehicle_units" ADD CONSTRAINT "vehicle_units_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "customers"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vehicle_ownerships" ADD CONSTRAINT "vehicle_ownerships_unitId_fkey" FOREIGN KEY ("unitId") REFERENCES "vehicle_units"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vehicle_ownerships" ADD CONSTRAINT "vehicle_ownerships_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "customers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- ─────────────────────────────────────────────────────────────────────────────
-- Contrato v2.0: datos existentes y permisos del backend de Soporte.
-- ─────────────────────────────────────────────────────────────────────────────

-- 1) Cada moto que ya tenía dueño (customerName) pasa a la tabla de clientes, con su
--    registro en el historial. MATERIALIZED garantiza que el uuid generado sea el mismo
--    en el INSERT de clientes y en el del historial.
WITH src AS MATERIALIZED (
  SELECT "id"            AS unit_id,
         gen_random_uuid()::text AS customer_id,
         "customerName"  AS name,
         "customerPhone" AS phone,
         COALESCE("soldAt", "createdAt") AS started_at
  FROM "vehicle_units"
  WHERE "customerName" IS NOT NULL AND btrim("customerName") <> ''
),
new_customers AS (
  INSERT INTO "customers" ("id", "name", "phone", "updatedAt")
  SELECT customer_id, name, phone, CURRENT_TIMESTAMP FROM src
  RETURNING "id"
)
INSERT INTO "vehicle_ownerships" ("id", "unitId", "customerId", "source", "startedAt", "actorType")
SELECT gen_random_uuid()::text, unit_id, customer_id, 'MIGRATION', started_at, 'SYSTEM'
FROM src
WHERE customer_id IN (SELECT "id" FROM new_customers);

UPDATE "vehicle_units" v
SET "customerId" = o."customerId"
FROM "vehicle_ownerships" o
WHERE o."unitId" = v."id" AND o."endedAt" IS NULL AND v."customerId" IS NULL;

-- 2) El backend de Soporte (OmniDesk) ahora da de alta motos, dueños y refacciones,
--    y ve los datos del dueño (decisión de negocio del 2026-12-07, contrato v2.0).
UPDATE "devices"
SET "scopes" = ARRAY(
  SELECT DISTINCT unnest("scopes" || ARRAY['VEHICLE_CREATE', 'VEHICLE_SALE', 'PRODUCT_CREATE', 'CUSTOMER_DATA_READ'])
)
WHERE "name" = 'support-backend';
