import "server-only";

import mysql, { type Pool, type ResultSetHeader, type RowDataPacket } from "mysql2/promise";
import { DEFAULT_SPATIAL_DATA, untukDisimpan } from "@/lib/facilities";
import { DESA, DUSUN_RESMI, SLS } from "@/lib/wilayah";

type Nilai = string | number | null;

// JSON disimpan sebagai LONGTEXT karena MariaDB dan MySQL mengembalikan tipe JSON secara berbeda.
const SKEMA = [
  `CREATE TABLE IF NOT EXISTS sig_wilayah (
    kode VARCHAR(64) PRIMARY KEY,
    tingkat ENUM('desa', 'dusun', 'sls') NOT NULL,
    induk VARCHAR(64) NULL,
    nama VARCHAR(191) NOT NULL,
    properties LONGTEXT NOT NULL,
    geometry LONGTEXT NOT NULL,
    FOREIGN KEY (induk) REFERENCES sig_wilayah (kode)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
  `CREATE TABLE IF NOT EXISTS sig_spatial_data (
    singleton TINYINT PRIMARY KEY DEFAULT 1,
    data LONGTEXT NOT NULL,
    updated_at DATETIME NOT NULL,
    updated_by VARCHAR(320) NULL
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
  `CREATE TABLE IF NOT EXISTS sig_user_approvals (
    user_id VARCHAR(191) PRIMARY KEY,
    email VARCHAR(320) NOT NULL,
    name VARCHAR(255) NOT NULL DEFAULT '',
    status ENUM('pending', 'approved', 'rejected') NOT NULL DEFAULT 'pending',
    created_at DATETIME NOT NULL,
    reviewed_at DATETIME NULL,
    reviewed_by_email VARCHAR(320) NULL
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
];

function barisWilayah(): Nilai[][] {
  const kodeDesa = String(DESA.features[0].properties?.kode);
  const kodeDusun = (nama: string) => `${kodeDesa}-${nama.toLowerCase().replaceAll(" ", "-")}`;
  const isi = (feature: GeoJSON.Feature) => [
    JSON.stringify(feature.properties),
    JSON.stringify(feature.geometry),
  ];
  return [
    [kodeDesa, "desa", null, "Montong Betok", ...isi(DESA.features[0])],
    ...DUSUN_RESMI.features.map((f) => [
      kodeDusun(f.properties.nama), "dusun", kodeDesa, f.properties.nama, ...isi(f),
    ]),
    ...SLS.features.map((f) => [
      f.properties.kode, "sls", f.properties.dusun ? kodeDusun(f.properties.dusun) : kodeDesa, f.properties.nama, ...isi(f),
    ]),
  ];
}

// Tabel dan data awal dibuat saat database masih kosong; data yang sudah ada tidak disentuh.
async function siapkan(pool: Pool): Promise<Pool> {
  for (const sql of SKEMA) await pool.query(sql);
  const [[{ jumlah }]] = await pool.query<RowDataPacket[]>("SELECT COUNT(*) AS jumlah FROM sig_wilayah");
  if (jumlah === 0) {
    await pool.query(
      "INSERT IGNORE INTO sig_wilayah (kode, tingkat, induk, nama, properties, geometry) VALUES ?",
      [barisWilayah()],
    );
  }
  await pool.execute(
    "INSERT IGNORE INTO sig_spatial_data (singleton, data, updated_at) VALUES (1, ?, UTC_TIMESTAMP())",
    [JSON.stringify(untukDisimpan(DEFAULT_SPATIAL_DATA))],
  );
  return pool;
}

let siap: Promise<Pool> | undefined;

export async function getPool(): Promise<Pool> {
  const uri = process.env.DATABASE_URL;
  if (!uri) throw new Error("DATABASE_URL belum diatur.");
  if (!uri.startsWith("mysql://")) throw new Error("DATABASE_URL harus berupa alamat mysql://.");
  // Izin database Hostinger berlaku untuk IPv4, sedangkan localhost bisa menjadi ::1.
  const uriIpv4 = uri.replace("@localhost", "@127.0.0.1");
  siap ??= siapkan(mysql.createPool({ uri: uriIpv4, connectionLimit: 5 })).catch((error) => {
    siap = undefined; // Coba lagi pada permintaan berikutnya.
    throw error;
  });
  return siap;
}

export async function bacaDb<T>(sql: string, nilai: Nilai[] = []): Promise<T[]> {
  const [rows] = await (await getPool()).execute<RowDataPacket[]>(sql, nilai);
  return rows as T[];
}

/** Mengembalikan jumlah baris yang cocok. */
export async function tulisDb(sql: string, nilai: Nilai[]): Promise<number> {
  const [hasil] = await (await getPool()).execute<ResultSetHeader>(sql, nilai);
  return hasil.affectedRows;
}
