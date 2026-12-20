import { getAuthServer } from "@/lib/auth/server";
import {
  isAdminUser,
  type ApprovalStatus,
  type UserApproval,
} from "@/lib/auth/approval";
import { getDatabasePool } from "@/lib/db";

function failureMessage(error: unknown, fallback: string): string {
  return error instanceof Error && error.message === "DATABASE_URL belum diatur."
    ? error.message
    : fallback;
}

async function getCurrentAdmin() {
  const { data: session, error } = await getAuthServer().getSession();
  if (error) {
    console.error("Gagal memeriksa sesi pengelola pengguna.", error);
    return {
      response: Response.json(
        { error: "Sesi login tidak dapat diverifikasi." },
        { status: 500 },
      ),
    };
  }
  if (!session?.user) {
    return {
      response: Response.json(
        { error: "Silakan login untuk melanjutkan." },
        { status: 401 },
      ),
    };
  }
  if (!(await isAdminUser(session.user))) {
    return {
      response: Response.json(
        { error: "Akun ini belum disetujui sebagai administrator." },
        { status: 403 },
      ),
    };
  }
  return { user: session.user };
}

export async function GET() {
  try {
    const current = await getCurrentAdmin();
    if (current.response) return current.response;

    const result = await getDatabasePool().query<UserApproval>(
      `SELECT user_id AS "userId",
              email,
              name,
              status,
              created_at::text AS "createdAt",
              reviewed_at::text AS "reviewedAt",
              reviewed_by_email AS "reviewedBy"
       FROM sig_user_approvals
       ORDER BY CASE status WHEN 'pending' THEN 0 WHEN 'approved' THEN 1 ELSE 2 END,
                created_at ASC`,
    );
    return Response.json(
      { users: result.rows },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("Gagal memuat daftar persetujuan pengguna.", error);
    return Response.json(
      { error: failureMessage(error, "Daftar pengguna gagal dimuat.") },
      { status: 500 },
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const current = await getCurrentAdmin();
    if (current.response) return current.response;

    let payload: unknown;
    try {
      payload = await request.json();
    } catch {
      return Response.json(
        { error: "Isi permintaan bukan JSON yang valid." },
        { status: 400 },
      );
    }

    if (
      typeof payload !== "object" ||
      payload === null ||
      !("userId" in payload) ||
      typeof payload.userId !== "string" ||
      !payload.userId.trim() ||
      !("status" in payload) ||
      (payload.status !== "approved" && payload.status !== "rejected")
    ) {
      return Response.json(
        { error: "Pengguna dan status persetujuan tidak valid." },
        { status: 400 },
      );
    }

    const status: ApprovalStatus = payload.status;
    const result = await getDatabasePool().query(
      `UPDATE sig_user_approvals
       SET status = $2,
           reviewed_at = now(),
           reviewed_by_email = $3
       WHERE user_id = $1
       RETURNING user_id`,
      [payload.userId, status, current.user.email],
    );
    if (result.rowCount === 0) {
      return Response.json(
        { error: "Pengguna tidak ditemukan." },
        { status: 404 },
      );
    }

    return Response.json({ status });
  } catch (error) {
    console.error("Gagal mengubah persetujuan pengguna.", error);
    return Response.json(
      { error: failureMessage(error, "Persetujuan pengguna gagal diperbarui.") },
      { status: 500 },
    );
  }
}
