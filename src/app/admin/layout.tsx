import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import SignOutButton from "@/components/auth/SignOutButton";
import { getAuthServer } from "@/lib/auth/server";
import { isAdminEmail } from "@/lib/auth/admin";

export const metadata: Metadata = {
  title: "Dashboard Admin | SIG Desa Montong Betok",
  description: "Ringkasan data fasilitas dan wilayah Desa Montong Betok.",
};

export default function AdminLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 text-slate-600">
          Memeriksa akses admin...
        </main>
      }
    >
      <AdminAccessGate>{children}</AdminAccessGate>
    </Suspense>
  );
}

async function AdminAccessGate({ children }: Readonly<{ children: ReactNode }>) {
  await connection();
  const { data: session, error } = await getAuthServer().getSession();
  if (error) {
    console.error("Gagal memeriksa sesi admin.", error);
    throw new Error("Sesi admin tidak dapat diverifikasi.");
  }
  if (!session?.user) {
    redirect("/auth/sign-in?redirectTo=%2Fadmin");
  }
  if (!isAdminEmail(session.user.email, session.user.emailVerified)) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10 text-slate-900">
        <section className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <p className="text-sm font-semibold text-emerald-700">SIG Desa Montong Betok</p>
          <h1 className="mt-3 text-2xl font-bold">Akses admin belum tersedia</h1>
          <p className="mt-3 text-sm leading-relaxed text-slate-600">
            Login berhasil, tetapi email akun ini belum terdaftar sebagai administrator.
            Akses edit akan terbuka setelah email admin ditambahkan ke variabel{" "}
            <code className="rounded bg-slate-100 px-1.5 py-0.5">ADMIN_EMAILS</code>.
          </p>
          <div className="mt-6 flex items-center justify-between gap-3">
            <Link href="/" className="text-sm font-semibold text-emerald-700 hover:text-emerald-800">
              Kembali ke peta
            </Link>
            <SignOutButton />
          </div>
        </section>
      </main>
    );
  }

  return children;
}
