import { getSessionCookie } from "better-auth/cookies";
import { NextResponse, type NextRequest } from "next/server";

// Pengalihan cepat saja; sesi dan izin tetap diperiksa di layout admin dan API.
export default function proxy(request: NextRequest) {
  return getSessionCookie(request)
    ? NextResponse.next()
    : NextResponse.redirect(new URL("/auth/sign-in", request.url));
}

export const config = {
  matcher: ["/admin/:path*"],
};
