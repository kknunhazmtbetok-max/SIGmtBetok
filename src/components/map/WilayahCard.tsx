import { warnaDusun, type SlsProperties } from "@/lib/wilayah";

type Props = {
  dusun: string | null;
  sls: SlsProperties | null;
  anggota: SlsProperties[];
  jumlahFasilitas: number;
  onSelectSls: (sls: SlsProperties) => void;
  onClose: () => void;
};

export default function WilayahCard({ dusun, sls, anggota, jumlahFasilitas, onSelectSls, onClose }: Props) {
  const nama = sls?.nama ?? `Dusun ${dusun}`;
  const luas = sls?.luasHa ?? anggota.reduce((total, item) => total + item.luasHa, 0);
  const rincian = [
    ["Perkiraan luas", `${luas.toLocaleString("id", { maximumFractionDigits: 1 })} ha`],
    ...(sls
      ? [["Kode SLS", sls.kode.replace("ID", "")]]
      : [["RT", anggota.length], ["Fasilitas", jumlahFasilitas]]),
  ];

  return (
    <aside aria-label={`Detail ${nama}`} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-lg">
      <div aria-hidden="true" className="h-1.5" style={{ background: dusun ? warnaDusun(dusun) : "#7cb342" }} />
      <div className="flex items-start justify-between gap-3 p-4 pb-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-slate-500">
            {!sls ? "Desa Montong Betok" : dusun ? `Dusun ${dusun}` : "Area persawahan"}
          </p>
          <h2 className="mt-0.5 break-words text-base font-bold text-slate-900">{nama}</h2>
        </div>
        <button type="button" onClick={onClose} aria-label="Kembali ke tingkat sebelumnya" className="size-9 shrink-0 rounded-lg text-lg text-slate-500 hover:bg-slate-100">
          ×
        </button>
      </div>
      <dl className="flex gap-6 border-t border-slate-100 px-4 py-3 text-sm">
        {rincian.map(([label, value]) => (
          <div key={label}>
            <dt className="text-xs text-slate-500">{label}</dt>
            <dd className="font-semibold tabular-nums text-slate-900">{value}</dd>
          </div>
        ))}
      </dl>
      {!sls && anggota.length > 0 && (
        <ul aria-label="Daftar RT" className="flex gap-1.5 overflow-x-auto border-t border-slate-100 p-3 sm:flex-col">
          {anggota.map((item) => (
            <li key={item.kode} className="shrink-0">
              <button type="button" onClick={() => onSelectSls(item)} className="min-h-10 w-full whitespace-nowrap rounded-lg bg-slate-50 px-3 text-left text-xs font-semibold text-slate-800 hover:bg-emerald-50">
                {item.nama}
              </button>
            </li>
          ))}
        </ul>
      )}
    </aside>
  );
}
