/*
  Warnings:

  - A unique constraint covering the columns `[bastDocumentId,kind]` on the table `DocumentFile` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateEnum
CREATE TYPE "BastType" AS ENUM ('GOODS', 'WORK', 'SERVICES');

-- CreateEnum
CREATE TYPE "CompanySide" AS ENUM ('HANDOVER', 'RECEIVER', 'NONE');

-- CreateEnum
CREATE TYPE "LetterheadScope" AS ENUM ('LIBRARY', 'DOCUMENT_ONLY');

-- CreateEnum
CREATE TYPE "LetterheadAlignment" AS ENUM ('LEFT', 'CENTER', 'RIGHT');

-- AlterTable
ALTER TABLE "DocumentFile" ADD COLUMN     "bastDocumentId" TEXT;

-- CreateTable
CREATE TABLE "BastLetterhead" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "scope" "LetterheadScope" NOT NULL DEFAULT 'LIBRARY',
    "storageKey" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "fileSizeBytes" INTEGER NOT NULL,
    "widthPx" INTEGER NOT NULL,
    "heightPx" INTEGER NOT NULL,
    "sha256" TEXT NOT NULL,
    "widthMm" DECIMAL(6,2) NOT NULL DEFAULT 170,
    "alignment" "LetterheadAlignment" NOT NULL DEFAULT 'CENTER',
    "marginTopMm" DECIMAL(6,2) NOT NULL DEFAULT 10,
    "gapBottomMm" DECIMAL(6,2) NOT NULL DEFAULT 8,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "isDefault" BOOLEAN NOT NULL DEFAULT false,
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BastLetterhead_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BastDocument" (
    "id" TEXT NOT NULL,
    "type" "BastType" NOT NULL,
    "status" "DocumentStatus" NOT NULL DEFAULT 'DRAFT',
    "numberingMethod" "NumberingMethod" NOT NULL DEFAULT 'AUTO',
    "documentNumber" TEXT,
    "documentDate" DATE NOT NULL,
    "location" TEXT,
    "statement" TEXT,
    "notes" TEXT,
    "companySide" "CompanySide" NOT NULL DEFAULT 'NONE',
    "companySnapshot" JSONB,
    "handoverPartyId" TEXT,
    "handoverSnapshot" JSONB NOT NULL,
    "handoverName" TEXT NOT NULL,
    "handoverSignerName" TEXT,
    "handoverSignerTitle" TEXT,
    "receiverPartyId" TEXT,
    "receiverSnapshot" JSONB NOT NULL,
    "receiverName" TEXT NOT NULL,
    "receiverSignerName" TEXT,
    "receiverSignerTitle" TEXT,
    "typeDetails" JSONB,
    "referenceFields" JSONB,
    "letterheadId" TEXT,
    "letterheadSnapshot" JSONB,
    "issuingStartedAt" TIMESTAMP(3),
    "issuedAt" TIMESTAMP(3),
    "issuedById" TEXT,
    "cancelledAt" TIMESTAMP(3),
    "cancelledById" TEXT,
    "cancelReason" TEXT,
    "replacesId" TEXT,
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BastDocument_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BastItem" (
    "id" TEXT NOT NULL,
    "bastDocumentId" TEXT NOT NULL,
    "lineNo" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "quantity" DECIMAL(18,3),
    "unit" TEXT,
    "notes" TEXT,
    "attributes" JSONB,

    CONSTRAINT "BastItem_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "BastLetterhead_storageKey_key" ON "BastLetterhead"("storageKey");

-- CreateIndex
CREATE INDEX "BastLetterhead_scope_isActive_idx" ON "BastLetterhead"("scope", "isActive");

-- CreateIndex
CREATE UNIQUE INDEX "BastDocument_documentNumber_key" ON "BastDocument"("documentNumber");

-- CreateIndex
CREATE INDEX "BastDocument_status_documentDate_idx" ON "BastDocument"("status", "documentDate");

-- CreateIndex
CREATE INDEX "BastDocument_documentDate_idx" ON "BastDocument"("documentDate");

-- CreateIndex
CREATE INDEX "BastDocument_handoverName_idx" ON "BastDocument"("handoverName");

-- CreateIndex
CREATE INDEX "BastDocument_receiverName_idx" ON "BastDocument"("receiverName");

-- CreateIndex
CREATE INDEX "BastDocument_handoverPartyId_idx" ON "BastDocument"("handoverPartyId");

-- CreateIndex
CREATE INDEX "BastDocument_receiverPartyId_idx" ON "BastDocument"("receiverPartyId");

-- CreateIndex
CREATE INDEX "BastDocument_letterheadId_idx" ON "BastDocument"("letterheadId");

-- CreateIndex
CREATE INDEX "BastDocument_type_status_idx" ON "BastDocument"("type", "status");

-- CreateIndex
CREATE INDEX "BastDocument_createdAt_idx" ON "BastDocument"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "BastItem_bastDocumentId_lineNo_key" ON "BastItem"("bastDocumentId", "lineNo");

-- CreateIndex
CREATE UNIQUE INDEX "DocumentFile_bastDocumentId_kind_key" ON "DocumentFile"("bastDocumentId", "kind");

-- AddForeignKey
ALTER TABLE "DocumentFile" ADD CONSTRAINT "DocumentFile_bastDocumentId_fkey" FOREIGN KEY ("bastDocumentId") REFERENCES "BastDocument"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BastLetterhead" ADD CONSTRAINT "BastLetterhead_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BastDocument" ADD CONSTRAINT "BastDocument_handoverPartyId_fkey" FOREIGN KEY ("handoverPartyId") REFERENCES "Party"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BastDocument" ADD CONSTRAINT "BastDocument_receiverPartyId_fkey" FOREIGN KEY ("receiverPartyId") REFERENCES "Party"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BastDocument" ADD CONSTRAINT "BastDocument_letterheadId_fkey" FOREIGN KEY ("letterheadId") REFERENCES "BastLetterhead"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BastDocument" ADD CONSTRAINT "BastDocument_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BastDocument" ADD CONSTRAINT "BastDocument_replacesId_fkey" FOREIGN KEY ("replacesId") REFERENCES "BastDocument"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BastItem" ADD CONSTRAINT "BastItem_bastDocumentId_fkey" FOREIGN KEY ("bastDocumentId") REFERENCES "BastDocument"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Hanya satu kop default untuk library
CREATE UNIQUE INDEX "one_default_letterhead"
  ON "BastLetterhead" ("isDefault")
  WHERE "isDefault" = true AND "scope" = 'LIBRARY';

-- File dokumen dimiliki tepat satu dokumen (PO atau BAST)
ALTER TABLE "DocumentFile"
  ADD CONSTRAINT "document_file_one_owner"
  CHECK (("purchaseOrderId" IS NOT NULL)::int + ("bastDocumentId" IS NOT NULL)::int = 1);

-- Dokumen yang sudah keluar dari DRAFT wajib punya nomor
ALTER TABLE "BastDocument"
  ADD CONSTRAINT "bast_number_required_after_draft"
  CHECK ("status" = 'DRAFT' OR "documentNumber" IS NOT NULL);

-- Kuantitas item BAST, bila diisi, harus positif
ALTER TABLE "BastItem"
  ADD CONSTRAINT "bast_item_quantity_valid"
  CHECK ("quantity" IS NULL OR "quantity" > 0);

-- Ukuran file dan pengaturan render kop masuk akal
ALTER TABLE "BastLetterhead"
  ADD CONSTRAINT "letterhead_values_valid"
  CHECK ("widthMm" > 0 AND "marginTopMm" >= 0 AND "gapBottomMm" >= 0
         AND "widthPx" > 0 AND "heightPx" > 0 AND "fileSizeBytes" > 0);
