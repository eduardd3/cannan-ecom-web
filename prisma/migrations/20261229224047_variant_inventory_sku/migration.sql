-- AlterTable
ALTER TABLE "ProductVariant" ADD COLUMN     "inventorySku" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "ProductVariant_inventorySku_key" ON "ProductVariant"("inventorySku");

