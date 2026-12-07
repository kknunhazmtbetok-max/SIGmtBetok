import { getCategoryLabel } from "@/lib/constants";
import type { Fasilitas } from "@/lib/types";

type Props = {
  facility: Fasilitas;
  onClose: () => void;
};

export default function DetailCard({ facility, onClose }: Props) {
  return (
    <aside aria-label={`Detail ${facility.nama}`} className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xl shadow-slate-900/10">
      <div className="flex items-start justify-between gap-3 border-b border-slate-100 p-4">
        <div className="flex min-w-0 items-start gap-3">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-800">
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="size-6">
              <path d="M19 10.2c0 5-7 10.3-7 10.3S5 15.2 5 10.2a7 7 0 1 1 14 0Z" stroke="currentColor" strokeWidth="1.7" />
              <circle cx="12" cy="10" r="2.2" stroke="currentColor" strokeWidth="1.7" />
            </svg>
          </span>
          <div className="min-w-0 pt-0.5">
            <h2 className="break-words text-base font-bold leading-snug text-slate-900">{facility.nama}</h2>
            <p className="mt-1 text-xs font-medium text-slate-500">
              {getCategoryLabel(facility.kategori)} <span aria-hidden="true">·</span> {facility.dusun}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup detail fasilitas"
          className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
        >
          <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="size-4">
            <path d="m5 5 10 10M15 5 5 15" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
        </button>
      </div>
      <dl className="space-y-3 p-4">
        <div className="flex items-start gap-3">
          <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="mt-0.5 size-4 shrink-0 text-slate-400">
            <circle cx="10" cy="10" r="7" stroke="currentColor" strokeWidth="1.5" />
            <path d="M10 6v4l2.5 1.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
          <div>
            <dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Jam layanan</dt>
            <dd className="mt-0.5 text-sm font-medium text-slate-700">{facility.jam || "Belum tersedia"}</dd>
          </div>
        </div>
        <div className="flex items-start gap-3">
          <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="mt-0.5 size-4 shrink-0 text-slate-400">
            <path d="M5.5 2.5h2.2l1.1 3.1-1.5 1.2a12 12 0 0 0 4.9 4.9l1.2-1.5 3.1 1.1v2.2c0 1-.8 1.8-1.8 1.8A12.2 12.2 0 0 1 3.7 4.3c0-1 .8-1.8 1.8-1.8Z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
          </svg>
          <div>
            <dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Kontak</dt>
            <dd className="mt-0.5 text-sm font-medium text-slate-700">{facility.kontak || "Belum tersedia"}</dd>
          </div>
        </div>
        {facility.sumber && (
          <div className="flex items-start gap-3">
            <div className="size-4 shrink-0" aria-hidden="true" />
            <div>
              <dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Sumber lokasi</dt>
              <dd className="mt-0.5 text-sm font-medium text-slate-700">
                {facility.urlSumber ? (
                  <a
                    href={facility.urlSumber}
                    target="_blank"
                    rel="noreferrer"
                    className="text-emerald-800 underline decoration-emerald-300 underline-offset-2 hover:text-emerald-950"
                  >
                    {facility.sumber}
                  </a>
                ) : (
                  facility.sumber
                )}
              </dd>
            </div>
          </div>
        )}
      </dl>
    </aside>
  );
}