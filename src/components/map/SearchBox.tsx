"use client";

import { getCategoryLabel } from "@/lib/constants";
import type { Fasilitas } from "@/lib/types";
import type { SlsProperties } from "@/lib/wilayah";

type Props = {
  slsList: SlsProperties[];
  facilities: Fasilitas[];
  query: string;
  onQueryChange: (query: string) => void;
  onSelect: (facility: Fasilitas) => void;
  onSelectSls: (sls: SlsProperties) => void;
};

export default function SearchBox({
  slsList,
  facilities,
  query,
  onQueryChange,
  onSelect,
  onSelectSls,
}: Props) {
  const normalizedQuery = query.trim().toLocaleLowerCase("id");
  const results = normalizedQuery
    ? facilities
        .filter((facility) =>
          [facility.nama, facility.kategori, facility.dusun]
            .join(" ")
            .toLocaleLowerCase("id")
            .includes(normalizedQuery),
        )
        .slice(0, 5)
    : [];
  const wilayah = normalizedQuery
    ? slsList
        .filter((sls) => `${sls.nama} dusun ${sls.dusun}`.toLocaleLowerCase("id").includes(normalizedQuery))
        .slice(0, 5)
    : [];

  return (
    <section className="relative rounded-2xl border border-slate-200/80 bg-white p-3 shadow-xl shadow-slate-900/10">
      <label className="sr-only px-1 text-xs font-semibold text-slate-700 sm:not-sr-only sm:mb-2 sm:block" htmlFor="cari-fasilitas">
        Cari fasilitas, dusun, atau RT
      </label>
      <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 transition focus-within:border-emerald-500 focus-within:bg-white focus-within:ring-4 focus-within:ring-emerald-500/10">
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="size-5 shrink-0 text-slate-400">
          <circle cx="10.8" cy="10.8" r="6.8" stroke="currentColor" strokeWidth="1.8" />
          <path d="m16 16 4.2 4.2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
        <input
          id="cari-fasilitas"
          type="search"
          autoComplete="off"
          aria-label="Cari nama fasilitas, kategori, dusun, atau RT"
          aria-controls="hasil-pencarian-fasilitas"
          placeholder="Contoh: masjid, Gading, RT 01"
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          className="h-11 min-w-0 flex-1 bg-transparent text-sm text-slate-900 outline-none placeholder:text-slate-400"
        />
        {query && (
          <button
            type="button"
            onClick={() => onQueryChange("")}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-200 hover:text-slate-700"
            aria-label="Hapus pencarian"
          >
            <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="size-4">
              <path d="m5 5 10 10M15 5 5 15" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          </button>
        )}
      </div>

      {normalizedQuery && (
        <div
          id="hasil-pencarian-fasilitas"
          role="listbox"
          aria-label="Hasil pencarian"
          className="absolute inset-x-3 top-[calc(100%-0.25rem)] z-30 max-h-[55dvh] overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-xl"
        >
          {results.length + wilayah.length > 0 ? (
            results.map((facility) => (
              <button
                key={facility.id}
                type="button"
                role="option"
                aria-selected="false"
                onClick={() => onSelect(facility)}
                className="flex w-full items-center gap-3 border-b border-slate-100 px-3 py-3 text-left last:border-0 hover:bg-emerald-50 focus-visible:bg-emerald-50 focus-visible:outline-none"
              >
                <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-800">
                  <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="size-5">
                    <path d="M19 10.2c0 5-7 10.3-7 10.3S5 15.2 5 10.2a7 7 0 1 1 14 0Z" stroke="currentColor" strokeWidth="1.7" />
                    <circle cx="12" cy="10" r="2.2" stroke="currentColor" strokeWidth="1.7" />
                  </svg>
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold text-slate-800">{facility.nama}</span>
                  <span className="mt-0.5 block truncate text-xs text-slate-500">
                    {getCategoryLabel(facility.kategori)} · {facility.dusun}
                  </span>
                </span>
                <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="size-4 shrink-0 text-slate-400">
                  <path d="m7 4 6 6-6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            ))
          ) : (
            <p className="px-3 py-4 text-sm text-slate-500">
              Tidak ditemukan. Coba kata kunci lain.
            </p>
          )}
          {wilayah.map((sls) => (
            <button
              key={sls.kode}
              type="button"
              role="option"
              aria-selected="false"
              onClick={() => onSelectSls(sls)}
              className="block w-full border-t border-slate-100 px-3 py-2.5 text-left hover:bg-emerald-50 focus-visible:bg-emerald-50 focus-visible:outline-none"
            >
              <span className="block truncate text-sm font-semibold text-slate-800">{sls.nama}</span>
              <span className="block truncate text-xs text-slate-500">
                {sls.dusun ? `Wilayah RT · Dusun ${sls.dusun}` : "Area persawahan"}
              </span>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}