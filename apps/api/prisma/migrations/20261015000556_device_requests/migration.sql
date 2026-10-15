-- CreateTable
CREATE TABLE "device_requests" (
    "id" TEXT NOT NULL,
    "installationId" TEXT NOT NULL,
    "deviceName" TEXT NOT NULL,
    "responsibleName" TEXT NOT NULL,
    "note" TEXT,
    "photo" BYTEA,
    "photoMime" TEXT,
    "photoSize" INTEGER,
    "requestSecretHash" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "resolvedAt" TIMESTAMP(3),
    "resolvedById" TEXT,

    CONSTRAINT "device_requests_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "device_requests_installationId_status_idx" ON "device_requests"("installationId", "status");

-- AddForeignKey
ALTER TABLE "device_requests" ADD CONSTRAINT "device_requests_resolvedById_fkey" FOREIGN KEY ("resolvedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
