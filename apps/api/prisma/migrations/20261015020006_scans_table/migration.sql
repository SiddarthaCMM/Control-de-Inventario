-- CreateTable
CREATE TABLE "scans" (
    "id" TEXT NOT NULL,
    "rawValue" TEXT NOT NULL,
    "normalizedValue" TEXT NOT NULL,
    "format" TEXT,
    "kind" TEXT NOT NULL DEFAULT 'UNKNOWN',
    "productId" TEXT,
    "vehicleId" TEXT,
    "actorType" TEXT NOT NULL DEFAULT 'DEVICE',
    "actorId" TEXT NOT NULL,
    "scannedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "clientScanId" TEXT,

    CONSTRAINT "scans_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "scans_clientScanId_key" ON "scans"("clientScanId");

-- CreateIndex
CREATE INDEX "scans_actorId_idx" ON "scans"("actorId");
