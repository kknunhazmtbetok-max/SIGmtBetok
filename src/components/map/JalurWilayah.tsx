type Props = {
  jalur: string[];
  onPilih: (tingkat: number) => void;
};

export default function JalurWilayah({ jalur, onPilih }: Props) {
  return (
    <div className="flex items-center gap-1 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-lg">
      <button
        type="button"
        disabled={jalur.length === 1}
        onClick={() => onPilih(jalur.length - 2)}
        aria-label="Kembali ke tingkat sebelumnya"
        className="min-h-9 shrink-0 rounded-lg px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-40"
      >
        ‹ Kembali
      </button>
      <nav
        // Jalur panjang digulir ke ujungnya supaya wilayah aktif selalu terlihat.
        ref={(nav) => { if (nav) nav.scrollLeft = nav.scrollWidth; }}
        aria-label="Jalur wilayah"
        className="flex min-w-0 items-center overflow-x-auto whitespace-nowrap text-xs [scrollbar-width:none]"
      >
        {jalur.map((nama, tingkat) => (
          <span key={tingkat} className="flex items-center">
            {tingkat > 0 && <span aria-hidden="true" className="text-slate-400">/</span>}
            {tingkat === jalur.length - 1 ? (
              <strong aria-current="location" className="px-1.5 text-slate-900">{nama}</strong>
            ) : (
              <button type="button" onClick={() => onPilih(tingkat)} className="min-h-9 rounded-lg px-1.5 font-medium text-emerald-800 hover:bg-slate-100">
                {nama}
              </button>
            )}
          </span>
        ))}
      </nav>
    </div>
  );
}
