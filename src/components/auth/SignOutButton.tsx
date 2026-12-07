"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth/client";

export default function SignOutButton() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);

  async function signOut() {
    setError(null);
    try {
      const result = await authClient.signOut();
      if (result.error) {
        setError(result.error.message || "Gagal keluar dari akun.");
        return;
      }

      router.replace("/auth/sign-in");
      router.refresh();
    } catch {
      setError("Gagal keluar dari akun. Coba lagi.");
    }
  }

  return (
    <div>
      <button
        type="button"
        onClick={signOut}
        className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
      >
        Keluar
      </button>
      {error && (
        <p role="alert" className="mt-2 text-xs text-rose-700">
          {error}
        </p>
      )}
    </div>
  );
}
