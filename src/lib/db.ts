import "server-only";

import { attachDatabasePool } from "@vercel/functions";
import { Pool } from "pg";

let pool: Pool | undefined;

export function getDatabasePool(): Pool {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL belum diatur.");
  }

  if (!pool) {
    pool = new Pool({ connectionString });
    if (process.env.VERCEL) {
      attachDatabasePool(pool);
    }
  }

  return pool;
}
