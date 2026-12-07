"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import { setWorkerUrl } from "maplibre-gl";
import type { StyleSpecification } from "maplibre-gl";
import Map, { Layer, Marker, NavigationControl, Source } from "react-map-gl/maplibre";
import type { MarkerDragEvent, MapLayerMouseEvent } from "react-map-gl/maplibre";
import type { BoundaryCollection } from "@/lib/facilities";

setWorkerUrl("/maplibre-gl-worker.mjs");

const OSM_STYLE: StyleSpecification = {
  version: 8,
  sources: {
    osm: {
      type: "raster",
      tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
      tileSize: 256,
      attribution: "© OpenStreetMap contributors",
    },
  },
  layers: [{ id: "osm", type: "raster", source: "osm" }],
};

type Props = {
  boundaries: BoundaryCollection;
  boundaryIndex: number;
  outerRing: GeoJSON.Position[];
  onChange: (outerRing: GeoJSON.Position[]) => void;
  mode?: "edit" | "create";
};

function closeRing(vertices: GeoJSON.Position[]): GeoJSON.Position[] {
  return [...vertices, vertices[0]];
}

function segmentDistanceSquared(
  point: [number, number],
  start: GeoJSON.Position,
  end: GeoJSON.Position,
): number {
  const longitudeScale = Math.cos((point[1] * Math.PI) / 180);
  const px = point[0] * longitudeScale;
  const py = point[1];
  const sx = start[0] * longitudeScale;
  const sy = start[1];
  const ex = end[0] * longitudeScale;
  const ey = end[1];
  const dx = ex - sx;
  const dy = ey - sy;
  const lengthSquared = dx * dx + dy * dy;
  const projection =
    lengthSquared === 0
      ? 0
      : Math.max(0, Math.min(1, ((px - sx) * dx + (py - sy) * dy) / lengthSquared));
  const nearestX = sx + projection * dx;
  const nearestY = sy + projection * dy;
  return (px - nearestX) ** 2 + (py - nearestY) ** 2;
}

export default function BoundaryPicker({
  boundaries,
  boundaryIndex,
  outerRing,
  onChange,
  mode = "edit",
}: Props) {
  const selectedBoundary = boundaries.features[boundaryIndex];
  const vertices = mode === "create" ? outerRing : outerRing.slice(0, -1);
  const center = vertices.length > 0 ? vertices.reduce(
    (result, coordinate) => ({
      longitude: result.longitude + coordinate[0] / vertices.length,
      latitude: result.latitude + coordinate[1] / vertices.length,
    }),
    { longitude: 0, latitude: 0 },
  ) : { longitude: 116.4005, latitude: -8.6016 };
  const otherBoundaries: BoundaryCollection = {
    ...boundaries,
    features:
      mode === "create"
        ? boundaries.features
        : boundaries.features.filter((_, index) => index !== boundaryIndex),
  };
  const selectedData: BoundaryCollection = {
    type: "FeatureCollection",
    features: selectedBoundary
      ? [
          {
            ...selectedBoundary,
            geometry: {
              ...selectedBoundary.geometry,
              coordinates: [
                outerRing,
                ...selectedBoundary.geometry.coordinates.slice(1),
              ],
            },
          },
        ]
      : mode === "create" && vertices.length >= 3
        ? [
            {
              type: "Feature",
              properties: { nama: "Dusun baru", status: "perkiraan" },
              geometry: { type: "Polygon", coordinates: [[...vertices, vertices[0]]] },
            },
          ]
        : [],
  };

  function moveVertex(index: number, event: MarkerDragEvent) {
    const updatedVertices = vertices.map(
      (coordinate) => [coordinate[0], coordinate[1]] as GeoJSON.Position,
    );
    updatedVertices[index] = [event.lngLat.lng, event.lngLat.lat];
    onChange(mode === "create" ? updatedVertices : closeRing(updatedVertices));
  }

  function removeVertex(index: number) {
    if (vertices.length <= 3) return;
    const updatedVertices = vertices.filter((_, vertexIndex) => vertexIndex !== index);
    onChange(mode === "create" ? updatedVertices : closeRing(updatedVertices));
  }

  function addVertex(event: MapLayerMouseEvent) {
    const point: [number, number] = [event.lngLat.lng, event.lngLat.lat];
    if (mode === "create") {
      onChange([...vertices, point]);
      return;
    }

    let closestSegment = 0;
    let closestDistance = Number.POSITIVE_INFINITY;

    vertices.forEach((start, index) => {
      const end = vertices[(index + 1) % vertices.length];
      const distance = segmentDistanceSquared(point, start, end);
      if (distance < closestDistance) {
        closestDistance = distance;
        closestSegment = index;
      }
    });

    const updatedVertices = [...vertices];
    updatedVertices.splice(closestSegment + 1, 0, point);
    onChange(closeRing(updatedVertices));
  }

  return (
    <div className="space-y-3">
      <div className="relative h-64 overflow-hidden rounded-xl border border-slate-200 sm:h-72">
        <Map
          initialViewState={{
            ...center,
            zoom: mode === "create" && vertices.length === 0 ? 14 : 15,
          }}
          mapStyle={OSM_STYLE}
          style={{ width: "100%", height: "100%" }}
          onClick={addVertex}
        >
          <NavigationControl position="bottom-right" />
          <Source
            id="other-boundaries"
            type="geojson"
            data={otherBoundaries as GeoJSON.FeatureCollection}
          >
            <Layer
              id="other-boundaries-fill"
              type="fill"
              paint={{ "fill-color": "#10b981", "fill-opacity": 0.08 }}
            />
            <Layer
              id="other-boundaries-line"
              type="line"
              paint={{ "line-color": "#64748b", "line-width": 1.5 }}
            />
          </Source>
          <Source
            id="selected-boundary"
            type="geojson"
            data={selectedData as GeoJSON.FeatureCollection}
          >
            <Layer
              id="selected-boundary-fill"
              type="fill"
              paint={{ "fill-color": "#10b981", "fill-opacity": 0.2 }}
            />
            <Layer
              id="selected-boundary-line"
              type="line"
              paint={{ "line-color": "#047857", "line-width": 3 }}
            />
          </Source>
          {vertices.map((coordinate, index) => (
            <Marker
              key={`${index}-${coordinate[0]}-${coordinate[1]}`}
              longitude={coordinate[0]}
              latitude={coordinate[1]}
              draggable
              onDragEnd={(event) => moveVertex(index, event)}
            >
              <span
                role="img"
                aria-label={`Titik batas ${index + 1}, geser untuk mengubah`}
                className="block size-4 rounded-full border-[3px] border-white bg-emerald-700 shadow-md"
              />
            </Marker>
          ))}
        </Map>
        <div className="pointer-events-none absolute left-3 top-3 rounded-lg bg-white/95 px-3 py-2 text-xs font-medium text-slate-700 shadow backdrop-blur">
          {mode === "create"
            ? "Klik peta berurutan untuk menggambar · geser titik untuk menyesuaikan"
            : "Geser titik untuk mengubah · klik peta untuk menambah titik"}
        </div>
      </div>

      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-medium text-slate-500">
          {vertices.length} titik batas{mode === "create" ? " · minimal 3" : ""}
        </p>
        <p className="text-xs text-slate-400">
          {mode === "create"
            ? "Batas ini tetap perlu diverifikasi sebelum digunakan resmi."
            : "Hapus titik yang tidak diperlukan dari daftar."}
        </p>
      </div>
      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {vertices.map((coordinate, index) => (
          <li
            key={`coordinate-${index}`}
            className="flex min-w-0 items-center justify-between gap-2 rounded-lg border border-slate-200 px-2.5 py-2"
          >
            <span className="min-w-0">
              <span className="block text-[10px] font-semibold uppercase text-slate-400">
                Titik {index + 1}
              </span>
              <span className="mt-0.5 block truncate font-mono text-[10px] text-slate-600">
                {coordinate[0].toFixed(5)}, {coordinate[1].toFixed(5)}
              </span>
            </span>
            <button
              type="button"
              disabled={vertices.length <= 3}
              onClick={() => removeVertex(index)}
              aria-label={`Hapus titik batas ${index + 1}`}
              className="shrink-0 rounded-md p-1 text-slate-400 transition hover:bg-rose-50 hover:text-rose-700 disabled:cursor-not-allowed disabled:opacity-30"
            >
              <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="size-4">
                <path d="M4 6h12m-10 0 .7 10h6.6L14 6M8 6V4h4v2m-3 3v4m2-4v4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
