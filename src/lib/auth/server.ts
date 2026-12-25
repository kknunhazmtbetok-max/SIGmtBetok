import "server-only";

import { createHash } from "node:crypto";
import { betterAuth, type BetterAuthOptions } from "better-auth";
import { getMigrations } from "better-auth/db/migration";
import { headers } from "next/headers";
import { getPool } from "@/lib/db";

async function buatAuth() {
  const pool = await getPool();
  const options = {
    database: pool,
    // Tanpa BETTER_AUTH_SECRET, kunci diturunkan dari DATABASE_URL yang juga rahasia.
    secret:
      process.env.BETTER_AUTH_SECRET ??
      createHash("sha256").update(`sig-auth:${process.env.DATABASE_URL}`).digest("hex"),
    baseURL: { allowedHosts: ["sig.oypoint.online", "localhost:*"], protocol: "auto" },
    // Tidak langsung masuk: akun baru menunggu persetujuan administrator.
    emailAndPassword: { enabled: true, autoSignIn: false },
  } satisfies BetterAuthOptions;
  const { runMigrations } = await getMigrations(options);
  await runMigrations();
  return betterAuth(options);
}

let auth: ReturnType<typeof buatAuth> | undefined;

export function getAuthServer() {
  auth ??= buatAuth().catch((error) => {
    auth = undefined; // Coba lagi pada permintaan berikutnya.
    throw error;
  });
  return auth;
}

export async function getSession() {
  return (await getAuthServer()).api.getSession({ headers: await headers() });
}
