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
    return { name: feature.properties.nama, ...center };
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
      </Source>

      <Source id="fasilitas" type="geojson" data={facilityData as GeoJSON.FeatureCollection}>
        <Layer
          id="fasilitas-titik"
          type="circle"
          filter={
            activeCategory
              ? ["==", ["get", "kategori"], activeCategory]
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
          <span className="pointer-events-none whitespace-nowrap rounded-lg border border-emerald-900/10 bg-white/85 px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-emerald-950 shadow-sm backdrop-blur">
            {label.name}
          </span>
        </Marker>
      ))}
    </Map>
  );
}