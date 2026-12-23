import { NextResponse } from "next/server";
import { loadLetterheadFile } from "@/features/letterheads/services/letterhead.service";
import { getCurrentUser } from "@/server/auth/dal";
import { AppError, NotFoundError } from "@/server/errors";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return new NextResponse("Unauthorized", { status: 401 });

  const { id } = await params;

  try {
    const { buffer, mimeType } = await loadLetterheadFile(id);

    return new NextResponse(new Uint8Array(buffer), {
      headers: {
        "Content-Type": mimeType,
        // Berkas kop tidak pernah berubah untuk satu id, jadi aman di-cache oleh browser pengguna.
        "Cache-Control": "private, max-age=86400, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    if (error instanceof NotFoundError) return new NextResponse(error.message, { status: 404 });
    if (error instanceof AppError) return new NextResponse(error.message, { status: 500 });

    console.error("Letterhead file failed:", error);
    return new NextResponse("Gagal memuat gambar.", { status: 500 });
  }
}