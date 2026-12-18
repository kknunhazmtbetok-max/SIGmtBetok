"use client";

import { useEffect, useRef } from "react";
import "maplibre-gl/dist/maplibre-gl.css";
import { setWorkerUrl } from "maplibre-gl";
import Map, { Marker, Source, Layer, NavigationControl } from "react-map-gl/maplibre";
import type { MapLayerMouseEvent, MapRef } from "react-map-gl/maplibre";
import type { StyleSpecification } from "maplibre-gl";
import type { BoundaryCollection, FacilityCollection } from "@/lib/facilities";
import type { Fasilitas } from "@/lib/types";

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
  onSelect: (f: Fasilitas | null) => void;
  selectedId: number | null;
  focusFacilityId: number | null;
  activeCategory: string | null;
  activeDusun: string | null;
  showBoundaries: boolean;
  showFacilities: boolean;
};

export default function MapView({
  facilityData,
  boundaryData,
  onSelect,
  selectedId,
  focusFacilityId,
  activeCategory,
  activeDusun,
  showBoundaries,
  showFacilities,
}: Props) {
  const mapRef = useRef<MapRef>(null);
  const boundaryLabels = boundaryData.features.map((feature) => {
    const ring = feature.geometry.coordinates[0];
    const vertices = ring.length > 1 ? ring.slice(0, -1) : ring;
    const center = vertices.reduce(
      (result, coordinate) => ({
        longitude: result.longitude + coordinate[0] / vertices.length,
        latitude: result.latitude + coordinate[1] / vertices.length,
      }),
      { longitude: 0, latitude: 0 },
    );
    const count = facilityData.features.filter(
      (item) => item.properties.dusun === feature.properties.nama,
    ).length;
    return { name: feature.properties.nama, count, ...center };
  });

  useEffect(() => {
    if (focusFacilityId === null) return;

    const feature = facilityData.features.find(
      (item) => item.properties.id === focusFacilityId,
    );
    if (!feature) return;

    const [longitude, latitude] = feature.geometry.coordinates;
    mapRef.current?.flyTo({
      center: [longitude, latitude],
      zoom: 16,
      duration: 900,
    });
  }, [facilityData, focusFacilityId]);

  function handleClick(e: MapLayerMouseEvent) {
    const feature = e.features?.[0];
    onSelect(feature ? (feature.properties as Fasilitas) : null);
  }

  return (
    <Map
      ref={mapRef}
      initialViewState={{ longitude: 116.4005, latitude: -8.6016, zoom: 14 }}
      mapStyle={OSM_STYLE}
      style={{ width: "100%", height: "100%" }}
      interactiveLayerIds={showFacilities ? ["fasilitas-titik"] : []}
      onClick={handleClick}
    >
      <NavigationControl position="bottom-right" />

      <Source id="batas" type="geojson" data={boundaryData as GeoJSON.FeatureCollection}>
        <Layer
          id="batas-fill"
          type="fill"
          layout={{ visibility: showBoundaries ? "visible" : "none" }}
          paint={{ "fill-color": "#10b981", "fill-opacity": 0.12 }}
        />
        <Layer
          id="batas-garis"
          type="line"
          layout={{ visibility: showBoundaries ? "visible" : "none" }}
          paint={{ "line-color": "#047857", "line-width": 2 }}
        />
        {activeDusun && (
          <Layer
            id="batas-dusun-aktif"
            type="fill"
            filter={["==", ["get", "nama"], activeDusun]}
            layout={{ visibility: showBoundaries ? "visible" : "none" }}
            paint={{ "fill-color": "#f59e0b", "fill-opacity": 0.28 }}
          />
        )}
      </Source>

      <Source id="fasilitas" type="geojson" data={facilityData as GeoJSON.FeatureCollection}>
        <Layer
          id="fasilitas-titik"
          type="circle"
          filter={
            activeCategory && activeDusun
              ? [
                  "all",
                  ["==", ["get", "kategori"], activeCategory],
                  ["==", ["get", "dusun"], activeDusun],
                ]
              : activeCategory
                ? ["==", ["get", "kategori"], activeCategory]
                : activeDusun
                  ? ["==", ["get", "dusun"], activeDusun]
                  : ["all"]
          }
          paint={{
            "circle-radius": [
              "case",
              ["==", ["get", "id"], selectedId],
              11,
              8,
            ],
            "circle-color": [
              "case",
              ["==", ["get", "id"], selectedId],
              "#047857",
              "#e11d48",
            ],
            "circle-stroke-width": 2.5,
            "circle-stroke-color": "#ffffff",
          }}
          layout={{ visibility: showFacilities ? "visible" : "none" }}
        />
      </Source>

      {showBoundaries && boundaryLabels.map((label) => (
        <Marker
          key={label.name}
          longitude={label.longitude}
          latitude={label.latitude}
          anchor="center"
        >
          <span className={`pointer-events-none flex items-center gap-1 whitespace-nowrap rounded-lg border px-2 py-1 text-[10px] font-bold uppercase tracking-wide shadow-sm backdrop-blur ${
            activeDusun === label.name
              ? "border-amber-600/30 bg-amber-400 text-slate-950"
              : "border-emerald-900/10 bg-white/90 text-emerald-950"
          }`}>
            <span>{label.name}</span>
            {label.count > 0 && (
              <span className="flex size-5 items-center justify-center rounded-full bg-slate-900 text-[9px] text-white">
                {label.count}
              </span>
            )}
          </span>
        </Marker>
      ))}
    </Map>
  );
}