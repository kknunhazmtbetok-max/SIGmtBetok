// Menyatukan data tersimpan dengan batas resmi BPS. Murni (tanpa import runtime)
// supaya bisa diuji langsung: node scripts/check-sinkron.mjs
import type { BoundaryCollection, FacilityCollection } from "./facilities";

type Boundary = BoundaryCollection["features"][number];

export const BELUM_DIVERIFIKASI = "Belum diverifikasi";

export function isBatasResmi(feature: Boundary): boolean {
  return feature.properties.sumberNama?.startsWith("BPS ") ?? false;
}

function diDalamRing(x: number, y: number, ring: GeoJSON.Position[]): boolean {
  let dalam = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) dalam = !dalam;
  }
  return dalam;
}

export function diDalam(point: GeoJSON.Position, geometry: Boundary["geometry"]): boolean {
  const polygons = geometry.type === "Polygon" ? [geometry.coordinates] : geometry.coordinates;
  // Aturan genap-ganjil atas semua ring menangani lubang.
  return polygons.some(
    (rings) => rings.filter((ring) => diDalamRing(point[0], point[1], ring)).length % 2 === 1,
  );
}

export function sinkronkan(
  facilities: FacilityCollection,
  boundaries: BoundaryCollection,
  cadanganResmi: BoundaryCollection,
): { facilities: FacilityCollection; boundaries: BoundaryCollection } {
  const tersimpan = boundaries.features.filter(isBatasResmi);
  const resmi = tersimpan.length > 0 ? tersimpan : cadanganResmi.features;
  const namaResmi = new Set(resmi.map((feature) => feature.properties.nama));
  // Batas resmi selalu menang, jadi satu dusun tidak pernah punya dua poligon.
  const gabungan = [
    ...resmi,
    ...boundaries.features.filter(
      (feature) => !isBatasResmi(feature) && !namaResmi.has(feature.properties.nama),
    ),
  ];
  const dikenal = new Set(gabungan.map((feature) => feature.properties.nama));

  return {
    boundaries: { type: "FeatureCollection", features: gabungan },
    facilities: {
      ...facilities,
      features: facilities.features.map((feature) => {
        const lama = feature.properties.dusun;
        // Lokasi titik yang menentukan; isian admin hanya dipakai di luar semua dusun.
        const dusun =
          gabungan.find((batas) => diDalam(feature.geometry.coordinates, batas.geometry))
            ?.properties.nama ?? (dikenal.has(lama) ? lama : BELUM_DIVERIFIKASI);
        if (dusun === lama) return feature;
        return { ...feature, properties: { ...feature.properties, dusun } };
      }),
    },
  };
}
