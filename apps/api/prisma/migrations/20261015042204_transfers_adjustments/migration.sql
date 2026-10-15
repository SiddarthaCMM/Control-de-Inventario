-- AlterTable
ALTER TABLE "movements" ADD COLUMN     "transferId" TEXT;

-- AlterTable
ALTER TABLE "vehicle_events" ADD COLUMN     "transferId" TEXT;

-- CreateIndex
CREATE INDEX "movements_transferId_idx" ON "movements"("transferId");

-- CreateIndex
CREATE INDEX "vehicle_events_transferId_idx" ON "vehicle_events"("transferId");
