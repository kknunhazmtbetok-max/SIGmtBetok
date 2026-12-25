"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import "maplibre-gl/dist/maplibre-gl.css";
import { setWorkerUrl } from "maplibre-gl";
import type { ExpressionSpecification, FilterSpecification, StyleSpecification } from "maplibre-gl";
import Map, { Layer, Marker, NavigationControl, ScaleControl, Source } from "react-map-gl/maplibre";
import type { MapLayerMouseEvent, MapRef } from "react-map-gl/maplibre";
import type { BoundaryCollection, FacilityCollection, SpatialData } from "@/lib/facilities";
import type { Fasilitas } from "@/lib/types";
import { DESA, bbox, titikLabel, warnaDusun, type SlsProperties } from "@/lib/wilayah";

setWorkerUrl("/maplibre-gl-worker.mjs");

const BASE_STYLE: StyleSpecification = {
  version: 8,
  sources: {
    osm: {
      type: "raster",
      tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
      tileSize: 256,
      maxzoom: 19,
      attribution: "© OpenStreetMap contributors",
    },
  },
  layers: [{ id: "osm", type: "raster", source: "osm" }],
};
const SATELIT = [
  "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
];

const DESA_BBOX = bbox(DESA.features[0].geometry);
const ringDesa = DESA.features[0].geometry;
// Meredupkan wilayah di luar desa: poligon dunia dengan lubang berbentuk desa.
const MASK: GeoJSON.Feature = {
  type: "Feature",
  properties: {},
  geometry: {
    type: "Polygon",
    coordinates: [
      [[-180, -85], [180, -85], [180, 85], [-180, 85], [-180, -85]],
      ...(ringDesa.type === "Polygon"
        ? [ringDesa.coordinates[0]]
        : ringDesa.coordinates.map((rings) => rings[0])),
    ],
  },
};

export type Layers = {
  dusun: boolean;
  sls: boolean;
  fasilitas: boolean;
};

type Props = {
  facilityData: FacilityCollection;
  boundaryData: BoundaryCollection;
  sls: SpatialData["sls"];
  onSelect: (f: Fasilitas | null) => void;
  onSelectWilayah: (sls: SlsProperties) => void;
  selectedId: number | null;
  selectedSls: string | null;
  activeCategory: string | null;
  activeDusun: string | null;
  layers: Layers;
  satellite: boolean;
};

const vis = (visible: boolean) => ({ visibility: visible ? "visible" : "none" }) as const;

// Sisakan ruang untuk panel kiri/atas dan, bila terbuka, kartu detail di kanan/bawah.
function padding(kartu: boolean) {
  const lebar = typeof window === "undefined" ? 1280 : window.innerWidth;
  return lebar >= 640
    ? { top: 96, bottom: 40, left: 368, right: kartu && lebar >= 1024 ? 368 : 56 }
    : { top: 290, bottom: kartu ? 210 : 40, left: 16, right: 16 };
}

export default function MapView({
  facilityData,
  boundaryData,
  sls,
  onSelect,
  onSelectWilayah,
  selectedId,
  selectedSls,
  activeCategory,
  activeDusun,
  layers,
  satellite,
}: Props) {
  const mapRef = useRef<MapRef>(null);
  const [cursor, setCursor] = useState("grab");

  const dusunData = useMemo<GeoJSON.FeatureCollection>(
    () => ({
      type: "FeatureCollection",
      features: boundaryData.features.map((feature) => ({
        ...feature,
        properties: { ...feature.properties, warna: warnaDusun(feature.properties.nama) },
      })),
    }),
    [boundaryData],
  );
  const slsData = useMemo<GeoJSON.FeatureCollection>(
    () => ({
      type: "FeatureCollection",
      features: sls.features.map((feature) => ({
        ...feature,
        properties: {
          ...feature.properties,
          warna: feature.properties.jenis === "sawah" ? "#7cb342" : warnaDusun(feature.properties.dusun),
        },
      })),
    }),
    [sls],
  );

  // Wilayah terdalam pada jalur desa -> dusun -> RT selalu mengisi layar.
  const fokus =
    sls.features.find((item) => item.properties.kode === selectedSls)?.geometry ??
    boundaryData.features.find((item) => item.properties.nama === activeDusun)?.geometry ??
    DESA.features[0].geometry;

  useEffect(() => {
    mapRef.current?.fitBounds(bbox(fokus), {
      padding: padding(fokus !== DESA.features[0].geometry),
      maxZoom: 17.5,
      duration: 500,
    });
  }, [fokus]);

  // Setelah efek fokus wilayah, supaya fasilitas yang dipilih menang.
  useEffect(() => {
    const feature = facilityData.features.find((item) => item.properties.id === selectedId);
    if (!feature) return;
    const [longitude, latitude] = feature.geometry.coordinates;
    mapRef.current?.flyTo({ center: [longitude, latitude], zoom: 16.5, duration: 900 });
  }, [facilityData, selectedId]);

  function handleClick(event: MapLayerMouseEvent) {
    const feature = event.features?.[0];
    if (!feature) return;
    if (feature.layer.id === "fasilitas-titik") {
      onSelect(feature.properties as Fasilitas);
      return;
    }
    const hit = sls.features.find((item) => item.properties.kode === feature.properties.kode);
    if (hit) onSelectWilayah(hit.properties);
  }

  const filter: FilterSpecification = [
    "all",
    activeCategory ? ["==", ["get", "kategori"], activeCategory] : true,
    activeDusun ? ["==", ["get", "dusun"], activeDusun] : true,
  ];
  // Terpilih paling pekat, dusun aktif jelas, sisanya diredupkan tetapi tetap bisa ditekan.
  const slsOpacity: ExpressionSpecification = [
    "case",
    ["==", ["get", "kode"], selectedSls ?? ""], 0.6,
    ["==", ["get", "dusun"], activeDusun ?? ""], satellite ? 0.2 : 0.3,
    activeDusun || selectedSls ? 0.05 : satellite ? 0.18 : 0.26,
  ];
  const garisDusun: ExpressionSpecification = [
    "case", ["==", ["get", "nama"], activeDusun ?? ""], 1, activeDusun ? 0.25 : 0.95,
  ];
  const interactive = [
    ...(layers.fasilitas ? ["fasilitas-titik"] : []),
    "sls-fill",
  ];

  return (
    <Map
      ref={mapRef}
      initialViewState={{ bounds: DESA_BBOX, fitBoundsOptions: { padding: padding(false) } }}
      mapStyle={BASE_STYLE}
      minZoom={11}
      maxZoom={19}
      style={{ width: "100%", height: "100%" }}
      interactiveLayerIds={interactive}
      cursor={cursor}
      onClick={handleClick}
      onMouseEnter={() => setCursor("pointer")}
      onMouseLeave={() => setCursor("grab")}
    >
      <NavigationControl position="bottom-right" />
      <ScaleControl position="bottom-right" />

      <Source id="satelit" type="raster" tiles={SATELIT} tileSize={256} maxzoom={18} attribution="Citra © Esri, Maxar, Earthstar Geographics">
        <Layer id="satelit-raster" type="raster" layout={vis(satellite)} />
      </Source>

      <Source id="mask" type="geojson" data={MASK}>
        <Layer id="mask-fill" type="fill" paint={{ "fill-color": "#0f172a", "fill-opacity": 0.3 }} />
      </Source>

      <Source id="sls" type="geojson" data={slsData}>
        {/* Selalu ada (opasitas 0 saat mati) supaya RT tetap bisa diklik. */}
        <Layer
          id="sls-fill"
          type="fill"
          paint={{ "fill-color": ["get", "warna"], "fill-opacity": layers.dusun ? slsOpacity : 0 }}
        />
        <Layer
          id="sls-garis"
          type="line"
          layout={vis(layers.sls)}
          paint={{
            "line-color": satellite ? "#ffffff" : "#334155",
            "line-width": ["case", ["==", ["get", "dusun"], activeDusun ?? ""], 1.8, 0.7],
            "line-dasharray": [3, 2],
          }}
        />
        <Layer
          id="sls-terpilih"
          type="line"
          filter={["==", ["get", "kode"], selectedSls ?? ""]}
          paint={{ "line-color": "#facc15", "line-width": 4 }}
        />
      </Source>

      <Source id="dusun" type="geojson" data={dusunData}>
        <Layer
          id="dusun-garis-tepi"
          type="line"
          layout={{ ...vis(layers.dusun), "line-join": "round" }}
          paint={{ "line-color": "#ffffff", "line-width": 4.5, "line-opacity": garisDusun }}
        />
        <Layer
          id="dusun-garis"
          type="line"
          layout={{ ...vis(layers.dusun), "line-join": "round" }}
          paint={{ "line-color": ["get", "warna"], "line-width": 2.2, "line-opacity": garisDusun }}
        />
      </Source>

      <Source id="desa" type="geojson" data={DESA}>
        <Layer id="desa-garis-tepi" type="line" paint={{ "line-color": "#ffffff", "line-width": 6 }} />
        <Layer id="desa-garis" type="line" paint={{ "line-color": "#0f172a", "line-width": 2.8 }} />
      </Source>

      <Source id="fasilitas" type="geojson" data={facilityData as GeoJSON.FeatureCollection}>
        <Layer
          id="fasilitas-titik"
          type="circle"
          filter={filter}
          layout={vis(layers.fasilitas)}
          paint={{
            "circle-radius": ["case", ["==", ["get", "id"], selectedId ?? -1], 11, 7.5],
            "circle-color": ["case", ["==", ["get", "id"], selectedId ?? -1], "#047857", "#e11d48"],
            "circle-stroke-width": 2.5,
            "circle-stroke-color": "#ffffff",
          }}
        />
      </Source>

      {layers.dusun && !activeDusun &&
        boundaryData.features.map((feature) => {
          const [longitude, latitude] = titikLabel(
            feature.geometry,
            (feature.properties as { titik?: number[] }).titik,
          );
          const nama = feature.properties.nama;
          return (
            <Marker key={nama} longitude={longitude} latitude={latitude}>
              <span
                className="pointer-events-none flex items-center gap-1 whitespace-nowrap rounded-md bg-white/90 px-1.5 py-0.5 text-[10px] font-bold text-slate-900 shadow-sm"
                style={{ borderLeft: `3px solid ${warnaDusun(nama)}` }}
              >
                {nama}
              </span>
            </Marker>
          );
        })}

      {layers.sls && activeDusun &&
        sls.features.filter((f) => f.properties.dusun === activeDusun).map(({ properties }) => (
          <Marker key={properties.kode} longitude={properties.titik[0]} latitude={properties.titik[1]}>
            <span className="pointer-events-none whitespace-nowrap rounded bg-slate-900/80 px-1.5 py-0.5 text-[10px] font-semibold text-white">
              {properties.nama.split(" ").slice(0, 2).join(" ")}
            </span>
          </Marker>
        ))}
    </Map>
  );
}
