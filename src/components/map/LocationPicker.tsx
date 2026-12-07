"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import { setWorkerUrl } from "maplibre-gl";
import type { StyleSpecification } from "maplibre-gl";
import Map, { Layer, Marker, NavigationControl, Source } from "react-map-gl/maplibre";
import type { MarkerDragEvent } from "react-map-gl/maplibre";
import type { BoundaryCollection, FacilityCollection } from "@/lib/facilities";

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
  facilityData: FacilityCollection;
  boundaryData: BoundaryCollection;
  coordinates: [number, number];
  onCoordinatesChange: (coordinates: [number, number]) => void;
};

export default function LocationPicker({
  facilityData,
  boundaryData,
  coordinates,
  onCoordinatesChange,
}: Props) {
  function handleMarkerDrag(event: MarkerDragEvent) {
    onCoordinatesChange([event.lngLat.lng, event.lngLat.lat]);
  }

  return (
    <div className="relative h-64 overflow-hidden rounded-xl border border-slate-200 sm:h-72">
      <Map
        initialViewState={{
          longitude: coordinates[0],
          latitude: coordinates[1],
          zoom: 15,
        }}
        mapStyle={OSM_STYLE}
        style={{ width: "100%", height: "100%" }}
        onClick={(event) =>
          onCoordinatesChange([event.lngLat.lng, event.lngLat.lat])
        }
      >
        <NavigationControl position="bottom-right" />
        <Source
          id="picker-boundaries"
          type="geojson"
          data={boundaryData as GeoJSON.FeatureCollection}
        >
          <Layer
            id="picker-boundaries-fill"
            type="fill"
            paint={{ "fill-color": "#10b981", "fill-opacity": 0.1 }}
          />
          <Layer
            id="picker-boundaries-line"
            type="line"
            paint={{ "line-color": "#047857", "line-width": 2 }}
          />
        </Source>
        <Source
          id="picker-facilities"
          type="geojson"
          data={facilityData as GeoJSON.FeatureCollection}
        >
          <Layer
            id="picker-facility-points"
            type="circle"
            paint={{
              "circle-radius": 5,
              "circle-color": "#64748b",
              "circle-stroke-width": 1.5,
              "circle-stroke-color": "#ffffff",
            }}
          />
        </Source>
        <Marker
          longitude={coordinates[0]}
          latitude={coordinates[1]}
          anchor="bottom"
          draggable
          onDragEnd={handleMarkerDrag}
        >
          <div
            role="img"
            aria-label="Lokasi fasilitas yang sedang diedit"
            className="flex size-8 items-center justify-center rounded-full border-[3px] border-white bg-emerald-700 text-white shadow-lg"
          >
            <span className="size-2 rounded-full bg-white" />
          </div>
        </Marker>
      </Map>
      <div className="pointer-events-none absolute left-3 top-3 rounded-lg bg-white/95 px-3 py-2 text-xs font-medium text-slate-700 shadow backdrop-blur">
        Klik peta atau geser penanda untuk mengatur lokasi
      </div>
    </div>
  );
}
