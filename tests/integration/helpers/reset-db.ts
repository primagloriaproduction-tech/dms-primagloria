import type { PrismaClient } from "@/generated/prisma/client";

/** Urutan penghapusan mengikuti foreign key: dokumen dulu, baru kop, pihak, dan user. */
export async function resetDocumentTables(prisma: PrismaClient) {
  await prisma.auditLog.deleteMany();
  await prisma.documentFile.deleteMany();
  await prisma.bastDocument.deleteMany(); // item ikut terhapus (cascade)
  await prisma.purchaseOrder.deleteMany(); // item ikut terhapus (cascade)
  await prisma.bastLetterhead.deleteMany();
  await prisma.party.deleteMany(); // role ikut terhapus (cascade)
  await prisma.documentSequence.deleteMany();
  await prisma.numberingConfig.deleteMany();
  await prisma.companyProfile.deleteMany();
  await prisma.user.deleteMany();
}