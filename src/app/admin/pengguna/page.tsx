"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type {
  ApprovalStatus,
  UserApproval,
} from "@/lib/auth/approval";

async function fetchUsers(): Promise<UserApproval[]> {
  const response = await fetch("/api/user-approvals", { cache: "no-store" });
  const result = (await response.json()) as {
    users?: UserApproval[];
    error?: string;
  };
  if (!response.ok) {
    throw new Error(result.error ?? "Daftar pengguna gagal dimuat.");
  }
  return result.users ?? [];
}

function statusLabel(status: ApprovalStatus): string {
  if (status === "approved") return "Disetujui";
  if (status === "rejected") return "Ditolak";
  return "Menunggu";
}

export default function UserApprovalsPage() {
  const [users, setUsers] = useState<UserApproval[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [updatingUserId, setUpdatingUserId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function loadUsers() {
      try {
        const nextUsers = await fetchUsers();
        if (active) {
          setError(null);
          setUsers(nextUsers);
        }
      } catch (loadError) {
        if (active) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Daftar pengguna gagal dimuat.",
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadUsers();
    return () => {
      active = false;
    };
  }, []);

  async function updateStatus(
    userId: string,
    status: "approved" | "rejected",
  ) {
    setUpdatingUserId(userId);
    setError(null);
    try {
      const response = await fetch("/api/user-approvals", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, status }),
      });
      const result = (await response.json()) as { error?: string };
      if (!response.ok) {
        throw new Error(
          result.error ?? "Persetujuan pengguna gagal diperbarui.",
        );
      }
      setUsers(await fetchUsers());
    } catch (updateError) {
      setError(
        updateError instanceof Error
          ? updateError.message
          : "Persetujuan pengguna gagal diperbarui.",
      );
    } finally {
      setUpdatingUserId(null);
    }
  }

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <header className="flex min-h-[68px] items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-8">
        <div>
          <p className="text-xs font-medium text-slate-500">
            SIG Desa Montong Betok / Admin
          </p>
          <h1 className="text-lg font-bold">Persetujuan pengguna</h1>
        </div>
        <Link
          href="/admin"
          className="text-sm font-semibold text-emerald-700 hover:text-emerald-800"
        >
          Kembali ke dashboard
        </Link>
      </header>

      <section className="mx-auto max-w-4xl space-y-4 p-4 sm:p-8">
        <p className="text-sm leading-relaxed text-slate-600">
          Pengguna yang disetujui mendapat akses administrator penuh, termasuk
          mengelola persetujuan pengguna lain.
        </p>
        {error && (
          <p
            role="alert"
            className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
          >
            {error}
          </p>
        )}
        {loading ? (
          <p className="rounded-xl border border-slate-200 bg-white p-5 text-sm text-slate-500">
            Memuat daftar pengguna...
          </p>
        ) : users.length === 0 ? (
          <p className="rounded-xl border border-slate-200 bg-white p-5 text-sm text-slate-500">
            Belum ada pengguna yang meminta akses dashboard.
          </p>
        ) : (
          <ul className="space-y-3">
            {users.map((user) => (
              <li
                key={user.userId}
                className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center"
              >
                <div className="min-w-0">
                  <p className="truncate font-semibold">
                    {user.name || "Tanpa nama"}
                  </p>
                  <p className="truncate text-sm text-slate-600">{user.email}</p>
                  <p className="mt-1 text-xs text-slate-500">
                    Status: {statusLabel(user.status)}
                    {user.reviewedBy ? ` · Diproses oleh ${user.reviewedBy}` : ""}
                  </p>
                </div>
                <div className="flex shrink-0 gap-2">
                  <button
                    type="button"
                    disabled={
                      updatingUserId !== null || user.status === "approved"
                    }
                    onClick={() => updateStatus(user.userId, "approved")}
                    className="rounded-lg bg-emerald-700 px-3 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {updatingUserId === user.userId
                      ? "Memproses..."
                      : "Setujui"}
                  </button>
                  <button
                    type="button"
                    disabled={
                      updatingUserId !== null || user.status === "rejected"
                    }
                    onClick={() => updateStatus(user.userId, "rejected")}
                    className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Tolak akses
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
