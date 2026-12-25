"use client";

import { useState } from "react";
import Link from "next/link";
import BoundaryPicker from "@/components/map/BoundaryPicker";
import LocationPicker from "@/components/map/LocationPicker";
import SignOutButton from "@/components/auth/SignOutButton";
import { useSpatialData } from "@/hooks/useSpatialData";
import { getCategoryLabel } from "@/lib/constants";
import { isBatasResmi } from "@/lib/sinkron";
import type { SpatialData } from "@/lib/facilities";

type FacilityDraft = {
  id: number;
  name: string;
  category: string;
  dusun: string;
  longitude: string;
  latitude: string;
  previewCoordinates: [number, number];
};

type BoundaryDraft = {
  index: number;
  name: string;
  outerRing: GeoJSON.Position[];
  isNew: boolean;
};

const categoryColors: Record<string, string> = {
  pemerintahan: "bg-sky-50 text-sky-700 ring-sky-600/15",
  ibadah: "bg-amber-50 text-amber-700 ring-amber-600/15",
  kesehatan: "bg-rose-50 text-rose-700 ring-rose-600/15",
  pendidikan: "bg-violet-50 text-violet-700 ring-violet-600/15",
};

function jumlahTitik({ geometry }: SpatialData["boundaries"]["features"][number]): number {
  const polygons = geometry.type === "Polygon" ? [geometry.coordinates] : geometry.coordinates;
  return polygons.reduce((total, rings) => total + Math.max(0, rings[0].length - 1), 0);
}

export default function AdminDashboard() {
  const {
    spatialData,
    ready,
    saving,
    error: dataError,
    addCategory,
    addBoundary,
    updateFacility,
    updateBoundary,
  } = useSpatialData({ importLegacyData: true });
  const [facilityDraft, setFacilityDraft] = useState<FacilityDraft | null>(null);
  const [boundaryDraft, setBoundaryDraft] = useState<BoundaryDraft | null>(null);
  const [categoryDraft, setCategoryDraft] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [dusunFilter, setDusunFilter] = useState("");
  const [validationError, setValidationError] = useState<string | null>(null);
  const facilities = spatialData.facilities.features.map(
    (feature) => feature.properties,
  );
  const filteredFacilityFeatures = spatialData.facilities.features.filter(
    (feature) =>
      (categoryFilter === "" ||
        feature.properties.kategori === categoryFilter) &&
      (dusunFilter === "" || feature.properties.dusun === dusunFilter),
  );
  const categoryOptions = [
    ...new Set([
      ...spatialData.categories,
      ...facilities.map((facility) => facility.kategori),
    ]),
  ];
  const dusunOptions = [
    ...new Set([
      ...spatialData.boundaries.features.map((feature) => feature.properties.nama),
      ...facilities.map((facility) => facility.dusun),
    ]),
  ];
  const knownDusunNames = new Set(
    spatialData.boundaries.features.map((feature) => feature.properties.nama),
  );
  const facilitiesByKnownDusun = [...new Set(
    facilities
      .filter((facility) => knownDusunNames.has(facility.dusun))
      .map((facility) => facility.dusun),
  )];
  const dusunCount = facilitiesByKnownDusun.length;
  const categoryCount = categoryOptions.length;
  const stats = [
    { label: "Total fasilitas", value: facilities.length, detail: "Titik terdata" },
    { label: "Kategori", value: categoryCount, detail: "Jenis fasilitas" },
    { label: "Dusun terjangkau", value: dusunCount, detail: "Dusun dengan fasilitas terverifikasi" },
    { label: "Batas wilayah", value: spatialData.boundaries.features.length, detail: "Area dusun" },
  ];

  function editFacilityLocation(
    feature: SpatialData["facilities"]["features"][number],
  ) {
    const [longitude, latitude] = feature.geometry.coordinates;
    setFacilityDraft({
      id: feature.properties.id,
      name: feature.properties.nama,
      category: feature.properties.kategori,
      dusun: feature.properties.dusun,
      longitude: String(longitude),
      latitude: String(latitude),
      previewCoordinates: [longitude, latitude],
    });
    setBoundaryDraft(null);
    setValidationError(null);
  }

  function editBoundary(index: number) {
    const feature = spatialData.boundaries.features[index];
    if (!feature || isBatasResmi(feature) || feature.geometry.type !== "Polygon") return;

    setBoundaryDraft({
      index,
      name: feature.properties.nama,
      outerRing: feature.geometry.coordinates[0].map(
        (coordinate) => [coordinate[0], coordinate[1]],
      ),
      isNew: false,
    });
    setFacilityDraft(null);
    setValidationError(null);
  }

  function startAddingBoundary() {
    setBoundaryDraft({
      index: -1,
      name: "",
      outerRing: [],
      isNew: true,
    });
    setFacilityDraft(null);
    setValidationError(null);
  }

  function updateCoordinate(axis: "longitude" | "latitude", value: string) {
    setFacilityDraft((current) => {
      if (!current) return current;

      const updated = { ...current, [axis]: value };
      if (updated.longitude.trim() && updated.latitude.trim()) {
        const longitude = Number(updated.longitude);
        const latitude = Number(updated.latitude);
        if (
          Number.isFinite(longitude) &&
          Number.isFinite(latitude) &&
          longitude >= -180 &&
          longitude <= 180 &&
          latitude >= -90 &&
          latitude <= 90
        ) {
          updated.previewCoordinates = [longitude, latitude];
        }
      }

      return updated;
    });
    setValidationError(null);
  }

  async function saveFacility() {
    if (!facilityDraft) return;
    const longitude = Number(facilityDraft.longitude);
    const latitude = Number(facilityDraft.latitude);

    if (
      !facilityDraft.name.trim() ||
      !facilityDraft.category.trim() ||
      !facilityDraft.longitude.trim() ||
      !facilityDraft.latitude.trim() ||
      !Number.isFinite(longitude) ||
      !Number.isFinite(latitude) ||
      longitude < -180 ||
      longitude > 180 ||
      latitude < -90 ||
      latitude > 90
    ) {
      setValidationError(
        "Isi nama, kategori, dan koordinat yang valid: bujur -180 sampai 180, lintang -90 sampai 90.",
      );
      return;
    }

    if (
      await updateFacility(facilityDraft.id, {
        name: facilityDraft.name,
        category: facilityDraft.category,
        dusun: facilityDraft.dusun,
        coordinates: [longitude, latitude],
      })
    ) {
      setFacilityDraft(null);
      setValidationError(null);
    }
  }

  async function saveBoundary() {
    if (!boundaryDraft) return;
    const minimumPoints = boundaryDraft.isNew ? 3 : 4;
    if (!boundaryDraft.name.trim() || boundaryDraft.outerRing.length < minimumPoints) {
      setValidationError(
        boundaryDraft.isNew
          ? "Isi nama dusun dan gambar batas dengan minimal tiga titik."
          : "Isi nama dusun dan pastikan batas memiliki minimal tiga titik.",
      );
      return;
    }

    const outerRing = boundaryDraft.isNew
      ? [...boundaryDraft.outerRing, boundaryDraft.outerRing[0]]
      : boundaryDraft.outerRing;
    const saved = boundaryDraft.isNew
      ? await addBoundary(boundaryDraft.name, outerRing)
      : await updateBoundary(boundaryDraft.index, {
          name: boundaryDraft.name,
          outerRing,
        });

    if (saved) {
      setBoundaryDraft(null);
      setValidationError(null);
    }
  }

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-64 flex-col bg-[#102c25] text-white lg:flex">
        <div className="flex h-[76px] items-center gap-3 border-b border-white/10 px-6">
          <div className="flex size-10 items-center justify-center rounded-xl bg-emerald-500 text-white">
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="size-6">
              <path d="M3 6.5 8.5 4l7 2.5L21 4v13.5L15.5 20l-7-2.5L3 20V6.5Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
              <path d="M8.5 4v13.5M15.5 6.5V20" stroke="currentColor" strokeWidth="1.7" />
            </svg>
          </div>
          <div>
            <p className="text-sm font-bold tracking-wide">SIG MONTONG BETOK</p>
            <p className="mt-0.5 text-[10px] font-medium uppercase tracking-[0.16em] text-emerald-200/70">
              Panel administrator
            </p>
          </div>
        </div>

        <nav aria-label="Navigasi admin" className="flex-1 space-y-1 px-3 py-6">
          <p className="px-3 pb-2 text-[10px] font-bold uppercase tracking-[0.18em] text-emerald-100/45">
            Menu utama
          </p>
          <Link
            href="/admin"
            aria-current="page"
            className="flex items-center gap-3 rounded-xl bg-emerald-500/15 px-3 py-3 text-sm font-semibold text-emerald-100 ring-1 ring-inset ring-emerald-400/20"
          >
            <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="size-5">
              <rect x="2.5" y="2.5" width="6" height="6" rx="1.3" stroke="currentColor" strokeWidth="1.5" />
              <rect x="11.5" y="2.5" width="6" height="6" rx="1.3" stroke="currentColor" strokeWidth="1.5" />
              <rect x="2.5" y="11.5" width="6" height="6" rx="1.3" stroke="currentColor" strokeWidth="1.5" />
              <rect x="11.5" y="11.5" width="6" height="6" rx="1.3" stroke="currentColor" strokeWidth="1.5" />
            </svg>
            Dashboard
          </Link>
          <Link
            href="/"
            className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-emerald-100/70 transition hover:bg-white/5 hover:text-white"
          >
            <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="size-5">
              <path d="m2 5.5 5-2 6 2 5-2v11l-5 2-6-2-5 2v-11Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
              <path d="M7 3.5v11m6-9v11" stroke="currentColor" strokeWidth="1.5" />
            </svg>
            Peta publik
          </Link>
          <Link
            href="/admin/pengguna"
            className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-emerald-100/70 transition hover:bg-white/5 hover:text-white"
          >
            <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="size-5">
              <circle cx="7" cy="6" r="3" stroke="currentColor" strokeWidth="1.5" />
              <path d="M2 17v-1a5 5 0 0 1 10 0v1H2ZM14 8a2.5 2.5 0 1 0 0-5M14 12h1a3 3 0 0 1 3 3v2h-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
            Persetujuan pengguna
          </Link>
        </nav>

        <div className="border-t border-white/10 p-4">
          <div className="rounded-xl bg-white/[0.06] p-3">
            <p className="text-xs font-semibold text-white">Database Neon</p>
            <p className="mt-1 text-[11px] leading-relaxed text-emerald-100/60">
              Data tersimpan di database dan dibagikan ke peta publik.
            </p>
          </div>
        </div>
      </aside>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-10 flex min-h-[68px] items-center justify-between gap-2 border-b border-slate-200 bg-white/95 px-3 py-2 backdrop-blur sm:h-[76px] sm:px-8">
          <div className="min-w-0 flex-1">
            <p className="truncate text-[10px] font-medium text-slate-500 sm:text-xs">SIG Desa Montong Betok / Admin</p>
            <h1 className="mt-0.5 text-base font-bold tracking-tight text-slate-900 sm:text-lg">Dashboard</h1>
          </div>
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <Link
              href="/admin/pengguna"
              className="inline-flex min-h-10 items-center rounded-xl px-2.5 py-2 text-[11px] font-semibold text-emerald-800 transition hover:bg-emerald-50 sm:px-3 sm:text-sm"
            >
              Pengguna
            </Link>
            <Link
              href="/"
              className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-[11px] font-semibold text-slate-700 shadow-sm transition hover:border-emerald-300 hover:text-emerald-800 sm:px-4 sm:text-sm"
            >
              <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="size-4">
                <path d="m2 5.5 5-2 6 2 5-2v11l-5 2-6-2-5 2v-11Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
                <path d="M7 3.5v11m6-9v11" stroke="currentColor" strokeWidth="1.5" />
              </svg>
              <span className="hidden sm:inline">Buka peta publik</span>
              <span className="sm:hidden">Peta publik</span>
            </Link>
            <SignOutButton />
          </div>
        </header>

        <div className="mx-auto max-w-7xl space-y-6 p-4 sm:p-8">
          <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-sm font-medium text-emerald-700">Ringkasan wilayah</p>
              <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
                Selamat datang, Admin
              </h2>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-500">
                Pantau data fasilitas umum dan cakupan wilayah Desa Montong Betok.
              </p>
            </div>
            <span className={`inline-flex w-fit items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold ring-1 ring-inset ${
              dataError
                ? "bg-rose-50 text-rose-800 ring-rose-600/15"
                : ready
                  ? "bg-emerald-50 text-emerald-800 ring-emerald-600/15"
                  : "bg-amber-50 text-amber-800 ring-amber-600/15"
            }`}>
              <span className={`size-1.5 rounded-full ${
                dataError ? "bg-rose-500" : ready ? "bg-emerald-500" : "bg-amber-500"
              }`} />
              {dataError ? "Koneksi bermasalah" : ready ? "Terhubung ke Neon" : "Memuat data Neon"}
            </span>
          </section>

          {dataError && (
            <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
              {dataError}
            </p>
          )}

          {boundaryDraft && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-3 backdrop-blur-sm sm:p-6">
              <div aria-hidden="true" className="absolute inset-0" />
              <section
                role="dialog"
                aria-modal="true"
                aria-labelledby="edit-boundary-title"
                className="relative z-10 max-h-[95dvh] w-full max-w-4xl overflow-y-auto rounded-2xl bg-white shadow-2xl"
              >
                <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-4 sm:px-6">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">Data wilayah</p>
                    <h2 id="edit-boundary-title" className="mt-1 text-lg font-bold text-slate-900">
                      {boundaryDraft.isNew ? "Tambah dusun" : "Edit batas dusun"}
                    </h2>
                    <p className="mt-1 text-sm text-slate-500">
                      {boundaryDraft.isNew
                        ? "Masukkan nama, lalu klik peta berurutan untuk menggambar batas dusun."
                        : "Geser titik, tambah titik dengan klik pada peta, atau hapus titik yang tidak diperlukan."}
                    </p>
                  </div>
                  <button
                    type="button"
                    aria-label="Tutup editor batas wilayah"
                    onClick={() => setBoundaryDraft(null)}
                    className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                  >
                    <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="size-5">
                      <path d="m5 5 10 10M15 5 5 15" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                    </svg>
                  </button>
                </div>

                <div className="space-y-4 p-5 sm:p-6">
                  <label className="block text-sm font-semibold text-slate-700">
                    Nama dusun
                    <input
                      type="text"
                      maxLength={100}
                      required
                      value={boundaryDraft.name}
                      onChange={(event) => {
                        setBoundaryDraft((current) =>
                          current ? { ...current, name: event.target.value } : current,
                        );
                        setValidationError(null);
                      }}
                      className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 px-3 text-sm font-normal text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10"
                    />
                  </label>

                  <BoundaryPicker
                    boundaries={spatialData.boundaries}
                    boundaryIndex={boundaryDraft.index}
                    outerRing={boundaryDraft.outerRing}
                    mode={boundaryDraft.isNew ? "create" : "edit"}
                    onChange={(outerRing) => {
                      setBoundaryDraft((current) =>
                        current ? { ...current, outerRing } : current,
                      );
                      setValidationError(null);
                    }}
                  />

                  {validationError && (
                    <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
                      {validationError}
                    </p>
                  )}
                  {dataError && (
                    <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
                      {dataError}
                    </p>
                  )}

                  <div className="flex flex-col-reverse justify-end gap-2 border-t border-slate-100 pt-4 sm:flex-row">
                    <button
                      type="button"
                      onClick={() => setBoundaryDraft(null)}
                      className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                    >
                      Batal
                    </button>
                    <button
                      type="button"
                      onClick={() => void saveBoundary()}
                      disabled={!ready || saving}
                      className="rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {saving
                        ? "Menyimpan..."
                        : boundaryDraft.isNew
                          ? "Tambah dusun"
                          : "Simpan batas"}
                    </button>
                  </div>
                </div>
              </section>
            </div>
          )}

          <section aria-label="Statistik data" className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
            {stats.map((stat, index) => (
              <article
                key={stat.label}
                className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm sm:p-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-medium text-slate-500 sm:text-sm">{stat.label}</p>
                    <p className="mt-3 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">{stat.value}</p>
                    <p className="mt-1 text-xs text-slate-400">{stat.detail}</p>
                  </div>
                  <span
                    className={`flex size-8 shrink-0 items-center justify-center rounded-xl sm:size-10 ${
                      ["bg-emerald-50 text-emerald-700", "bg-sky-50 text-sky-700", "bg-violet-50 text-violet-700", "bg-amber-50 text-amber-700"][index]
                    }`}
                  >
                    <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="size-5">
                      <path d="M2.5 5.5 7.5 3l5 2.5L17.5 3v11.5L12.5 17l-5-2.5-5 2.5V5.5Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
                      <path d="M7.5 3v11.5m5-9V17" stroke="currentColor" strokeWidth="1.5" />
                    </svg>
                  </span>
                </div>
              </article>
            ))}
          </section>

          <section className="grid gap-6 xl:grid-cols-[minmax(0,1.7fr)_minmax(280px,0.8fr)]">
            <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 sm:px-6">
                <div>
                  <h2 className="text-base font-bold text-slate-900">Data fasilitas</h2>
                  <p className="mt-1 text-xs text-slate-500">Cari fasilitas berdasarkan filter sebelum mengedit.</p>
                </div>
                <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
                  {filteredFacilityFeatures.length} dari {facilities.length} data
                </span>
              </div>
              <div className="grid gap-3 border-b border-slate-100 p-4 sm:grid-cols-2 sm:px-6">
                <label className="block text-xs font-semibold text-slate-600">
                  Filter kategori
                  <select
                    value={categoryFilter}
                    onChange={(event) => setCategoryFilter(event.target.value)}
                    className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm font-normal text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10"
                  >
                    <option value="">Semua kategori</option>
                    {categoryOptions.map((category) => (
                      <option key={category} value={category}>
                        {getCategoryLabel(category)}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block text-xs font-semibold text-slate-600">
                  Filter dusun
                  <select
                    value={dusunFilter}
                    onChange={(event) => setDusunFilter(event.target.value)}
                    className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm font-normal text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10"
                  >
                    <option value="">Semua dusun</option>
                    {dusunOptions.map((dusun) => (
                      <option key={dusun} value={dusun}>{dusun}</option>
                    ))}
                  </select>
                </label>
              </div>
              <div className="space-y-3 p-3 md:hidden">
                {filteredFacilityFeatures.length === 0 ? (
                  <p className="rounded-xl bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
                    Tidak ada fasilitas yang cocok dengan filter.
                  </p>
                ) : filteredFacilityFeatures.map((feature) => {
                  const facility = feature.properties;
                  const [longitude, latitude] = feature.geometry.coordinates;

                  return (
                    <article key={facility.id} className="rounded-xl border border-slate-200 p-3">
                      <div className="flex items-start justify-between gap-3">
                        <h3 className="text-sm font-semibold leading-5 text-slate-900">{facility.nama}</h3>
                        <span className={`shrink-0 rounded-full px-2 py-1 text-[10px] font-semibold ring-1 ring-inset ${categoryColors[facility.kategori] ?? "bg-slate-100 text-slate-700 ring-slate-500/15"}`}>
                          {getCategoryLabel(facility.kategori)}
                        </span>
                      </div>
                      <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 text-xs">
                        <div>
                          <dt className="text-slate-500">Dusun</dt>
                          <dd className="mt-0.5 font-medium text-slate-700">{facility.dusun}</dd>
                        </div>
                        <div>
                          <dt className="text-slate-500">Jam layanan</dt>
                          <dd className="mt-0.5 font-medium text-slate-700">{facility.jam || "Belum tersedia"}</dd>
                        </div>
                        <div className="col-span-2">
                          <dt className="text-slate-500">Koordinat</dt>
                          <dd className="mt-0.5 break-all font-mono text-[11px] text-slate-600">
                            {longitude.toFixed(6)}, {latitude.toFixed(6)}
                          </dd>
                        </div>
                      </dl>
                      <button
                        type="button"
                        disabled={!ready || saving}
                        onClick={() => editFacilityLocation(feature)}
                        className="mt-3 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="size-4">
                          <path d="M10 17s6-4.5 6-9a6 6 0 1 0-12 0c0 4.5 6 9 6 9Z" stroke="currentColor" strokeWidth="1.5" />
                          <circle cx="10" cy="8" r="2" stroke="currentColor" strokeWidth="1.5" />
                        </svg>
                        Edit data
                      </button>
                    </article>
                  );
                })}
              </div>
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full min-w-[850px] text-left text-sm">
                  <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    <tr>
                      <th scope="col" className="px-6 py-3">Nama fasilitas</th>
                      <th scope="col" className="px-4 py-3">Kategori</th>
                      <th scope="col" className="px-4 py-3">Dusun</th>
                      <th scope="col" className="px-4 py-3">Jam layanan</th>
                      <th scope="col" className="px-4 py-3">Koordinat</th>
                      <th scope="col" className="px-4 py-3">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredFacilityFeatures.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-6 py-10 text-center text-sm text-slate-500">
                          Tidak ada fasilitas yang cocok dengan filter.
                        </td>
                      </tr>
                    ) : filteredFacilityFeatures.map((feature) => {
                      const facility = feature.properties;
                      const [longitude, latitude] = feature.geometry.coordinates;

                      return (
                      <tr key={facility.id} className="transition hover:bg-slate-50/80">
                        <th scope="row" className="px-6 py-4 font-semibold text-slate-800">
                          <span className="flex items-center gap-3">
                            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
                              <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="size-4">
                                <path d="M16 8.5c0 4-6 8.5-6 8.5S4 12.5 4 8.5a6 6 0 1 1 12 0Z" stroke="currentColor" strokeWidth="1.5" />
                                <circle cx="10" cy="8" r="1.8" stroke="currentColor" strokeWidth="1.5" />
                              </svg>
                            </span>
                            {facility.nama}
                          </span>
                        </th>
                        <td className="px-4 py-4">
                          <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${categoryColors[facility.kategori] ?? "bg-slate-100 text-slate-700 ring-slate-500/15"}`}>
                            {getCategoryLabel(facility.kategori)}
                          </span>
                        </td>
                        <td className="px-4 py-4 text-slate-600">{facility.dusun}</td>
                        <td className="px-4 py-4 text-slate-600">{facility.jam || "Belum tersedia"}</td>
                        <td className="whitespace-nowrap px-4 py-4 font-mono text-xs text-slate-500">
                          {longitude.toFixed(6)}, {latitude.toFixed(6)}
                        </td>
                        <td className="px-4 py-4">
                          <button
                            type="button"
                            disabled={!ready || saving}
                            onClick={() => editFacilityLocation(feature)}
                            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="size-4">
                              <path d="M10 17s6-4.5 6-9a6 6 0 1 0-12 0c0 4.5 6 9 6 9Z" stroke="currentColor" strokeWidth="1.5" />
                              <circle cx="10" cy="8" r="2" stroke="currentColor" strokeWidth="1.5" />
                            </svg>
                            Edit data
                          </button>
                        </td>
                      </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </article>

            <div className="space-y-6">
              <article aria-labelledby="manage-categories-title" className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h2 id="manage-categories-title" className="text-base font-bold text-slate-900">
                      Kelola kategori
                    </h2>
                    <p className="mt-1 text-xs leading-relaxed text-slate-500">
                      Kategori baru tersedia di filter peta dan pilihan saat mengedit fasilitas.
                    </p>
                  </div>
                  <span className="shrink-0 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
                    {categoryOptions.length} kategori
                  </span>
                </div>
                <form
                  className="mt-4 flex flex-col gap-2 sm:flex-row"
                  onSubmit={async (event) => {
                    event.preventDefault();
                    if (await addCategory(categoryDraft)) setCategoryDraft("");
                  }}
                >
                  <label className="sr-only" htmlFor="kategori-baru">
                    Nama kategori baru
                  </label>
                  <input
                    id="kategori-baru"
                    type="text"
                    required
                    value={categoryDraft}
                    onChange={(event) => setCategoryDraft(event.target.value)}
                    placeholder="Contoh: Pariwisata"
                    maxLength={60}
                    disabled={!ready || saving}
                    className="h-10 min-w-0 flex-1 rounded-xl border border-slate-200 px-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 disabled:bg-slate-50"
                  />
                  <button
                    type="submit"
                    disabled={!ready || saving || !categoryDraft.trim()}
                    className="h-10 rounded-xl bg-emerald-700 px-4 text-sm font-semibold text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {saving ? "Menyimpan..." : "Tambah kategori"}
                  </button>
                </form>
                <ul aria-label="Kategori terdaftar" className="mt-4 divide-y divide-slate-100">
                  {categoryOptions.map((category) => (
                    <li key={category} className="flex items-center justify-between gap-3 py-2 text-sm">
                      <span className="font-medium text-slate-700">{getCategoryLabel(category)}</span>
                      <span className="shrink-0 text-xs text-slate-500">
                        {facilities.filter((facility) => facility.kategori === category).length} fasilitas
                      </span>
                    </li>
                  ))}
                </ul>
              </article>

              <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold text-slate-900">Cakupan dusun</h2>
                  <span className="text-xs font-medium text-slate-400">{dusunCount} dusun</span>
                </div>
                <div className="mt-5 space-y-4">
                  {facilitiesByKnownDusun.length > 0 ? facilitiesByKnownDusun.map((dusun) => {
                    const count = facilities.filter((facility) => facility.dusun === dusun).length;
                    const percentage = Math.round((count / facilities.length) * 100);

                    return (
                      <div key={dusun}>
                        <div className="mb-2 flex items-center justify-between text-sm">
                          <span className="font-semibold text-slate-700">{dusun}</span>
                          <span className="text-xs text-slate-500">{count} fasilitas</span>
                        </div>
                        <div
                          className="h-2 overflow-hidden rounded-full bg-slate-100"
                          role="progressbar"
                          aria-label={`Cakupan fasilitas ${dusun}`}
                          aria-valuenow={percentage}
                          aria-valuemin={0}
                          aria-valuemax={100}
                        >
                          <div
                            className="h-full rounded-full bg-emerald-500"
                            style={{ width: `${percentage}%` }}
                          />
                        </div>
                      </div>
                    );
                  }) : (
                    <p className="text-sm leading-relaxed text-slate-500">
                      Belum ada fasilitas yang terhubung ke nama dusun terverifikasi.
                    </p>
                  )}
                </div>
              </article>

              <article className="overflow-hidden rounded-2xl bg-[#102c25] p-5 text-white shadow-sm">
                <div className="flex items-center gap-3">
                  <span className="flex size-10 items-center justify-center rounded-xl bg-white/10 text-emerald-200">
                    <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="size-5">
                      <path d="m2 5.5 5-2 6 2 5-2v11l-5 2-6-2-5 2v-11Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
                      <path d="M7 3.5v11m6-9v11" stroke="currentColor" strokeWidth="1.5" />
                    </svg>
                  </span>
                  <div>
                    <h2 className="text-sm font-bold">Jelajahi peta</h2>
                    <p className="mt-0.5 text-xs text-emerald-100/60">Lihat sebaran fasilitas di wilayah desa.</p>
                  </div>
                </div>
                <Link
                  href="/"
                  className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-400"
                >
                  Buka peta publik
                  <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="size-4">
                    <path d="M4 10h12m-5-5 5 5-5 5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </Link>
              </article>
            </div>
          </section>

          <section aria-label="Batas wilayah dusun" className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="flex flex-col gap-3 border-b border-slate-100 px-3 py-4 sm:flex-row sm:items-start sm:justify-between sm:px-6">
              <div>
                <h2 className="text-base font-bold text-slate-900">Batas wilayah dan nama dusun</h2>
                <p className="mt-1 text-xs text-slate-500">
                  Batas dusun resmi mengikuti data SLS BPS. Anda dapat menambah wilayah sendiri dan mengubahnya.
                </p>
                <p className="mt-2 max-w-2xl rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-900">
                  Batas BPS Wilkerstat 2025 adalah batas statistik, bukan penetapan batas administrasi. Konfirmasi ke pemerintah desa sebelum dipakai untuk urusan hukum atau lahan.
                </p>
              </div>
              <div className="flex shrink-0 items-center justify-between gap-2 sm:justify-start">
                <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
                  {spatialData.boundaries.features.length} wilayah
                </span>
                <button
                  type="button"
                  disabled={!ready || saving}
                  onClick={startAddingBoundary}
                  className="min-h-10 rounded-lg bg-emerald-700 px-3 py-2 text-xs font-semibold text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Tambah dusun
                </button>
              </div>
            </div>
            <div className="space-y-3 p-3 md:hidden">
              {spatialData.boundaries.features.map((feature, index) => (
                <article key={`${feature.properties.nama}-${index}`} className="rounded-xl border border-slate-200 p-3">
                  <h3 className="text-sm font-semibold text-slate-900">{feature.properties.nama}</h3>
                  {feature.properties.sumberNama && (
                    <p className="mt-1 text-xs text-slate-500">{feature.properties.sumberNama}</p>
                  )}
                  <div className="mt-3 flex items-center justify-between gap-3">
                    <span className="text-xs text-slate-600">
                      {jumlahTitik(feature)} titik batas
                    </span>
                    <button
                      type="button"
                      disabled={!ready || saving || isBatasResmi(feature)}
                      onClick={() => editBoundary(index)}
                      className="min-h-10 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {isBatasResmi(feature) ? "Batas resmi" : "Edit batas"}
                    </button>
                  </div>
                </article>
              ))}
            </div>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[560px] text-left text-sm">
                <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  <tr>
                    <th scope="col" className="px-6 py-3">Nama dusun</th>
                    <th scope="col" className="px-4 py-3">Jumlah titik batas</th>
                    <th scope="col" className="px-4 py-3">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {spatialData.boundaries.features.map((feature, index) => (
                    <tr key={`${feature.properties.nama}-${index}`} className="hover:bg-slate-50/80">
                      <th scope="row" className="px-6 py-4 font-semibold text-slate-800">
                        <span className="block">{feature.properties.nama}</span>
                        {feature.properties.sumberNama && (
                          <span className="mt-1 block text-xs font-normal text-slate-500">
                            {feature.properties.sumberNama}
                          </span>
                        )}
                      </th>
                      <td className="px-4 py-4 text-slate-600">
                        {jumlahTitik(feature)} titik
                      </td>
                      <td className="px-4 py-4">
                        <button
                          type="button"
                          disabled={!ready || saving || isBatasResmi(feature)}
                          onClick={() => editBoundary(index)}
                          className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {isBatasResmi(feature) ? "Batas resmi" : "Edit batas"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <footer className="pb-2 text-center text-xs text-slate-400">
            SIG Desa Montong Betok · Dashboard administrator
          </footer>
        </div>
      </div>

      {facilityDraft && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-3 backdrop-blur-sm sm:p-6">
          <div aria-hidden="true" className="absolute inset-0" />
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="edit-facility-title"
            className="relative z-10 max-h-[95dvh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-4 sm:px-6">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">Data spasial</p>
                <h2 id="edit-facility-title" className="mt-1 text-lg font-bold text-slate-900">
                  Edit fasilitas
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Ubah nama, kategori, dusun, dan lokasi fasilitas.
                </p>
              </div>
              <button
                type="button"
                aria-label="Tutup editor lokasi"
                onClick={() => setFacilityDraft(null)}
                className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
              >
                <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="size-5">
                  <path d="m5 5 10 10M15 5 5 15" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                </svg>
              </button>
            </div>

            <div className="space-y-4 p-5 sm:p-6">
              <label className="block text-sm font-semibold text-slate-700">
                Nama fasilitas
                <input
                  type="text"
                  maxLength={120}
                  required
                  value={facilityDraft.name}
                  onChange={(event) => {
                    setFacilityDraft((current) =>
                      current ? { ...current, name: event.target.value } : current,
                    );
                    setValidationError(null);
                  }}
                  className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 px-3 text-sm font-normal text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10"
                />
              </label>

              <label className="block text-sm font-semibold text-slate-700">
                Kategori
                <select
                  required
                  value={facilityDraft.category}
                  onChange={(event) => {
                    setFacilityDraft((current) =>
                      current
                        ? { ...current, category: event.target.value }
                        : current,
                    );
                    setValidationError(null);
                  }}
                  className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-normal text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10"
                >
                  {categoryOptions.map((category) => (
                    <option key={category} value={category}>
                      {getCategoryLabel(category)}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block text-sm font-semibold text-slate-700">
                Dusun
                <select
                  required
                  value={facilityDraft.dusun}
                  onChange={(event) => {
                    setFacilityDraft((current) =>
                      current ? { ...current, dusun: event.target.value } : current,
                    );
                    setValidationError(null);
                  }}
                  className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-normal text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10"
                >
                  {dusunOptions.map((dusun) => (
                    <option key={dusun} value={dusun}>{dusun}</option>
                  ))}
                </select>
                <span className="mt-1 block text-xs font-normal text-slate-500">
                  Mengikuti lokasi titik. Pilihan ini hanya dipakai bila titik di luar semua dusun.
                </span>
              </label>

              <LocationPicker
                facilityData={spatialData.facilities}
                boundaryData={spatialData.boundaries}
                coordinates={facilityDraft.previewCoordinates}
                onCoordinatesChange={(coordinates) => {
                  setFacilityDraft((current) =>
                    current
                      ? {
                          ...current,
                          longitude: coordinates[0].toFixed(6),
                          latitude: coordinates[1].toFixed(6),
                          previewCoordinates: coordinates,
                        }
                      : current,
                  );
                  setValidationError(null);
                }}
              />

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block text-sm font-semibold text-slate-700">
                  Bujur (longitude)
                  <input
                    type="number"
                    inputMode="decimal"
                    step="any"
                    min="-180"
                    max="180"
                    value={facilityDraft.longitude}
                    onChange={(event) => updateCoordinate("longitude", event.target.value)}
                    className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 px-3 font-mono text-sm font-normal text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10"
                  />
                </label>
                <label className="block text-sm font-semibold text-slate-700">
                  Lintang (latitude)
                  <input
                    type="number"
                    inputMode="decimal"
                    step="any"
                    min="-90"
                    max="90"
                    value={facilityDraft.latitude}
                    onChange={(event) => updateCoordinate("latitude", event.target.value)}
                    className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 px-3 font-mono text-sm font-normal text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10"
                  />
                </label>
              </div>

              {validationError && (
                <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
                  {validationError}
                </p>
              )}
              {dataError && (
                <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
                  {dataError}
                </p>
              )}

              <div className="flex flex-col-reverse justify-end gap-2 border-t border-slate-100 pt-4 sm:flex-row">
                <button
                  type="button"
                  onClick={() => setFacilityDraft(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={() => void saveFacility()}
                  disabled={!ready || saving}
                  className="rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {saving ? "Menyimpan..." : "Simpan perubahan"}
                </button>
              </div>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}