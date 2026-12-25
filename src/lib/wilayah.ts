import desaJson from "@/data/wilayah/desa.json";
import dusunJson from "@/data/wilayah/dusun.json";
import slsJson from "@/data/wilayah/sls.json";

// Sumber: BPS Wilkerstat 2025_1. Dibangun oleh scripts/build-wilayah.mjs.
export type SlsProperties = {
  kode: string;
  jenis: "rt" | "sawah";
  nama: string;
  dusun: string;
  luasHa: number;
  titik: number[];
};

type Area = GeoJSON.Polygon | GeoJSON.MultiPolygon;

export const DESA = desaJson as unknown as GeoJSON.FeatureCollection<Area>;
export const SLS = slsJson as unknown as GeoJSON.FeatureCollection<Area, SlsProperties>;
export const DUSUN_RESMI = dusunJson as unknown as import("@/lib/facilities").BoundaryCollection;

export const jumlahRt = (sls: typeof SLS) => sls.features.filter((f) => f.properties.jenis === "rt").length;
export const luasHa = (sls: typeof SLS) => Math.round(sls.features.reduce((t, f) => t + f.properties.luasHa, 0));

const PALET = [
  "#e6550d", "#3182bd", "#31a354", "#756bb1", "#d6336c", "#0c8599",
  "#b08900", "#8c510a", "#2f4b7c", "#c92a2a", "#5c940d",
];
const WARNA = new Map(DUSUN_RESMI.features.map((f, i) => [f.properties.nama, PALET[i % PALET.length]]));

export function warnaDusun(nama: string): string {
  return WARNA.get(nama) ?? "#64748b";
}

export type Bbox = [number, number, number, number];

export function bbox(geometry: Area): Bbox {
  const box: Bbox = [180, 90, -180, -90];
  for (const [x, y] of geometry.coordinates.flat(geometry.type === "Polygon" ? 1 : 2) as number[][]) {
    box[0] = Math.min(box[0], x);
    box[1] = Math.min(box[1], y);
    box[2] = Math.max(box[2], x);
    box[3] = Math.max(box[3], y);
  }
  return box;
}

export function titikLabel(geometry: Area, titik?: number[]): number[] {
  if (titik) return titik;
  const [x1, y1, x2, y2] = bbox(geometry);
  return [(x1 + x2) / 2, (y1 + y2) / 2];
}
