import type { NextRequest } from "next/server";
import { getAuthServer } from "@/lib/auth/server";

type AuthMiddleware = ReturnType<
  ReturnType<typeof getAuthServer>["middleware"]
>;

let cachedMiddleware: AuthMiddleware | undefined;

export default function proxy(request: NextRequest) {
  cachedMiddleware ??= getAuthServer().middleware({
    loginUrl: "/auth/sign-in",
  });

  return cachedMiddleware(request);
}

export const config = {
  matcher: ["/admin/:path*"],
};
