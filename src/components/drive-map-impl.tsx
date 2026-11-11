"use client";

import "leaflet/dist/leaflet.css";
import { useEffect } from "react";
import { CircleMarker, MapContainer, Polyline, TileLayer, useMap } from "react-leaflet";
import type { LatLng } from "@/lib/types";

const TILE_URL = process.env.NEXT_PUBLIC_MAP_TILES_URL ?? "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const TILE_ATTRIBUTION =
  process.env.NEXT_PUBLIC_MAP_TILES_ATTRIBUTION ?? '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';

/** Suit la position (pendant le trajet) ou cadre tout le tracé (récapitulatif). */
function Camera({ route, position, follow }: { route: LatLng[]; position: LatLng | null; follow: boolean }) {
  const map = useMap();
  useEffect(() => {
    if (follow && position) map.setView(position, Math.max(map.getZoom(), 15), { animate: true });
  }, [map, follow, position]);
  useEffect(() => {
    if (!follow && route.length >= 2) map.fitBounds(route, { padding: [24, 24] });
  }, [map, follow, route]);
  return null;
}

/** Carte OpenStreetMap de l'écran chauffeur : tracé du trajet et position actuelle. */
export default function DriveMapImpl({ route, position, follow = true, height = 240 }: { route: LatLng[]; position: LatLng | null; follow?: boolean; height?: number }) {
  const center = position ?? route.at(-1) ?? ([50.846, 4.36] as LatLng);
  return (
    <MapContainer center={center} zoom={15} scrollWheelZoom={false} style={{ height, width: "100%", borderRadius: 4 }} attributionControl>
      <TileLayer url={TILE_URL} attribution={TILE_ATTRIBUTION} />
      {route.length >= 2 && <Polyline positions={route} pathOptions={{ color: "#A3192F", weight: 5, opacity: 0.85 }} />}
      {position && <CircleMarker center={position} radius={9} pathOptions={{ color: "#16181D", weight: 3, fillColor: "#FFFFFF", fillOpacity: 1 }} />}
      <Camera route={route} position={position} follow={follow} />
    </MapContainer>
  );
}
