type CategoryOption = {
  value: string;
  label: string;
  count: number;
};

type DusunOption = {
  value: string;
  count: number;
};

type Props = {
  showBoundaries: boolean;
  showFacilities: boolean;
  activeCategory: string | null;
  activeDusun: string | null;
  categories: CategoryOption[];
  dusuns: DusunOption[];
  onToggleBoundaries: (visible: boolean) => void;
  onToggleFacilities: (visible: boolean) => void;
  onCategoryChange: (category: string | null) => void;
  onDusunChange: (dusun: string | null) => void;
};

export default function LayerPanel({
  showBoundaries,
  showFacilities,
  activeCategory,
  activeDusun,
  categories,
  dusuns,
  onToggleBoundaries,
  onToggleFacilities,
  onCategoryChange,
  onDusunChange,
}: Props) {
  const controls = (
    <>
      <div className="space-y-2 border-y border-slate-100 py-3">
        <label className="flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-lg px-1 py-1.5 text-sm hover:bg-slate-50">
          <span className="flex items-center gap-2.5 font-medium text-slate-700">
            <span className="size-3 rounded-sm border-2 border-emerald-700 bg-emerald-600/20" />
            Batas dusun
          </span>
          <input
            type="checkbox"
            checked={showBoundaries}
            onChange={(event) => onToggleBoundaries(event.target.checked)}
            className="size-4 accent-emerald-700"
          />
        </label>
        <label className="flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-lg px-1 py-1.5 text-sm hover:bg-slate-50">
          <span className="flex items-center gap-2.5 font-medium text-slate-700">
            <span className="size-3 rounded-full border-2 border-white bg-rose-600 shadow ring-1 ring-rose-600" />
            Fasilitas umum
          </span>
          <input
            type="checkbox"
            checked={showFacilities}
            onChange={(event) => onToggleFacilities(event.target.checked)}
            className="size-4 accent-emerald-700"
          />
        </label>
      </div>

      <div className="pt-3">
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Filter dusun</p>
        <div className="flex max-h-28 flex-wrap gap-2 overflow-y-auto pr-1">
          <button
            type="button"
            aria-pressed={activeDusun === null}
            onClick={() => onDusunChange(null)}
            className={`min-h-9 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
              activeDusun === null
                ? "bg-slate-900 text-white shadow-sm"
                : "border border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50"
            }`}
          >
            Semua dusun
            <span className="ml-1.5 opacity-70">{dusuns.reduce((total, dusun) => total + dusun.count, 0)}</span>
          </button>
          {dusuns.map((dusun) => (
            <button
              key={dusun.value}
              type="button"
              aria-pressed={activeDusun === dusun.value}
              onClick={() =>
                onDusunChange(activeDusun === dusun.value ? null : dusun.value)
              }
              className={`min-h-9 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                activeDusun === dusun.value
                  ? "bg-slate-900 text-white shadow-sm"
                  : "border border-slate-200 bg-white text-slate-600 hover:border-emerald-300 hover:bg-emerald-50"
              }`}
            >
              {dusun.value}
              <span className="ml-1.5 opacity-70">{dusun.count}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="pt-4">
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Kategori fasilitas</p>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            aria-pressed={activeCategory === null}
            onClick={() => onCategoryChange(null)}
            className={`min-h-10 rounded-full px-3 py-2 text-xs font-semibold transition ${
              activeCategory === null
                ? "bg-emerald-700 text-white shadow-sm"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            Semua
          </button>
          {categories.map((category) => (
            <button
              key={category.value}
              type="button"
              aria-pressed={activeCategory === category.value}
              onClick={() =>
                onCategoryChange(
                  activeCategory === category.value ? null : category.value,
                )
              }
              className={`min-h-10 rounded-full px-3 py-2 text-xs font-semibold transition ${
                activeCategory === category.value
                  ? "bg-emerald-700 text-white shadow-sm"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {category.label}
              <span className="ml-1.5 opacity-70">{category.count}</span>
            </button>
          ))}
        </div>
      </div>
      <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-900">
        Batas dusun pada peta masih perkiraan, bukan batas resmi. Posisi dan nama dusun perlu diverifikasi dengan pemerintah desa.
      </p>
    </>
  );

  return (
    <>
      <details className="group overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xl shadow-slate-900/10 sm:hidden">
        <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 [&::-webkit-details-marker]:hidden">
          <span className="min-w-0">
            <span className="block text-sm font-bold text-slate-900">Filter peta</span>
            <span className="mt-0.5 block truncate text-xs text-slate-500">
              {activeDusun
                ? `${activeDusun} · ${dusuns.find((dusun) => dusun.value === activeDusun)?.count ?? 0} fasilitas`
                : activeCategory
                  ? categories.find((category) => category.value === activeCategory)?.label
                  : `${categories.length} kategori · lapisan peta`}
            </span>
          </span>
          <svg
            aria-hidden="true"
            viewBox="0 0 20 20"
            fill="none"
            className="size-5 shrink-0 text-slate-500 transition-transform group-open:rotate-180"
          >
            <path d="m5 7.5 5 5 5-5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </summary>
        <div className="max-h-[min(60dvh,520px)] overflow-y-auto overscroll-contain border-t border-slate-100 p-3">
          {controls}
        </div>
      </details>

      <section
        aria-label="Pengaturan lapisan peta"
        className="hidden rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xl shadow-slate-900/10 sm:block"
      >
        <div className="mb-3 flex items-center gap-3">
          <span className="flex size-9 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="size-5">
              <path d="m12 3 8.5 4.5L12 12 3.5 7.5 12 3Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
              <path d="m3.5 12 8.5 4.5 8.5-4.5M3.5 16.5 12 21l8.5-4.5" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
            </svg>
          </span>
          <div>
            <h2 className="text-sm font-bold text-slate-900">Lapisan peta</h2>
            <p className="text-xs text-slate-500">Atur informasi yang ditampilkan</p>
          </div>
        </div>
        {controls}
      </section>
    </>
  );
}