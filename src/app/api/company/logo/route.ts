import { NextResponse } from "next/server";
import { getCompanyLogo } from "@/features/company/services/company.service";
import { getCurrentUser } from "@/server/auth/dal";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return new NextResponse("Unauthorized", { status: 401 });

  const logo = await getCompanyLogo();
  if (!logo) return new NextResponse("Not found", { status: 404 });

  return new NextResponse(new Uint8Array(logo.buffer), {
    headers: {
      "Content-Type": logo.mimeType,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}