"use client";

import Link from "next/link";
import { useState } from "react";
import MapView, { type Layers } from "@/components/map/MapView";
import DetailCard from "@/components/map/DetailCard";
import LayerPanel from "@/components/map/LayerPanel";
import SearchBox from "@/components/map/SearchBox";
import JalurWilayah from "@/components/map/JalurWilayah";
import WilayahCard from "@/components/map/WilayahCard";
import { getCategoryLabel } from "@/lib/constants";
import { useSpatialData } from "@/hooks/useSpatialData";
import { BELUM_DIVERIFIKASI } from "@/lib/sinkron";
import type { Fasilitas } from "@/lib/types";
import { jumlahRt, luasHa, type SlsProperties } from "@/lib/wilayah";

export default function Home() {
  const { spatialData, error: dataError } = useSpatialData();
  const [terpilih, setTerpilih] = useState<Fasilitas | null>(null);
  const [slsTerpilih, setSlsTerpilih] = useState<SlsProperties | null>(null);
  const [pencarian, setPencarian] = useState("");
  const [kategoriAktif, setKategoriAktif] = useState<string | null>(null);
  const [dusunAktif, setDusunAktif] = useState<string | null>(null);
  const [lapisan, setLapisan] = useState<Layers>({ dusun: true, sls: true, fasilitas: true });
  const [satelit, setSatelit] = useState(false);

  const { sls } = spatialData;
  const slsList = sls.features.map((feature) => feature.properties);
  const fasilitasList = spatialData.facilities.features.map((feature) => feature.properties);
  const dusunList = [
    ...new Set([
      ...spatialData.boundaries.features.map((feature) => feature.properties.nama),
      ...fasilitasList.map((item) => item.dusun).filter((dusun) => dusun !== BELUM_DIVERIFIKASI),
    ]),
  ];
  const kategoriList = [
    ...new Set([...spatialData.categories, ...fasilitasList.map((item) => item.kategori)]),
  ];

  function pilihFasilitas(fasilitas: Fasilitas | null) {
    setTerpilih(fasilitas);
    setSlsTerpilih(null);
    setPencarian("");
    if (!fasilitas) return;
    // Filter yang akan menyembunyikan fasilitas terpilih dilepas.
    if (kategoriAktif !== fasilitas.kategori) setKategoriAktif(null);
    if (dusunAktif !== fasilitas.dusun) setDusunAktif(null);
    setLapisan((current) => ({ ...current, fasilitas: true }));
  }

  // Satu jalur fokus: desa -> dusun -> RT.
  function fokuskan(dusun: string | null, rt: SlsProperties | null) {
    setDusunAktif(dusun);
    setSlsTerpilih(rt);
    setTerpilih(null);
    setPencarian("");
  }

  const pilihSls = (rt: SlsProperties) => fokuskan(rt.dusun || null, rt);

  // Tekan pertama membuka dusunnya, tekan berikutnya memilih RT di dalamnya.
  function pilihDiPeta(rt: SlsProperties) {
    if (rt.dusun && rt.dusun !== dusunAktif) fokuskan(rt.dusun, null);
    else pilihSls(rt);
  }

  const jalur = ["Montong Betok", dusunAktif, slsTerpilih?.nama].filter((nama) => nama != null);

  function pilihTingkat(tingkat: number) {
    fokuskan(tingkat === 0 ? null : dusunAktif, null);
  }

  return (
    <main className="relative h-dvh min-h-[560px] w-full overflow-hidden bg-slate-100 text-slate-900">
      <MapView
        activeCategory={kategoriAktif}
        activeDusun={dusunAktif}
        boundaryData={spatialData.boundaries}
        sls={sls}
        facilityData={spatialData.facilities}
        layers={lapisan}
        satellite={satelit}
        selectedId={terpilih?.id ?? null}
        selectedSls={slsTerpilih?.kode ?? null}
        onSelect={pilihFasilitas}
        onSelectWilayah={pilihDiPeta}
      />

      <header className="absolute inset-x-0 top-0 z-20 flex h-[68px] items-center justify-between gap-3 border-b border-slate-200 bg-white/95 px-4 shadow-sm backdrop-blur sm:px-6">
        <div className="min-w-0">
          <h1 className="truncate text-base font-bold text-slate-900">Desa Montong Betok</h1>
          <p className="truncate text-xs text-slate-500">Kec. Montong Gading, Lombok Timur</p>
        </div>
        <dl className="hidden gap-6 text-right md:flex">
          {[
            ["Dusun", new Set(slsList.map((item) => item.dusun).filter(Boolean)).size],
            ["RT", jumlahRt(sls)],
            ["Fasilitas", fasilitasList.length],
            ["Luas", `± ${luasHa(sls)} ha`],
          ].map(([label, value]) => (
            <div key={label}>
              <dd className="text-base font-bold leading-tight tabular-nums text-slate-900">{value}</dd>
              <dt className="text-[11px] text-slate-500">{label}</dt>
            </div>
          ))}
        </dl>
        <Link href="/statistik" className="shrink-0 rounded-xl bg-emerald-700 px-3.5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800">
          Statistik
        </Link>
      </header>

      <div className="pointer-events-none absolute bottom-3 left-3 right-3 top-[80px] z-10 flex flex-col gap-3 sm:right-auto sm:w-80 [&>*]:pointer-events-auto">
        <SearchBox
          slsList={slsList}
          facilities={fasilitasList}
          onQueryChange={setPencarian}
          onSelect={pilihFasilitas}
          onSelectSls={pilihSls}
          query={pencarian}
        />
        <JalurWilayah jalur={jalur} onPilih={pilihTingkat} />
        <LayerPanel
          activeCategory={kategoriAktif}
          activeDusun={dusunAktif}
          categories={kategoriList.map((value) => ({
            value,
            label: getCategoryLabel(value),
            count: fasilitasList.filter((item) => item.kategori === value).length,
          }))}
          dusuns={dusunList.map((value) => ({
            value,
            count: fasilitasList.filter((item) => item.dusun === value).length,
            jumlahRt: slsList.filter((item) => item.dusun === value).length,
          }))}
          layers={lapisan}
          satellite={satelit}
          onCategoryChange={(kategori) => {
            setKategoriAktif(kategori);
            setTerpilih(null);
          }}
          onDusunChange={(dusun) => fokuskan(dusun, null)}
          onLayersChange={(next) => {
            setLapisan(next);
            if (!next.fasilitas) setTerpilih(null);
          }}
          onSatelliteChange={setSatelit}
        />
      </div>

      {(terpilih || jalur.length > 1) && (
        <div className="absolute inset-x-3 bottom-3 z-20 max-h-[55dvh] overflow-y-auto overscroll-contain sm:bottom-auto sm:left-auto sm:right-6 sm:top-[84px] sm:max-h-[calc(100dvh-96px)] sm:w-80">
          {terpilih ? (
            <DetailCard facility={terpilih} onClose={() => setTerpilih(null)} />
          ) : (
            <WilayahCard
              dusun={dusunAktif}
              sls={slsTerpilih}
              anggota={slsList
                .filter((item) => item.dusun === dusunAktif)
                .sort((a, b) => a.nama.localeCompare(b.nama, "id"))}
              jumlahFasilitas={fasilitasList.filter((item) => item.dusun === dusunAktif).length}
              onSelectSls={pilihSls}
              onClose={() => pilihTingkat(jalur.length - 2)}
            />
          )}
        </div>
      )}

      {dataError && (
        <div role="alert" className="absolute bottom-20 right-4 z-30 max-w-[calc(100vw-2rem)] rounded-xl border border-rose-200 bg-white px-4 py-3 text-xs font-medium text-rose-800 shadow-lg">
          {dataError}
        </div>
      )}
    </main>
  );
}
