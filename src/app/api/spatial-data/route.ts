import { getAuthServer } from "@/lib/auth/server";
import { isAdminUser } from "@/lib/auth/approval";
import {
  DEFAULT_SPATIAL_DATA,
  isSpatialData,
  normalizeSpatialData,
  untukDisimpan,
  type BoundaryCollection,
  type SpatialData,
  type StoredSpatialData,
} from "@/lib/facilities";
import { getDatabasePool } from "@/lib/db";
import { isBatasResmi } from "@/lib/sinkron";

type SpatialDataRow = {
  data: unknown;
  updated_by: string | null;
};

type ValidatedSpatialDataRow = {
  data: SpatialData;
  updated_by: string | null;
};

function databaseError(error: unknown, fallback: string): string {
  return error instanceof Error && error.message === "DATABASE_URL belum diatur."
    ? error.message
    : fallback;
}

async function denganBatasResmi(value: StoredSpatialData): Promise<SpatialData> {
  const { rows } = await getDatabasePool().query<{ tingkat: string; feature: unknown }>(
    `SELECT tingkat, jsonb_build_object('type', 'Feature', 'properties', properties, 'geometry', geometry) AS feature
     FROM sig_wilayah
     WHERE tingkat IN ('dusun', 'sls')
     ORDER BY kode`,
  );
  const ambil = (tingkat: string) =>
    rows.filter((row) => row.tingkat === tingkat).map((row) => row.feature);
  const sls = ambil("sls");
  return normalizeSpatialData({
    ...value,
    boundaries: {
      type: "FeatureCollection",
      features: [
        ...(ambil("dusun") as BoundaryCollection["features"]),
        ...value.boundaries.features.filter((feature) => !isBatasResmi(feature)),
      ],
    },
    sls: sls.length > 0
      ? { type: "FeatureCollection", features: sls as SpatialData["sls"]["features"] }
      : undefined,
  });
}

async function ensureSpatialData(): Promise<ValidatedSpatialDataRow> {
  const pool = getDatabasePool();
  await pool.query(
    `INSERT INTO sig_spatial_data (singleton, data)
     VALUES (true, $1::jsonb)
     ON CONFLICT (singleton) DO NOTHING`,
    [JSON.stringify(untukDisimpan(DEFAULT_SPATIAL_DATA))],
  );

  const result = await pool.query<SpatialDataRow>(
    `SELECT data, updated_by
     FROM sig_spatial_data
     WHERE singleton = true`,
  );
  const row = result.rows[0];
  const data = row?.data;
  if (!row || !isSpatialData(data)) {
    throw new Error("Data spasial di database tidak valid.");
  }

  return {
    data: await denganBatasResmi(data),
    updated_by: row.updated_by,
  };
}

export async function GET() {
  try {
    const row = await ensureSpatialData();
    return Response.json(
      {
        data: row.data,
        canImportLocalData: row.updated_by === null,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("Gagal memuat data spasial dari database.", error);
    return Response.json(
      {
        error: databaseError(
          error,
          "Data SIG belum dapat dimuat dari database.",
        ),
      },
      { status: 500, headers: { "Cache-Control": "no-store" } },
    );
  }
}

export async function PUT(request: Request) {
  try {
    const { data: session, error: sessionError } = await getAuthServer().getSession();
    if (sessionError) {
      console.error("Gagal memeriksa sesi admin untuk data spasial.", sessionError);
      return Response.json(
        { error: "Sesi login tidak dapat diverifikasi." },
        { status: 500 },
      );
    }
    if (!session?.user) {
      return Response.json({ error: "Silakan login untuk mengubah data." }, { status: 401 });
    }
    if (!(await isAdminUser(session.user))) {
      return Response.json(
        { error: "Akun ini belum diberi izin administrator." },
        { status: 403 },
      );
    }

    let payload: unknown;
    try {
      payload = await request.json();
    } catch {
      return Response.json({ error: "Isi permintaan bukan JSON yang valid." }, { status: 400 });
    }
    if (!isSpatialData(payload)) {
      return Response.json({ error: "Bentuk data spasial tidak valid." }, { status: 400 });
    }

    const spatialData = untukDisimpan(await denganBatasResmi(payload));
    await ensureSpatialData();
    const result = await getDatabasePool().query<{ data: unknown }>(
      `UPDATE sig_spatial_data
       SET data = $1::jsonb, updated_by = $2, updated_at = now()
       WHERE singleton = true
       RETURNING data`,
      [JSON.stringify(spatialData), session.user.email],
    );
    const savedData = result.rows[0]?.data;
    if (!isSpatialData(savedData)) {
      throw new Error("Database tidak mengembalikan data spasial yang valid.");
    }

    return Response.json(
      { data: await denganBatasResmi(savedData) },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("Gagal menyimpan data spasial ke database.", error);
    return Response.json(
      {
        error: databaseError(
          error,
          "Data spasial gagal disimpan ke database.",
        ),
      },
      { status: 500 },
    );
  }
}
