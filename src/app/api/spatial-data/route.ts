import { getAuthServer } from "@/lib/auth/server";
import { isAdminEmail } from "@/lib/auth/admin";
import {
  DEFAULT_SPATIAL_DATA,
  isSpatialData,
  normalizeSpatialData,
} from "@/lib/facilities";
import { getDatabasePool } from "@/lib/db";

type SpatialDataRow = {
  data: unknown;
  updated_by: string | null;
};

type ValidatedSpatialDataRow = {
  data: ReturnType<typeof normalizeSpatialData>;
  updated_by: string | null;
};

function databaseError(error: unknown, fallback: string): string {
  return error instanceof Error && error.message === "DATABASE_URL belum diatur."
    ? error.message
    : fallback;
}

async function ensureSpatialData(): Promise<ValidatedSpatialDataRow> {
  const pool = getDatabasePool();
  await pool.query(
    `INSERT INTO sig_spatial_data (singleton, data)
     VALUES (true, $1::jsonb)
     ON CONFLICT (singleton) DO NOTHING`,
    [JSON.stringify(DEFAULT_SPATIAL_DATA)],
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
    data: normalizeSpatialData(data),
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
    if (!isAdminEmail(session.user.email, session.user.emailVerified)) {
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

    const spatialData = normalizeSpatialData(payload);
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
      { data: normalizeSpatialData(savedData) },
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
