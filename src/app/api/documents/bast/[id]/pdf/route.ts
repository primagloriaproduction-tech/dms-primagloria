import { NextResponse } from "next/server";
import { getBastPdf } from "@/features/bast/services/bast-pdf.service";
import { getCurrentUser } from "@/server/auth/dal";
import { AppError, NotFoundError } from "@/server/errors";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return new NextResponse("Unauthorized", { status: 401 });

  const { id } = await params;
  const disposition =
    new URL(request.url).searchParams.get("download") === "1" ? "attachment" : "inline";
  try {
    const { buffer, fileName } = await getBastPdf(id, { userId: user.id, disposition });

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
    if (error instanceof AppError) return new NextResponse(error.message, { status: 500 });

    console.error("PDF generation failed:", error);
    return new NextResponse("Gagal membuat PDF.", { status: 500 });
  }
}