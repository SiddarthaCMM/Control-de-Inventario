-- AlterTable
ALTER TABLE "device_requests" ADD COLUMN     "credentialDelivered" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "rejectionReason" TEXT;

-- CreateTable
CREATE TABLE "devices" (
    "id" TEXT NOT NULL,
    "installationId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "responsibleName" TEXT NOT NULL,
    "scopes" TEXT[],
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "credentialHash" TEXT NOT NULL,
    "credentialExpiresAt" TIMESTAMP(3) NOT NULL,
    "lastSeenAt" TIMESTAMP(3),
    "approvedById" TEXT NOT NULL,
    "approvedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revokedAt" TIMESTAMP(3),
    "revokedById" TEXT,
    "requestId" TEXT NOT NULL,

    CONSTRAINT "devices_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "devices_installationId_key" ON "devices"("installationId");

-- CreateIndex
CREATE UNIQUE INDEX "devices_requestId_key" ON "devices"("requestId");

-- CreateIndex
CREATE INDEX "devices_status_idx" ON "devices"("status");

-- AddForeignKey
ALTER TABLE "devices" ADD CONSTRAINT "devices_requestId_fkey" FOREIGN KEY ("requestId") REFERENCES "device_requests"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
