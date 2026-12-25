"use client";

import Link from "next/link";
import { useSpatialData } from "@/hooks/useSpatialData";
import { jumlahRt, luasHa, warnaDusun } from "@/lib/wilayah";

export default function StatistikPage() {
  const { spatialData, error } = useSpatialData();
  const { sls } = spatialData;
  const fasilitas = spatialData.facilities.features.map((feature) => feature.properties);
  const baris = spatialData.boundaries.features.map(({ properties }) => {
    const rt = sls.features.filter((f) => f.properties.dusun === properties.nama);
    return {
      nama: properties.nama,
      rt: rt.length,
      luas: rt.reduce((total, f) => total + f.properties.luasHa, 0),
      fasilitas: fasilitas.filter((item) => item.dusun === properties.nama).length,
    };
  });
  const terbesar = Math.max(1, ...baris.map((b) => b.luas));
  const ringkasan = [
    ["Dusun", new Set(sls.features.map((f) => f.properties.dusun).filter(Boolean)).size],
    ["RT", jumlahRt(sls)],
    ["Blok sawah", sls.features.length - jumlahRt(sls)],
    ["Fasilitas", fasilitas.length],
    ["Luas terpetakan", `± ${luasHa(sls)} ha`],
  ];

  return (
    <main className="min-h-dvh bg-slate-50 px-4 py-8 text-slate-900">
      <div className="mx-auto w-full max-w-3xl">
        <Link href="/" className="text-sm font-semibold text-emerald-800 underline underline-offset-4">
          ← Kembali ke peta
        </Link>
        <h1 className="mt-4 text-2xl font-bold">Statistik wilayah Desa Montong Betok</h1>
        {error && <p role="alert" className="mt-3 text-sm text-rose-800">{error}</p>}

        <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-5">
          {ringkasan.map(([label, value]) => (
            <div key={label} className="rounded-xl border border-slate-200 bg-white p-3">
              <dt className="text-xs text-slate-500">{label}</dt>
              <dd className="mt-1 text-xl font-bold tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>

        <div className="mt-6 overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full min-w-[480px] text-left text-sm">
            <caption className="sr-only">Jumlah RT, luas, dan fasilitas tiap dusun</caption>
            <thead className="bg-slate-100 text-xs text-slate-600">
              <tr>
                <th scope="col" className="px-4 py-3">Dusun</th>
                <th scope="col" className="px-4 py-3 text-right">RT</th>
                <th scope="col" className="w-2/5 px-4 py-3">Luas (ha)</th>
                <th scope="col" className="px-4 py-3 text-right">Fasilitas</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {baris.map((b) => (
                <tr key={b.nama}>
                  <th scope="row" className="px-4 py-3 font-semibold">{b.nama}</th>
                  <td className="px-4 py-3 text-right tabular-nums">{b.rt}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <span className="h-2.5 rounded-full" style={{ width: `${(b.luas / terbesar) * 75}%`, background: warnaDusun(b.nama) }} />
                      <span className="tabular-nums">{b.luas.toLocaleString("id", { maximumFractionDigits: 1 })}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">{b.fasilitas}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs leading-relaxed text-slate-500">
          Sumber batas: BPS Wilkerstat 2025. Luas dihitung dari poligon SLS, bukan luas administrasi resmi.
        </p>
      </div>
    </main>
  );
}
