import { NextResponse, type NextRequest } from "next/server";
import { getSessionCookie } from "better-auth/cookies";

// Pengecekan awal saja (ada/tidaknya cookie). Validasi sebenarnya ada di DAL.
export function proxy(request: NextRequest) {
  if (!getSessionCookie(request)) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("callbackUrl", request.nextUrl.pathname);
    return NextResponse.redirect(loginUrl);
  }
  return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/purchase-orders/:path*",
    "/bast/:path*",
    "/parties/:path*",
    "/settings/:path*",
  ],
};