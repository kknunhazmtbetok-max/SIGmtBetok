import initialFacilities from "@/data/mock/fasilitas.json";
import { CATEGORY_LABELS } from "@/lib/constants";
import { isBatasResmi, sinkronkan } from "@/lib/sinkron";
import type { Fasilitas } from "@/lib/types";
import { DUSUN_RESMI, SLS } from "@/lib/wilayah";

export type FacilityCollection = GeoJSON.FeatureCollection<
  GeoJSON.Point,
  Fasilitas
>;

export type BoundaryProperties = {
  nama: string;
  status?: "perkiraan" | "terverifikasi";
  sumberNama?: string;
};

export type BoundaryCollection = GeoJSON.FeatureCollection<
  GeoJSON.Polygon | GeoJSON.MultiPolygon,
  BoundaryProperties
>;

export type SpatialData = {
  facilities: FacilityCollection;
  boundaries: BoundaryCollection;
  categories: string[];
  sls: typeof SLS;
};

export type StoredSpatialData = Omit<SpatialData, "categories" | "sls"> & {
  categories?: string[];
  sls?: typeof SLS;
};

export const DEFAULT_FACILITY_COLLECTION =
  initialFacilities as FacilityCollection;
export const DEFAULT_BOUNDARY_COLLECTION: BoundaryCollection = DUSUN_RESMI;
export const DEFAULT_SPATIAL_DATA: SpatialData = {
  ...sinkronkan(DEFAULT_FACILITY_COLLECTION, DEFAULT_BOUNDARY_COLLECTION, DUSUN_RESMI),
  categories: Object.keys(CATEGORY_LABELS),
  sls: SLS,
};

// Use a fresh key so old browser edits remain intact while the refreshed defaults load.
export const SPATIAL_STORAGE_KEY = "sig-montong-betok:spatial-data:v2";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export function isFacilityCollection(
  value: unknown,
): value is FacilityCollection {
  if (!isRecord(value) || value.type !== "FeatureCollection") return false;
  if (!Array.isArray(value.features)) return false;

  return value.features.every((feature: unknown) => {
    if (!isRecord(feature) || feature.type !== "Feature") return false;
    if (!isRecord(feature.geometry) || feature.geometry.type !== "Point") {
      return false;
    }

    const coordinates = feature.geometry.coordinates;
    if (!Array.isArray(coordinates) || coordinates.length < 2) return false;
    const [longitude, latitude] = coordinates;
    if (
      typeof longitude !== "number" ||
      typeof latitude !== "number" ||
      !Number.isFinite(longitude) ||
      !Number.isFinite(latitude) ||
      longitude < -180 ||
      longitude > 180 ||
      latitude < -90 ||
      latitude > 90
    ) {
      return false;
    }

    if (!isRecord(feature.properties)) return false;
    const properties = feature.properties;
    return (
      typeof properties.id === "number" &&
      typeof properties.nama === "string" &&
      typeof properties.kategori === "string" &&
      typeof properties.dusun === "string" &&
      typeof properties.jam === "string" &&
      typeof properties.kontak === "string" &&
      (properties.sumber === undefined ||
        typeof properties.sumber === "string") &&
      (properties.urlSumber === undefined ||
        typeof properties.urlSumber === "string")
    );
  });
}

function isPosition(value: unknown): value is GeoJSON.Position {
  if (!Array.isArray(value) || value.length < 2) return false;
  const [longitude, latitude] = value;
  return (
    typeof longitude === "number" &&
    typeof latitude === "number" &&
    Number.isFinite(longitude) &&
    Number.isFinite(latitude) &&
    longitude >= -180 &&
    longitude <= 180 &&
    latitude >= -90 &&
    latitude <= 90
  );
}

function isPolygonRings(rings: unknown): boolean {
  if (!Array.isArray(rings) || rings.length === 0) return false;
  return rings.every((ring: unknown) => {
    if (!Array.isArray(ring) || ring.length < 4 || !ring.every(isPosition)) return false;
    const first = ring[0];
    const last = ring[ring.length - 1];
    return first[0] === last[0] && first[1] === last[1];
  });
}

export function isBoundaryCollection(
  value: unknown,
): value is BoundaryCollection {
  if (!isRecord(value) || value.type !== "FeatureCollection") return false;
  if (!Array.isArray(value.features)) return false;

  return value.features.every((feature: unknown) => {
    if (!isRecord(feature) || feature.type !== "Feature") return false;
    if (!isRecord(feature.geometry)) return false;
    const { type, coordinates } = feature.geometry;
    if (type === "Polygon") {
      if (!isPolygonRings(coordinates)) return false;
    } else if (type === "MultiPolygon") {
      if (!Array.isArray(coordinates) || coordinates.length === 0) return false;
      if (!coordinates.every(isPolygonRings)) return false;
    } else {
      return false;
    }

    if (!isRecord(feature.properties)) return false;
    return (
      typeof feature.properties.nama === "string" &&
      (feature.properties.status === undefined ||
        feature.properties.status === "perkiraan" ||
        feature.properties.status === "terverifikasi") &&
      (feature.properties.sumberNama === undefined ||
        typeof feature.properties.sumberNama === "string")
    );
  });
}

export function isSpatialData(value: unknown): value is StoredSpatialData {
  if (!isRecord(value)) return false;
  return (
    isFacilityCollection(value.facilities) &&
    isBoundaryCollection(value.boundaries) &&
    (value.categories === undefined ||
      (Array.isArray(value.categories) &&
        value.categories.every((category) => typeof category === "string")))
  );
}

export function normalizeSpatialData(value: StoredSpatialData): SpatialData {
  return {
    sls: value.sls ?? SLS,
    ...sinkronkan(value.facilities, value.boundaries, DUSUN_RESMI),
    categories: [
      ...new Set([
        ...DEFAULT_SPATIAL_DATA.categories,
        ...value.facilities.features.map(
          (feature) => feature.properties.kategori,
        ),
        ...(value.categories ?? []),
      ]),
    ],
  };
}

// Batas resmi dan SLS tinggal di tabel sig_wilayah, jadi tidak ikut disimpan di sini.
export function untukDisimpan(data: SpatialData): StoredSpatialData {
  return {
    facilities: data.facilities,
    categories: data.categories,
    boundaries: {
      type: "FeatureCollection",
      features: data.boundaries.features.filter((feature) => !isBatasResmi(feature)),
    },
  };
}
