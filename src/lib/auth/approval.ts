import "server-only";

import { bacaDb, tulisDb } from "@/lib/db";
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

async function bacaStatus(userId: string): Promise<ApprovalStatus | undefined> {
  const [row] = await bacaDb<{ status: ApprovalStatus }>(
    "SELECT status FROM sig_user_approvals WHERE user_id = ?",
    [userId],
  );
  return row?.status;
}

export async function ensureUserApproval(
  user: AuthUserIdentity,
): Promise<ApprovalStatus> {
  if (isRootAdminUserId(user.id)) return "approved";
  if (!user.email) {
    throw new Error("Akun tidak memiliki email yang dapat digunakan.");
  }

  await tulisDb(
    `INSERT INTO sig_user_approvals (user_id, email, name, created_at)
     VALUES (?, ?, ?, UTC_TIMESTAMP())
     ON DUPLICATE KEY UPDATE email = VALUES(email), name = VALUES(name)`,
    [user.id, user.email.trim().toLocaleLowerCase("en-US"), user.name ?? ""],
  );
  const status = await bacaStatus(user.id);
  if (!status) {
    throw new Error("Status persetujuan pengguna tidak ditemukan.");
  }
  return status;
}

export async function isAdminUser(user: AuthUserIdentity): Promise<boolean> {
  if (isRootAdminUserId(user.id)) return true;

  return (await bacaStatus(user.id)) === "approved";
}
