import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { cancelPo } from "@/features/purchase-order/services/po-cancel.service";
import { createPoDraft } from "@/features/purchase-order/services/po-draft.service";
import { issuePo } from "@/features/purchase-order/services/po-issue.service";
import { getPoPdf } from "@/features/purchase-order/services/po-pdf.service";
import { sha256Hex } from "@/lib/hash";
import { prisma } from "@/server/db";
import { ConflictError } from "@/server/errors";
import { makeInput, seedCompany, seedNumbering } from "./helpers/po-fixtures";
import { resetDocumentTables } from "./helpers/reset-db";
import { createPoReplacement } from "@/features/purchase-order/services/po-replacement.service";

let userId: string;

beforeEach(async () => {
  await resetDocumentTables(prisma);
  const user = await prisma.user.create({ data: { name: "Tester", email: "tester@test.local" } });
  userId = user.id;
  await seedCompany();
  await seedNumbering();
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("cancelPo", () => {
  it("membatalkan dokumen terbit dan menyajikan salinan berstempel", async () => {
    const { id, version } = await createPoDraft(userId, makeInput({}));
    await issuePo(userId, id, version);

    await cancelPo(userId, id, "Salah vendor");

    const po = await prisma.purchaseOrder.findUniqueOrThrow({ where: { id }, include: { files: true } });
    expect(po).toMatchObject({ status: "CANCELLED", cancelReason: "Salah vendor" });

    const pdf = await getPoPdf(id, { userId, disposition: "attachment" });
    expect(pdf.fileName).toContain("DIBATALKAN");
    expect(sha256Hex(pdf.buffer)).not.toBe(po.files[0].sha256);
  }, 60_000);

  it("menolak membatalkan draft", async () => {
    const { id } = await createPoDraft(userId, makeInput({}));
    await expect(cancelPo(userId, id, "Salah input")).rejects.toBeInstanceOf(ConflictError);
  });

  it("membuat satu draft pengganti saja", async () => {
    const { id, version } = await createPoDraft(userId, makeInput({}));
    await issuePo(userId, id, version);
    await cancelPo(userId, id, "Salah harga");

    const draft = await createPoReplacement(userId, id);

    const copy = await prisma.purchaseOrder.findUniqueOrThrow({ where: { id: draft.id } });
    expect(copy).toMatchObject({ status: "DRAFT", documentNumber: null, replacesId: id });
    await expect(createPoReplacement(userId, id)).rejects.toBeInstanceOf(ConflictError);
  }, 60_000);
});