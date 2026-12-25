// Jalankan: node scripts/check-sinkron.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as turf from "@turf/turf";
import { diDalam, sinkronkan } from "../src/lib/sinkron.ts";

const read = (p) => JSON.parse(readFileSync(new URL(`../src/data/${p}`, import.meta.url), "utf8"));
const resmi = read("wilayah/dusun.json");
const sls = read("wilayah/sls.json");
const fasilitas = read("mock/fasilitas.json");
const koleksi = (features) => ({ type: "FeatureCollection", features });

const gambarAdmin = (nama) => ({
  type: "Feature",
  properties: { nama, status: "perkiraan" },
  geometry: { type: "Polygon", coordinates: [[[116.3, -8.5], [116.31, -8.501], [116.305, -8.51], [116.3, -8.5]]] },
});

const hasil = sinkronkan(fasilitas, koleksi([gambarAdmin("Gading"), gambarAdmin("Blok Baru")]), resmi);
const nama = hasil.boundaries.features.map((f) => f.properties.nama);
assert.equal(nama.length, resmi.features.length + 1, "perkiraan dusun resmi dibuang, wilayah admin tetap");
assert(nama.includes("Blok Baru"));

// Batas resmi dari database didahulukan daripada cadangan di kode.
const dariDb = koleksi([{ ...gambarAdmin("Uji"), properties: { nama: "Uji", sumberNama: "BPS uji" } }]);
assert.deepEqual(sinkronkan(fasilitas, dariDb, resmi).boundaries.features.map((f) => f.properties.nama), ["Uji"]);

// Idempoten: menyimpan lalu memuat ulang tidak menggandakan apa pun.
assert.deepEqual(sinkronkan(hasil.facilities, hasil.boundaries, resmi), hasil);

// Lokasi mengalahkan isian dusun yang salah; di luar semua dusun, isian yang dikenal dipakai.
const titik = (coordinates, dusun) => koleksi([{ type: "Feature", properties: { dusun }, geometry: { type: "Point", coordinates } }]);
const dusunDari = (f) => sinkronkan(f, resmi, resmi).facilities.features[0].properties.dusun;
const gading = resmi.features.find((f) => f.properties.nama === "Gading");
assert.equal(dusunDari(titik(gading.properties.titik, "Mujur")), "Gading");
assert.equal(dusunDari(titik([0, 0], "Mujur")), "Mujur");
assert.equal(dusunDari(titik([0, 0], "Entah")), "Belum diverifikasi");

for (const f of sls.features) assert(diDalam(f.properties.titik, f.geometry), `titik label ${f.properties.nama}`);

for (const { features } of [resmi, sls]) {
  features.forEach((a, i) => features.slice(i + 1).forEach((b) => {
    const irisan = turf.intersect(koleksi([a, b]));
    const luas = irisan ? turf.area(irisan) : 0;
    assert(luas < 20, `${a.properties.nama} tumpang tindih ${b.properties.nama}: ${luas} m2`);
  }));
}
console.log("OK");
