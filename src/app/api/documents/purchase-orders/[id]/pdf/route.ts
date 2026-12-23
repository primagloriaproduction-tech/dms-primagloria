import { NextResponse } from "next/server";
import { getPoPdf } from "@/features/purchase-order/services/po-pdf.service";
import { getCurrentUser } from "@/server/auth/dal";
import { AppError, NotFoundError } from "@/server/errors";


export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return new NextResponse("Unauthorized", { status: 401 });

  const { id } = await params;
  const disposition =
    new URL(request.url).searchParams.get("download") === "1" ? "attachment" : "inline";

  try {
    const { buffer, fileName } = await getPoPdf(id, { userId: user.id, disposition });

    return new NextResponse(new Uint8Array(buffer), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `${disposition}; filename="${fileName}"`,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    if (error instanceof NotFoundError) return new NextResponse(error.message, { status: 404 });
    if (error instanceof AppError) {
      // Masalah arsip (hilang atau rusak) adalah kesalahan server, bukan kesalahan permintaan.
      const status = error.code.startsWith("ARCHIVE_") ? 500 : 400;
      return new NextResponse(error.message, { status });
    }

    console.error("PDF generation failed:", error);
    return new NextResponse("Gagal membuat PDF.", { status: 500 });
  }
}