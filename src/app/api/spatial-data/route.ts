import { getSession } from "@/lib/auth/server";
import { isAdminUser } from "@/lib/auth/approval";
import {
  isSpatialData,
  normalizeSpatialData,
  untukDisimpan,
  type BoundaryCollection,
  type SpatialData,
  type StoredSpatialData,
} from "@/lib/facilities";
import { bacaDb, tulisDb } from "@/lib/db";
import { isBatasResmi } from "@/lib/sinkron";

type SpatialDataRow = {
  data: string;
  updated_by: string | null;
};

type ValidatedSpatialDataRow = {
  data: SpatialData;
  updated_by: string | null;
};

function databaseError(error: unknown, fallback: string): string {
  return error instanceof Error && error.message.startsWith("DATABASE_URL ")
    ? error.message
    : fallback;
}

async function denganBatasResmi(value: StoredSpatialData): Promise<SpatialData> {
  const rows = await bacaDb<{ tingkat: string; properties: string; geometry: string }>(
    `SELECT tingkat, properties, geometry
     FROM sig_wilayah
     WHERE tingkat IN ('dusun', 'sls')
     ORDER BY kode`,
  );
  const ambil = (tingkat: string) =>
    rows.filter((row) => row.tingkat === tingkat).map((row): unknown => ({
      type: "Feature",
      properties: JSON.parse(row.properties),
      geometry: JSON.parse(row.geometry),
    }));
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

async function loadSpatialData(): Promise<ValidatedSpatialDataRow> {
  const [row] = await bacaDb<SpatialDataRow>(
    "SELECT data, updated_by FROM sig_spatial_data WHERE singleton = 1",
  );
  const data: unknown = row && JSON.parse(row.data);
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
    const row = await loadSpatialData();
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
    const session = await getSession();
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
    await tulisDb(
      `UPDATE sig_spatial_data
       SET data = ?, updated_by = ?, updated_at = UTC_TIMESTAMP()
       WHERE singleton = 1`,
      [JSON.stringify(spatialData), session.user.email],
    );

    return Response.json(
      { data: (await loadSpatialData()).data },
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
