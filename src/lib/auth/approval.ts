import "server-only";

import { getDatabasePool } from "@/lib/db";
import { isRootAdminUserId } from "@/lib/auth/admin";

export type ApprovalStatus = "pending" | "approved" | "rejected";

export type AuthUserIdentity = {
  id: string;
  email: string | null;
  name: string | null;
};

export type UserApproval = {
  userId: string;
  email: string;
  name: string;
  status: ApprovalStatus;
  createdAt: string;
  reviewedAt: string | null;
  reviewedBy: string | null;
};

export async function ensureUserApproval(
  user: AuthUserIdentity,
): Promise<ApprovalStatus> {
  if (isRootAdminUserId(user.id)) return "approved";
  if (!user.email) {
    throw new Error("Akun tidak memiliki email yang dapat digunakan.");
  }

  const result = await getDatabasePool().query<{ status: ApprovalStatus }>(
    `INSERT INTO sig_user_approvals (user_id, email, name)
     VALUES ($1, $2, $3)
     ON CONFLICT (user_id) DO UPDATE
       SET email = EXCLUDED.email, name = EXCLUDED.name
     RETURNING status`,
    [user.id, user.email.trim().toLocaleLowerCase("en-US"), user.name ?? ""],
  );
  const status = result.rows[0]?.status;
  if (!status) {
    throw new Error("Status persetujuan pengguna tidak ditemukan.");
  }
  return status;
}

export async function isAdminUser(user: AuthUserIdentity): Promise<boolean> {
  if (isRootAdminUserId(user.id)) return true;

  const result = await getDatabasePool().query<{ status: ApprovalStatus }>(
    `SELECT status
     FROM sig_user_approvals
     WHERE user_id = $1`,
    [user.id],
  );
  return result.rows[0]?.status === "approved";
}
