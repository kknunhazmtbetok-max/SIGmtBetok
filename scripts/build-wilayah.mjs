// Bangun data wilayah (SLS -> dusun -> desa) dari batas SLS BPS Wilkerstat 2025_1.
// Jalankan: node scripts/build-wilayah.mjs
import { readFileSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
import * as turf from "@turf/turf";

const dir = new URL("../src/data/wilayah/", import.meta.url);
const source = JSON.parse(readFileSync(new URL("sumber-sls-ID5203031003.geojson", dir), "utf8"));

// Ejaan sumber yang tidak konsisten, disamakan per dusun.
const EJAAN = {
  "Lekong Lime Selatan": "Lekong Lima Selatan",
  "Lekok Rempung": "Lekong Rempung",
  Temubireng: "Temu Bireng",
};
const title = (s) => s.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase()).trim();

function parse(raw) {
  const upper = raw.toUpperCase().replace(/\s+/g, " ");
  if (upper.startsWith("SAWAH")) return { jenis: "sawah", nama: title(upper), dusun: "" };
  const match = upper.replace("DUDUN", "DUSUN").replace("KANGGODUSUN", "KANGGO DUSUN")
    .match(/^RT ?(\d+) (.+?) DUSUN (.+)$/);
  assert(match, `Nama SLS tidak dikenali: ${raw}`);
  const [, rt, gubuk, dusun] = match;
  const namaDusun = EJAAN[title(dusun)] ?? title(dusun);
  return {
    jenis: "rt",
    nama: `RT ${rt} ${title(gubuk).replace(/\bGb\b/, "Gubuk").replace("Lk.", "Lekong").replace("Gubuk Gubuk", "Gubuk")}`,
    dusun: namaDusun,
  };
}

const round = (g) => turf.truncate(g, { precision: 6, coordinates: 2 });
// Buffer ~1 m keluar lalu ke dalam menutup celah sempit antar-SLS.
function gabung(features, properties) {
  const grown = features.map((f) => turf.buffer(f, 3, { units: "meters" }));
  const merged = grown.length > 1 ? turf.union(turf.featureCollection(grown)) : grown[0];
  const shrunk = turf.buffer(merged, -3, { units: "meters" });
  const hasil = turf.simplify(turf.feature(shrunk.geometry, properties), { tolerance: 0.00001, highQuality: true });
  // Buang serpihan dan lubang < 500 m² sisa penggabungan.
  const luas = (ring) => turf.area(turf.polygon([ring]));
  const g = hasil.geometry;
  const bagian = (g.type === "Polygon" ? [g.coordinates] : g.coordinates)
    .filter((rings) => luas(rings[0]) >= 500)
    .map((rings) => rings.filter((ring, i) => i === 0 || luas(ring) >= 500))
    .sort((a, b) => luas(b[0]) - luas(a[0]));
  hasil.geometry = bagian.length === 1
    ? { type: "Polygon", coordinates: bagian[0] }
    : { type: "MultiPolygon", coordinates: bagian };
  return round(hasil);
}

// Titik label: dijamin di dalam bagian poligon terbesar.
function titik(f) {
  const g = f.geometry;
  const polys = g.type === "Polygon" ? [g.coordinates] : g.coordinates;
  const utama = polys.map((c) => turf.polygon(c)).sort((a, b) => turf.area(b) - turf.area(a))[0];
  const pusat = turf.centerOfMass(utama);
  return (turf.booleanPointInPolygon(pusat, utama) ? pusat : turf.pointOnFeature(utama))
    .geometry.coordinates.map((n) => Math.round(n * 1e6) / 1e6);
}

const sls = source.features.map((f) => {
  const p = parse(f.properties.name);
  return round(turf.feature(f.geometry, {
    kode: f.properties.code,
    ...p,
    luasHa: Math.round(turf.area(f) / 100) / 100,
    titik: titik(f),
  }));
}).sort((a, b) => a.properties.kode.localeCompare(b.properties.kode));

const dusunNames = [...new Set(sls.map((f) => f.properties.dusun).filter(Boolean))].sort((a, b) => a.localeCompare(b, "id"));
const jadi = [];
const dusun = dusunNames.map((nama) => {
  const anggota = sls.filter((f) => f.properties.dusun === nama);
  let g = gabung(anggota, { nama });
  // Penyederhanaan garis per dusun membuat tepi tetangga sedikit bertindih: potong yang sudah terambil.
  if (jadi.length) g = round(turf.difference(turf.featureCollection([g, ...jadi])));
  jadi.push(g);
  g.properties = {
    nama,
    jumlahRt: anggota.length,
    luasHa: Math.round(turf.area(g) / 100) / 100,
    status: "terverifikasi",
    sumberNama: "BPS Wilkerstat 2025 (gabungan SLS)",
    titik: titik(g),
  };
  return g;
});
const desa = gabung(sls, { nama: "Montong Betok", kode: "ID5203031003" });

assert.equal(sls.length, 37);
assert.equal(sls.filter((f) => f.properties.jenis === "rt").length, 35);
for (const [name, data] of [["sls", turf.featureCollection(sls)], ["dusun", turf.featureCollection(dusun)], ["desa", turf.featureCollection([desa])]]) {
  writeFileSync(new URL(`${name}.json`, dir), JSON.stringify(data) + "\n");
}
for (const f of [...dusun, desa]) {
  const g = f.geometry;
  console.log(f.properties.nama, g.type, g.type === "MultiPolygon" ? g.coordinates.map((p) => Math.round(turf.area(turf.polygon(p)))) : g.coordinates.length, f.properties.jumlahRt ?? "");
}
