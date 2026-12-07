import "server-only";

import { createNeonAuth } from "@neon/auth/next/server";

type NeonAuth = ReturnType<typeof createNeonAuth>;

let cachedAuth: NeonAuth | undefined;

/**
 * Create the Neon Auth server instance on first use.
 *
 * Instantiating it at module scope makes `next build` fail while Next.js
 * collects route configuration if runtime-only environment variables are not
 * available at build time (for example, on Vercel). Deferring creation keeps
 * the build independent of runtime secrets.
 */
export function getAuthServer(): NeonAuth {
  if (cachedAuth) {
    return cachedAuth;
  }

  const baseUrl = process.env.NEON_AUTH_BASE_URL;
  const secret = process.env.NEON_AUTH_COOKIE_SECRET;

  if (!baseUrl || !secret) {
    throw new Error(
      "Konfigurasi Neon Auth belum lengkap: atur NEON_AUTH_BASE_URL dan NEON_AUTH_COOKIE_SECRET.",
    );
  }

  cachedAuth = createNeonAuth({
    baseUrl,
    cookies: { secret },
  });

  return cachedAuth;
}
