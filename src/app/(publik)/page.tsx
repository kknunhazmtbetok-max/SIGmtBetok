"use client";

import { useState } from "react";
import MapView from "@/components/map/MapView";
import DetailCard from "@/components/map/DetailCard";
import LayerPanel from "@/components/map/LayerPanel";
import SearchBox from "@/components/map/SearchBox";
import { getCategoryLabel } from "@/lib/constants";
import { useSpatialData } from "@/hooks/useSpatialData";
import type { Fasilitas } from "@/lib/types";

export default function Home() {
  const { spatialData, error: dataError } = useSpatialData();
  const [terpilih, setTerpilih] = useState<Fasilitas | null>(null);
  const [pencarian, setPencarian] = useState("");
  const [kategoriAktif, setKategoriAktif] = useState<string | null>(null);
  const [dusunAktif, setDusunAktif] = useState<string | null>(null);
  const [tampilkanBatas, setTampilkanBatas] = useState(true);
  const [tampilkanFasilitas, setTampilkanFasilitas] = useState(true);
  const fasilitasList = spatialData.facilities.features.map(
    (feature) => feature.properties,
  );
  const dusunList = [
    ...new Set([
      ...spatialData.boundaries.features.map((feature) => feature.properties.nama),
      ...fasilitasList
        .map((item) => item.dusun)
        .filter((dusun) => dusun !== "Belum diverifikasi"),
    ]),
  ];
  const fasilitasTerfilter = fasilitasList.filter(
    (item) =>
      (dusunAktif === null || item.dusun === dusunAktif) &&
      (kategoriAktif === null || item.kategori === kategoriAktif),
  );
  const kategoriList = [
    ...new Set([
      ...spatialData.categories,
      ...fasilitasList.map((item) => item.kategori),
    ]),
  ];
  const layerPanelProps = {
    activeCategory: kategoriAktif,
    activeDusun: dusunAktif,
    categories: kategoriList.map((value) => ({
      value,
      label: getCategoryLabel(value),
      count: fasilitasList.filter((item) => item.kategori === value).length,
    })),
    dusuns: dusunList.map((value) => ({
      value,
      count: fasilitasList.filter((item) => item.dusun === value).length,
    })),
    onCategoryChange: ubahKategori,
    onDusunChange: ubahDusun,
    onToggleBoundaries: setTampilkanBatas,
    onToggleFacilities: ubahLapisanFasilitas,
    showBoundaries: tampilkanBatas,
    showFacilities: tampilkanFasilitas,
  };

  function pilihFasilitas(fasilitas: Fasilitas) {
    setTerpilih(fasilitas);
    setKategoriAktif(fasilitas.kategori);
    setDusunAktif(
      fasilitas.dusun !== "Belum diverifikasi" ? fasilitas.dusun : null,
    );
    setTampilkanFasilitas(true);
    setPencarian("");
  }

  function ubahKategori(kategori: string | null) {
    setKategoriAktif(kategori);
    if (kategori && terpilih?.kategori !== kategori) {
      setTerpilih(null);
    }
  }

  function ubahDusun(dusun: string | null) {
    setDusunAktif(dusun);
    if (dusun && terpilih?.dusun !== dusun) {
      setTerpilih(null);
    }
  }

  function ubahLapisanFasilitas(visible: boolean) {
    setTampilkanFasilitas(visible);
    if (!visible) setTerpilih(null);
  }

  return (
    <main className="relative h-dvh min-h-[560px] w-full overflow-hidden bg-slate-100 text-slate-900">
      <MapView
        activeCategory={kategoriAktif}
        facilityData={spatialData.facilities}
        boundaryData={spatialData.boundaries}
        focusFacilityId={terpilih?.id ?? null}
        onSelect={setTerpilih}
        selectedId={terpilih?.id ?? null}
        activeDusun={dusunAktif}
        showBoundaries={tampilkanBatas}
        showFacilities={tampilkanFasilitas}
      />

      <header className="absolute inset-x-0 top-0 z-20 flex h-[68px] items-center justify-between border-b border-slate-200/80 bg-white/95 px-4 shadow-sm backdrop-blur sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-emerald-700 text-white shadow-sm">
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="size-6">
              <path d="M3 6.5 8.5 4l7 2.5L21 4v13.5L15.5 20l-7-2.5L3 20V6.5Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
              <path d="M8.5 4v13.5M15.5 6.5V20" stroke="currentColor" strokeWidth="1.7" />
              <circle cx="12" cy="11" r="1.5" fill="currentColor" />
            </svg>
          </div>
          <div className="min-w-0">
            <p className="truncate text-[10px] font-bold uppercase tracking-[0.18em] text-emerald-700">
              Sistem Informasi Geografis
            </p>
            <h1 className="truncate text-sm font-bold text-slate-900 sm:text-base">
              Desa Montong Betok
            </h1>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="hidden items-center gap-2 rounded-full border border-emerald-100 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 sm:flex">
            <span className="size-2 rounded-full bg-emerald-500" />
            Peta publik
          </div>
        </div>
      </header>

      <div className="absolute left-3 right-3 top-[80px] z-10 space-y-3 sm:left-6 sm:right-auto sm:top-[84px] sm:w-80">
        <SearchBox
          facilities={fasilitasList}
          onQueryChange={setPencarian}
          onSelect={pilihFasilitas}
          query={pencarian}
        />
        <LayerPanel {...layerPanelProps} />
      </div>

      {terpilih && (
        <div className="absolute inset-x-3 top-[80px] z-10 sm:inset-x-auto sm:right-6 sm:top-[84px] sm:w-80">
          <div className="max-h-[calc(100dvh-96px)] overflow-y-auto overscroll-contain">
            <DetailCard facility={terpilih} onClose={() => setTerpilih(null)} />
          </div>
        </div>
      )}

      <aside className="absolute bottom-3 left-3 z-10 flex items-center gap-3 rounded-2xl border border-white/80 bg-white/95 px-3 py-2.5 shadow-lg backdrop-blur sm:bottom-6 sm:left-6 sm:gap-4 sm:px-4 sm:py-3">
        <div>
          <p className="text-lg font-bold leading-none text-slate-900">{fasilitasTerfilter.length}</p>
          <p className="mt-1 text-[10px] font-semibold uppercase tracking-wide text-slate-500">Fasilitas</p>
        </div>
        <span aria-hidden="true" className="h-8 w-px bg-slate-200" />
        <div>
          <p className="text-lg font-bold leading-none text-slate-900">{kategoriList.length}</p>
          <p className="mt-1 text-[10px] font-semibold uppercase tracking-wide text-slate-500">Kategori</p>
        </div>
        <p className="hidden max-w-36 border-l border-slate-200 pl-4 text-xs leading-relaxed text-slate-500 md:block">
          Pilih penanda di peta untuk melihat informasi fasilitas.
        </p>
      </aside>

      {!tampilkanFasilitas && (
        <div className="absolute bottom-4 right-4 z-10 rounded-xl bg-slate-900/85 px-3 py-2 text-xs font-medium text-white shadow sm:bottom-6 sm:right-6">
          Lapisan fasilitas sedang disembunyikan
        </div>
      )}

      {dataError && (
        <div
          role="alert"
          className="absolute bottom-20 left-4 z-20 max-w-[calc(100vw-2rem)] rounded-xl border border-rose-200 bg-white px-4 py-3 text-xs font-medium text-rose-800 shadow-lg sm:left-6"
        >
          {dataError}
        </div>
      )}
    </main>
  );
}