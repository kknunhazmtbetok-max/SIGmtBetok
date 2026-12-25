import { warnaDusun } from "@/lib/wilayah";
import type { Layers } from "@/components/map/MapView";

type Option = { value: string; label?: string; count: number };

type Props = {
  layers: Layers;
  satellite: boolean;
  activeCategory: string | null;
  activeDusun: string | null;
  categories: Option[];
  dusuns: (Option & { jumlahRt: number })[];
  onLayersChange: (layers: Layers) => void;
  onSatelliteChange: (satellite: boolean) => void;
  onCategoryChange: (category: string | null) => void;
  onDusunChange: (dusun: string | null) => void;
};

const LAPISAN: { key: keyof Layers; label: string; swatch: string }[] = [
  { key: "dusun", label: "Batas & warna dusun", swatch: "border-2 border-emerald-700 bg-emerald-600/20" },
  { key: "sls", label: "Batas RT / SLS", swatch: "border-2 border-dashed border-slate-500" },
  { key: "fasilitas", label: "Fasilitas umum", swatch: "rounded-full bg-rose-600" },
];

const judul = "mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500";

export default function LayerPanel({
  layers,
  satellite,
  activeCategory,
  activeDusun,
  categories,
  dusuns,
  onLayersChange,
  onSatelliteChange,
  onCategoryChange,
  onDusunChange,
}: Props) {
  const controls = (
    <div className="space-y-4">
      <div role="group" aria-label="Peta dasar" className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1">
        {[false, true].map((value) => (
          <button
            key={String(value)}
            type="button"
            aria-pressed={satellite === value}
            onClick={() => onSatelliteChange(value)}
            className={`min-h-9 rounded-lg text-xs font-semibold ${satellite === value ? "bg-white text-slate-900 shadow-sm" : "text-slate-600"}`}
          >
            {value ? "Satelit" : "Jalan"}
          </button>
        ))}
      </div>

      <div>
        {LAPISAN.map(({ key, label, swatch }) => (
          <label key={key} className="flex min-h-10 cursor-pointer items-center justify-between gap-3 rounded-lg px-1 text-sm hover:bg-slate-50">
            <span className="flex items-center gap-2.5 font-medium text-slate-700">
              <span aria-hidden="true" className={`size-3 ${swatch}`} />
              {label}
            </span>
            <input
              type="checkbox"
              checked={layers[key]}
              onChange={(event) => onLayersChange({ ...layers, [key]: event.target.checked })}
              className="size-4 accent-emerald-700"
            />
          </label>
        ))}
        <p className="mt-1 flex items-center gap-2.5 px-1 text-xs text-slate-500">
          <span aria-hidden="true" className="size-3 bg-slate-900" /> Garis tebal: batas desa
        </p>
      </div>

      <div>
        <p className={judul}>Dusun</p>
        <ul className="grid grid-cols-2 gap-1.5">
          {dusuns.map((dusun) => (
            <li key={dusun.value}>
              <button
                type="button"
                aria-pressed={activeDusun === dusun.value}
                onClick={() => onDusunChange(activeDusun === dusun.value ? null : dusun.value)}
                className={`flex min-h-11 w-full items-center gap-2 rounded-lg border px-2 text-left ${activeDusun === dusun.value ? "border-slate-900 bg-slate-900 text-white" : "border-slate-200 text-slate-800 hover:bg-slate-50"}`}
              >
                <span aria-hidden="true" className="h-7 w-1.5 shrink-0 rounded-full" style={{ background: warnaDusun(dusun.value) }} />
                <span className="min-w-0">
                  <span className="block truncate text-xs font-semibold">{dusun.value}</span>
                  <span className="block truncate text-[10px] opacity-70">
                    {dusun.jumlahRt} RT · {dusun.count} fasilitas
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>

      <div>
        <p className={judul}>Kategori fasilitas</p>
        <div className="flex flex-wrap gap-1.5">
          {[{ value: "", label: "Semua", count: categories.reduce((t, c) => t + c.count, 0) }, ...categories.filter((c) => c.count > 0)].map((category) => {
            const aktif = (activeCategory ?? "") === category.value;
            return (
              <button
                key={category.value}
                type="button"
                aria-pressed={aktif}
                onClick={() => onCategoryChange(aktif ? null : category.value || null)}
                className={`min-h-9 rounded-full px-3 text-xs font-semibold ${aktif ? "bg-emerald-700 text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"}`}
              >
                {category.label}
                <span className="ml-1.5 opacity-70">{category.count}</span>
              </button>
            );
          })}
        </div>
      </div>

      <p className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-900">
        Batas wilayah: BPS Wilkerstat 2025 (batas statistik, bukan penetapan resmi batas administrasi).
      </p>
    </div>
  );

  const ringkas = activeDusun ?? "Dusun, lapisan, kategori";

  return (
    <>
      <details className="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-lg sm:hidden">
        <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 py-2 [&::-webkit-details-marker]:hidden">
          <span className="min-w-0">
            <span className="block text-sm font-bold text-slate-900">Filter peta</span>
            <span className="block truncate text-xs text-slate-500">{ringkas}</span>
          </span>
          <span aria-hidden="true" className="text-slate-500 group-open:rotate-180">▾</span>
        </summary>
        <div className="max-h-[55dvh] overflow-y-auto overscroll-contain border-t border-slate-100 p-3">{controls}</div>
      </details>

      <section
        aria-label="Pengaturan lapisan peta"
        className="hidden min-h-0 overflow-y-auto overscroll-contain rounded-2xl border border-slate-200 bg-white p-3 shadow-lg sm:block"
      >
        {controls}
      </section>
    </>
  );
}
