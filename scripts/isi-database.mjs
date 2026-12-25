// Isi tabel sig_wilayah dari data BPS dan buang batas perkiraan lama. Aman dijalankan ulang.
// Jalankan: node --env-file=.env scripts/isi-database.mjs
import { readFileSync } from "node:fs";
import pg from "pg";
import { sinkronkan } from "../src/lib/sinkron.ts";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const [desa, dusun, sls] = ["desa", "dusun", "sls"].map((n) => JSON.parse(read(`src/data/wilayah/${n}.json`)));
const kodeDesa = desa.features[0].properties.kode;
const kodeDusun = (nama) => `${kodeDesa}-${nama.toLowerCase().replaceAll(" ", "-")}`;

const baris = [
  ...desa.features.map((f) => [kodeDesa, "desa", null, f]),
  ...dusun.features.map((f) => [kodeDusun(f.properties.nama), "dusun", kodeDesa, f]),
  ...sls.features.map((f) => [f.properties.kode, "sls", f.properties.dusun ? kodeDusun(f.properties.dusun) : kodeDesa, f]),
];

const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
await client.connect();
try {
  await client.query("BEGIN");
  await client.query(read("db/migrations/003_create_wilayah.sql"));
  await client.query("DELETE FROM sig_wilayah");
  for (const [kode, tingkat, induk, f] of baris) {
    await client.query(
      "INSERT INTO sig_wilayah (kode, tingkat, induk, nama, properties, geometry) VALUES ($1, $2, $3, $4, $5, $6)",
      [kode, tingkat, induk, f.properties.nama, JSON.stringify(f.properties), JSON.stringify(f.geometry)],
    );
  }

  const { rows } = await client.query("SELECT data FROM sig_spatial_data WHERE singleton FOR UPDATE");
  if (rows[0]) {
    const { data } = rows[0];
    const resmi = new Set(["Otak Desa", ...dusun.features.map((f) => f.properties.nama)]);
    const tambahan = data.boundaries.features.filter((f) => !resmi.has(f.properties.nama));
    const boundaries = { type: "FeatureCollection", features: tambahan };
    // Dusun lama diabaikan: dihitung ulang dari lokasi titik.
    const tanpaDusun = {
      ...data.facilities,
      features: data.facilities.features.map((f) => ({ ...f, properties: { ...f.properties, dusun: "" } })),
    };
    const { facilities } = sinkronkan(tanpaDusun, boundaries, dusun);
    await client.query("UPDATE sig_spatial_data SET data = $1, updated_at = now() WHERE singleton", [
      JSON.stringify({ ...data, boundaries, facilities }),
    ]);
    facilities.features.forEach((f, i) =>
      console.log(`${f.properties.nama}: ${data.facilities.features[i].properties.dusun} -> ${f.properties.dusun}`));
  }
  await client.query("COMMIT");
  console.log((await client.query("SELECT tingkat, count(*)::int FROM sig_wilayah GROUP BY 1 ORDER BY 1")).rows);
} catch (error) {
  await client.query("ROLLBACK");
  throw error;
} finally {
  await client.end();
}
