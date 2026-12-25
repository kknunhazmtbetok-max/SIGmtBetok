"use client";

import { useCallback, useEffect, useState } from "react";
import {
  DEFAULT_SPATIAL_DATA,
  SPATIAL_STORAGE_KEY,
  isBoundaryCollection,
  isSpatialData,
  normalizeSpatialData,
  type BoundaryCollection,
  type SpatialData,
} from "@/lib/facilities";
import { getCategoryLabel } from "@/lib/constants";
import { isBatasResmi } from "@/lib/sinkron";

type Coordinates = [number, number];
type FacilityUpdate = {
  name: string;
  category: string;
  dusun: string;
  coordinates: Coordinates;
};
type BoundaryUpdate = {
  name: string;
  outerRing: GeoJSON.Position[];
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function responseError(payload: unknown, fallback: string): string {
  return isRecord(payload) && typeof payload.error === "string"
    ? payload.error
    : fallback;
}

function readLegacySpatialData():
  | { data: SpatialData; warning: null }
  | { data: null; warning: string | null } {
  const savedSpatialData = window.localStorage.getItem(SPATIAL_STORAGE_KEY);
  if (savedSpatialData === null) return { data: null, warning: null };

  try {
    const parsed: unknown = JSON.parse(savedSpatialData);
    if (!isSpatialData(parsed)) {
      return {
        data: null,
        warning: "Data lokal lama tidak valid dan tidak dapat diimpor.",
      };
    }

    return { data: normalizeSpatialData(parsed), warning: null };
  } catch {
    return {
      data: null,
      warning: "Data lokal lama tidak dapat dibaca dan tidak diimpor.",
    };
  }
}

function errorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : "Terjadi kesalahan yang tidak diketahui.";
}

export function useSpatialData(options: { importLegacyData?: boolean } = {}) {
  const importLegacyData = options.importLegacyData ?? false;
  const [spatialData, setSpatialData] = useState(DEFAULT_SPATIAL_DATA);
  const [ready, setReady] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    async function loadSpatialData() {
      setReady(false);
      setError(null);
      try {
        const response = await fetch("/api/spatial-data", {
          cache: "no-store",
          signal: controller.signal,
        });
        const payload: unknown = await response.json();
        if (!response.ok) {
          throw new Error(
            responseError(payload, "Data SIG gagal dimuat dari server."),
          );
        }
        if (!isRecord(payload) || !isSpatialData(payload.data)) {
          throw new Error("Respons data spasial dari server tidak valid.");
        }

        let nextData = normalizeSpatialData(payload.data);
        let warning: string | null = null;
        if (importLegacyData && payload.canImportLocalData === true) {
          const legacyData = readLegacySpatialData();
          warning = legacyData.warning;
          if (legacyData.data) {
            if (JSON.stringify(legacyData.data) !== JSON.stringify(nextData)) {
              const importResponse = await fetch("/api/spatial-data", {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(legacyData.data),
                signal: controller.signal,
              });
              const importedPayload: unknown = await importResponse.json();
              if (!importResponse.ok) {
                throw new Error(
                  `Data lokal belum berhasil diimpor: ${responseError(
                    importedPayload,
                    "penyimpanan ditolak oleh server.",
                  )}`,
                );
              }
              if (
                !isRecord(importedPayload) ||
                !isSpatialData(importedPayload.data)
              ) {
                throw new Error("Respons impor data lokal dari server tidak valid.");
              }
              nextData = normalizeSpatialData(importedPayload.data);
            }
            window.localStorage.removeItem(SPATIAL_STORAGE_KEY);
          }
        }

        setSpatialData(nextData);
        setError(warning);
        setReady(true);
      } catch (loadError) {
        if (controller.signal.aborted) return;
        setError(`Gagal memuat data spasial: ${errorMessage(loadError)}`);
      }
    }

    void loadSpatialData();

    return () => {
      controller.abort();
    };
  }, [importLegacyData]);

  const saveSpatialData = useCallback(async (updatedData: SpatialData): Promise<boolean> => {
    if (!ready || saving) {
      setError("Tunggu data selesai dimuat sebelum menyimpan.");
      return false;
    }

    setSaving(true);
    setError(null);
    try {
      const response = await fetch("/api/spatial-data", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updatedData),
      });
      const payload: unknown = await response.json();
      if (!response.ok) {
        throw new Error(
          responseError(payload, "Data spasial gagal disimpan ke server."),
        );
      }
      if (!isRecord(payload) || !isSpatialData(payload.data)) {
        throw new Error("Respons penyimpanan data spasial tidak valid.");
      }

      setSpatialData(normalizeSpatialData(payload.data));
      setError(null);
      return true;
    } catch (saveError) {
      setError(`Gagal menyimpan data spasial: ${errorMessage(saveError)}`);
      return false;
    } finally {
      setSaving(false);
    }
  }, [ready, saving]);

  const updateFacility = useCallback(
    async (facilityId: number, update: FacilityUpdate): Promise<boolean> => {
      if (!ready || saving) {
        setError("Tunggu data spasial selesai dimuat sebelum menyimpan.");
        return false;
      }
      if (!update.name.trim() || !update.category.trim() || !update.dusun.trim()) {
        setError("Nama fasilitas, kategori, dan dusun wajib diisi.");
        return false;
      }

      const featureExists = spatialData.facilities.features.some(
        (feature) => feature.properties.id === facilityId,
      );
      if (!featureExists) {
        setError("Fasilitas yang akan diperbarui tidak ditemukan.");
        return false;
      }

      const updatedData: SpatialData = {
        ...spatialData,
        facilities: {
          ...spatialData.facilities,
          features: spatialData.facilities.features.map((feature) =>
            feature.properties.id === facilityId
              ? {
                  ...feature,
                  properties: {
                    ...feature.properties,
                    nama: update.name.trim(),
                    kategori: update.category.trim(),
                    dusun: update.dusun.trim(),
                  },
                  geometry: {
                    type: "Point",
                    coordinates: update.coordinates,
                  },
                }
              : feature,
          ),
        },
      };

      return saveSpatialData(updatedData);
    },
    [ready, saveSpatialData, saving, spatialData],
  );

  const addCategory = useCallback(
    async (category: string): Promise<boolean> => {
      if (!ready || saving) {
        setError("Tunggu data spasial selesai dimuat sebelum menambah kategori.");
        return false;
      }

      const newCategory = category.trim();
      if (!newCategory) {
        setError("Nama kategori wajib diisi.");
        return false;
      }
      if (
        spatialData.categories.some(
          (existingCategory) => {
            const normalizedCategory = newCategory.toLocaleLowerCase("id");
            return (
              existingCategory.trim().toLocaleLowerCase("id") ===
                normalizedCategory ||
              getCategoryLabel(existingCategory)
                .trim()
                .toLocaleLowerCase("id") === normalizedCategory
            );
          },
        )
      ) {
        setError("Kategori tersebut sudah tersedia.");
        return false;
      }

      return saveSpatialData({
        ...spatialData,
        categories: [...spatialData.categories, newCategory],
      });
    },
    [ready, saveSpatialData, saving, spatialData],
  );

  const addBoundary = useCallback(
    async (name: string, outerRing: GeoJSON.Position[]): Promise<boolean> => {
      if (!ready || saving) {
        setError("Tunggu data spasial selesai dimuat sebelum menambah dusun.");
        return false;
      }

      const newName = name.trim();
      if (!newName) {
        setError("Nama dusun wajib diisi.");
        return false;
      }
      if (outerRing.length < 4) {
        setError("Batas dusun harus memiliki sedikitnya tiga titik.");
        return false;
      }
      const distinctVertices = new Set(
        outerRing
          .slice(0, -1)
          .map(([longitude, latitude]) => `${longitude},${latitude}`),
      );
      if (distinctVertices.size < 3) {
        setError("Batas dusun harus memiliki sedikitnya tiga titik yang berbeda.");
        return false;
      }
      if (
        spatialData.boundaries.features.some(
          (feature) =>
            feature.properties.nama.trim().toLocaleLowerCase("id") ===
            newName.toLocaleLowerCase("id"),
        )
      ) {
        setError("Nama dusun tersebut sudah digunakan.");
        return false;
      }

      const updatedBoundaries: BoundaryCollection = {
        ...spatialData.boundaries,
        features: [
          ...spatialData.boundaries.features,
          {
            type: "Feature",
            properties: {
              nama: newName,
              status: "perkiraan",
              sumberNama: "Ditambahkan admin; batas perlu diverifikasi",
            },
            geometry: {
              type: "Polygon",
              coordinates: [outerRing],
            },
          },
        ],
      };
      if (!isBoundaryCollection(updatedBoundaries)) {
        setError("Batas dusun tidak valid. Periksa titik poligon.");
        return false;
      }

      return saveSpatialData({
        ...spatialData,
        boundaries: updatedBoundaries,
      });
    },
    [ready, saveSpatialData, saving, spatialData],
  );

  const updateBoundary = useCallback(
    async (boundaryIndex: number, update: BoundaryUpdate): Promise<boolean> => {
      if (!ready || saving) {
        setError("Tunggu data spasial selesai dimuat sebelum menyimpan.");
        return false;
      }
      if (!update.name.trim()) {
        setError("Nama dusun tidak boleh kosong.");
        return false;
      }
      if (update.outerRing.length < 4) {
        setError("Batas wilayah harus memiliki sedikitnya tiga titik.");
        return false;
      }

      const currentBoundary =
        spatialData.boundaries.features[boundaryIndex];
      if (!currentBoundary) {
        setError("Batas wilayah yang akan diperbarui tidak ditemukan.");
        return false;
      }
      if (
        spatialData.boundaries.features.some(
          (feature, index) =>
            index !== boundaryIndex &&
            feature.properties.nama.trim().toLocaleLowerCase("id") ===
              update.name.trim().toLocaleLowerCase("id"),
        )
      ) {
        setError("Nama dusun tersebut sudah digunakan.");
        return false;
      }

      if (isBatasResmi(currentBoundary) || currentBoundary.geometry.type !== "Polygon") {
        setError("Batas resmi BPS tidak dapat diubah.");
        return false;
      }
      const polygon = currentBoundary.geometry;

      const updatedBoundaries: BoundaryCollection = {
        ...spatialData.boundaries,
        features: spatialData.boundaries.features.map((feature, index) =>
          index === boundaryIndex
            ? {
                ...feature,
                properties: { ...feature.properties, nama: update.name.trim() },
                geometry: {
                  ...polygon,
                  coordinates: [
                    update.outerRing,
                    ...polygon.coordinates.slice(1),
                  ],
                },
              }
            : feature,
        ),
      };
      if (!isBoundaryCollection(updatedBoundaries)) {
        setError("Batas wilayah tidak valid. Periksa titik poligon.");
        return false;
      }

      const oldName = currentBoundary.properties.nama;
      const newName = update.name.trim();
      const updatedFacilities =
        oldName === newName
          ? spatialData.facilities
          : {
              ...spatialData.facilities,
              features: spatialData.facilities.features.map((feature) =>
                feature.properties.dusun === oldName
                  ? {
                      ...feature,
                      properties: {
                        ...feature.properties,
                        dusun: newName,
                      },
                    }
                  : feature,
              ),
            };

      return saveSpatialData({
        ...spatialData,
        facilities: updatedFacilities,
        boundaries: updatedBoundaries,
      });
    },
    [ready, saveSpatialData, saving, spatialData],
  );

  return {
    spatialData,
    ready,
    saving,
    error,
    addCategory,
    addBoundary,
    updateFacility,
    updateBoundary,
  };
}
