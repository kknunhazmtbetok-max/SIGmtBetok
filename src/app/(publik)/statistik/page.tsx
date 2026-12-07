import Link from "next/link";

export default function StatistikPage() {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-slate-50 px-4 py-12 text-slate-900">
      <section className="w-full max-w-xl rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <p className="text-sm font-semibold text-emerald-700">
          SIG Desa Montong Betok
        </p>
        <h1 className="mt-3 text-2xl font-bold">Statistik wilayah</h1>
        <p className="mt-3 leading-relaxed text-slate-600">
          Ringkasan statistik wilayah sedang disiapkan. Data fasilitas dan batas
          dusun dapat dilihat langsung pada peta.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800"
        >
          Lihat peta
        </Link>
      </section>
    </main>
  );
}