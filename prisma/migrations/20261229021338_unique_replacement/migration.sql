/*
  Warnings:

  - A unique constraint covering the columns `[replacesId]` on the table `BastDocument` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[replacesId]` on the table `PurchaseOrder` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateIndex
CREATE UNIQUE INDEX "BastDocument_replacesId_key" ON "BastDocument"("replacesId");

-- CreateIndex
CREATE UNIQUE INDEX "PurchaseOrder_replacesId_key" ON "PurchaseOrder"("replacesId");
