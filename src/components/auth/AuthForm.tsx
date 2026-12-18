"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { FormEvent } from "react";
import { isAuthError } from "@neon/auth/next";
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
  const [otp, setOtp] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [needsEmailVerification, setNeedsEmailVerification] = useState(false);
  const isSignUp = mode === "sign-up";

  function authErrorMessage(authError: unknown): string {
    if (isAuthError(authError) && authError.code === "invalid_credentials") {
      return "Email atau kata sandi salah.";
    }
    return authError instanceof Error
      ? authError.message
      : "Autentikasi gagal. Coba lagi.";
  }

  async function submitCredentials(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setNotice(null);
    setPending(true);

    try {
      if (isSignUp) {
        await authClient.signUp.email({
          name: name.trim(),
          email: email.trim(),
          password,
        });
        setNeedsEmailVerification(true);
        setNotice("Kode verifikasi telah dikirim ke email Anda.");
        return;
      }

      await authClient.signIn.email({ email: email.trim(), password });
      router.replace("/admin");
      router.refresh();
    } catch (authError) {
      setError(authErrorMessage(authError));
    } finally {
      setPending(false);
    }
  }

  async function verifyEmail(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setNotice(null);
    setPending(true);

    try {
      await authClient.emailOtp.verifyEmail({
        email: email.trim(),
        otp: otp.trim(),
      });
      router.replace("/admin");
      router.refresh();
    } catch (authError) {
      setError(authErrorMessage(authError));
    } finally {
      setPending(false);
    }
  }

  async function resendVerificationCode() {
    setError(null);
    setNotice(null);
    setPending(true);

    try {
      await authClient.emailOtp.sendVerificationOtp({
        email: email.trim(),
        type: "email-verification",
      });
      setNotice("Kode verifikasi baru telah dikirim.");
    } catch (authError) {
      setError(authErrorMessage(authError));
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
          {needsEmailVerification
            ? "Verifikasi email"
            : isSignUp
              ? "Buat akun"
              : "Masuk ke dashboard"}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-500">
          {needsEmailVerification
            ? `Masukkan kode yang dikirim ke ${email}.`
            : isSignUp
              ? "Akun diperlukan untuk mengelola data. Hak mengedit hanya diberikan kepada email terverifikasi yang tercantum di ADMIN_EMAILS."
              : "Masuk menggunakan akun Neon Auth untuk membuka dashboard."}
        </p>

        {needsEmailVerification ? (
          <form className="mt-6 space-y-4" onSubmit={verifyEmail}>
            <label className="block text-sm font-medium text-slate-700">
              Kode verifikasi
              <input
                autoComplete="one-time-code"
                inputMode="numeric"
                required
                value={otp}
                onChange={(event) => setOtp(event.target.value)}
                className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 px-3 outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10"
              />
            </label>
            {notice && <p className="text-sm text-emerald-700">{notice}</p>}
            {error && (
              <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
                {error}
              </p>
            )}
            <button
              type="submit"
              disabled={pending || !otp.trim()}
              className="w-full rounded-xl bg-emerald-700 px-4 py-3 text-sm font-semibold text-white transition hover:bg-emerald-800 disabled:cursor-wait disabled:opacity-60"
            >
              {pending ? "Memproses..." : "Verifikasi email"}
            </button>
            <button
              type="button"
              disabled={pending}
              onClick={resendVerificationCode}
              className="w-full text-sm font-semibold text-emerald-700 hover:text-emerald-800 disabled:opacity-50"
            >
              Kirim ulang kode
            </button>
          </form>
        ) : (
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
              {pending
                ? "Memproses..."
                : isSignUp
                  ? "Buat akun"
                  : "Masuk"}
            </button>
          </form>
        )}

        {!needsEmailVerification && (
          <p className="mt-5 text-center text-sm text-slate-500">
            {isSignUp ? "Sudah punya akun?" : "Belum punya akun?"}{" "}
            <Link
              href={isSignUp ? "/auth/sign-in" : "/auth/sign-up"}
              className="font-semibold text-emerald-700 hover:text-emerald-800"
            >
              {isSignUp ? "Masuk" : "Buat akun"}
            </Link>
          </p>
        )}
      </section>
    </main>
  );
}
