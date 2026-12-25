"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { FormEvent } from "react";
import { authClient } from "@/lib/auth/client";

type AuthFormProps = {
  mode: "sign-in" | "sign-up";
};

export default function AuthForm({ mode }: AuthFormProps) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const isSignUp = mode === "sign-up";

  function authErrorMessage(authError: { code?: string; status: number }): string {
    if (authError.code === "INVALID_EMAIL_OR_PASSWORD") return "Email atau kata sandi salah.";
    if (authError.code?.startsWith("USER_ALREADY_EXISTS")) return "Email ini sudah terdaftar.";
    if (authError.status === 429) return "Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.";
    return "Autentikasi gagal. Coba lagi.";
  }

  async function submitCredentials(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setNotice(null);
    setPending(true);

    try {
      if (isSignUp) {
        const { error: signUpError } = await authClient.signUp.email({
          name: name.trim(),
          email: email.trim(),
          password,
        });
        if (signUpError) {
          setError(authErrorMessage(signUpError));
          return;
        }
        setNotice("Akun dibuat. Silakan masuk untuk menunggu persetujuan administrator.");
        return;
      }

      const { error: signInError } = await authClient.signIn.email({ email: email.trim(), password });
      if (signInError) {
        setError(authErrorMessage(signInError));
        return;
      }
      router.replace("/admin");
      router.refresh();
    } catch {
      setError("Autentikasi gagal. Periksa koneksi lalu coba lagi.");
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10 text-slate-900">
      <section className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <Link href="/" className="text-sm font-semibold text-emerald-700 hover:text-emerald-800">
          SIG Desa Montong Betok
        </Link>
        <h1 className="mt-5 text-2xl font-bold tracking-tight">
          {isSignUp ? "Buat akun" : "Masuk ke dashboard"}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-500">
          {isSignUp
            ? "Buat akun dengan email dan kata sandi. Akses dashboard diberikan setelah administrator menyetujui akun Anda."
            : "Masuk menggunakan akun untuk membuka dashboard."}
        </p>

        <form className="mt-6 space-y-4" onSubmit={submitCredentials}>
          {isSignUp && (
            <label className="block text-sm font-medium text-slate-700">
              Nama
              <input
                autoComplete="name"
                required
                value={name}
                onChange={(event) => setName(event.target.value)}
                className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 px-3 outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10"
              />
            </label>
          )}
          <label className="block text-sm font-medium text-slate-700">
            Email
            <input
              autoComplete="email"
              type="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 px-3 outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10"
            />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Kata sandi
            <span className="relative mt-1.5 block">
              <input
                autoComplete={isSignUp ? "new-password" : "current-password"}
                type={showPassword ? "text" : "password"}
                minLength={8}
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="h-11 w-full rounded-xl border border-slate-200 px-3 pr-20 outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10"
              />
              <button
                type="button"
                aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
                aria-pressed={showPassword}
                onClick={() => setShowPassword((visible) => !visible)}
                className="absolute inset-y-0 right-3 text-xs font-semibold text-emerald-700 hover:text-emerald-800"
              >
                {showPassword ? "Sembunyikan" : "Tampilkan"}
              </button>
            </span>
          </label>

          {notice && <p className="text-sm text-emerald-700">{notice}</p>}
          {error && (
            <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={pending}
            className="w-full rounded-xl bg-emerald-700 px-4 py-3 text-sm font-semibold text-white transition hover:bg-emerald-800 disabled:cursor-wait disabled:opacity-60"
          >
            {pending ? "Memproses..." : isSignUp ? "Buat akun" : "Masuk"}
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-slate-500">
          {isSignUp ? "Sudah punya akun?" : "Belum punya akun?"}{" "}
          <Link
            href={isSignUp ? "/auth/sign-in" : "/auth/sign-up"}
            className="font-semibold text-emerald-700 hover:text-emerald-800"
          >
            {isSignUp ? "Masuk" : "Buat akun"}
          </Link>
        </p>
      </section>
    </main>
  );
}
