"use client";

import "leaflet/dist/leaflet.css";
import { useEffect, useMemo, useState } from "react";
import { Circle, CircleMarker, MapContainer, Polyline, TileLayer, Tooltip } from "react-leaflet";
import type { FleetVehicle, LatLng, TargetZone } from "@/lib/types";

const TILE_URL = process.env.NEXT_PUBLIC_MAP_TILES_URL ?? "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const TILE_ATTRIBUTION =
  process.env.NEXT_PUBLIC_MAP_TILES_ATTRIBUTION ?? '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';

function dist(a: LatLng, b: LatLng) {
  const dx = (a[1] - b[1]) * Math.cos(((a[0] + b[0]) / 2) * (Math.PI / 180));
  const dy = a[0] - b[0];
  return Math.sqrt(dx * dx + dy * dy);
}

/** Position le long d'une polyline pour une fraction 0..1 de sa longueur. */
function pointAt(route: LatLng[], f: number): LatLng {
  if (route.length === 1) return route[0];
  const seg = route.slice(1).map((p, i) => dist(route[i], p));
  const total = seg.reduce((s, d) => s + d, 0);
  let target = f * total;
  for (let i = 0; i < seg.length; i++) {
    if (target <= seg[i]) {
      const t = seg[i] === 0 ? 0 : target / seg[i];
      const a = route[i];
      const b = route[i + 1];
      return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    }
    target -= seg[i];
  }
  return route[route.length - 1];
}

export default function LiveMapImpl({
  fleet,
  zones = [],
  height = 420,
  zoom = 13,
  center = [50.846, 4.36],
  animate = true,
  hideOfflinePosition = false,
}: {
  fleet: FleetVehicle[];
  zones?: TargetZone[];
  height?: number;
  zoom?: number;
  center?: LatLng;
  /** true : démonstration (les véhicules parcourent leur trajet). false : vraies données (dernière position). */
  animate?: boolean;
  /** true (espace marque, vraies données) : un véhicule hors ligne n'a pas de marqueur, pour ne pas montrer où il stationne. */
  hideOfflinePosition?: boolean;
}) {
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce || !animate) return;
    const id = window.setInterval(() => setTick((t) => t + 1), 800);
    return () => window.clearInterval(id);
  }, [animate]);

  const positions = useMemo(
    () =>
      fleet.map((v, i) => {
        if (!v.online || !animate) return v.route[v.route.length - 1];
        // Chaque véhicule fait l'aller-retour sur son trajet à sa propre vitesse.
        const period = 90 + i * 17;
        const phase = ((tick + i * 23) % (period * 2)) / period;
        const f = phase <= 1 ? phase : 2 - phase;
        return pointAt(v.route, f);
      }),
    [fleet, tick, animate],
  );

  // Vraies données : la carte cadre tous les trajets.
  const fitPoints = animate ? [] : fleet.flatMap((v) => v.route);

  return (
    <MapContainer {...(fitPoints.length >= 2 ? { bounds: fitPoints, boundsOptions: { padding: [24, 24] } } : { center: fitPoints[0] ?? center, zoom })} scrollWheelZoom={false} style={{ height, width: "100%", borderRadius: 4 }} attributionControl>
      <TileLayer url={TILE_URL} attribution={TILE_ATTRIBUTION} />
      {zones.map((z) => (
        <Circle key={z.name} center={z.center} radius={z.radiusM} pathOptions={{ color: "#1D3C8F", weight: 1.5, fillColor: "#1D3C8F", fillOpacity: 0.1 }}>
          <Tooltip>Zone ciblée : {z.name}</Tooltip>
        </Circle>
      ))}
      {fleet.filter((v) => v.route.length >= 2).map((v) => (
        <Polyline key={`r-${v.vehicleId}`} positions={v.route} pathOptions={{ color: v.online ? "#A3192F" : "#5A5E66", weight: 4, opacity: v.online ? 0.8 : 0.6, dashArray: v.online ? undefined : "6 8" }} />
      ))}
      {fleet.map((v, i) => (!positions[i] || (!v.online && !animate && hideOfflinePosition) ? null : (
        <CircleMarker key={`m-${v.vehicleId}`} center={positions[i]} radius={9} pathOptions={{ color: "#16181D", weight: 3, fillColor: v.online ? "#FFFFFF" : "#5A5E66", fillOpacity: 1 }}>
          <Tooltip direction="top" offset={[0, -8]}>
            <strong>{v.label}</strong>, {v.driver}
            <br />
            {v.online ? `${v.kmToday} km aujourd'hui` : "Hors ligne"}
          </Tooltip>
        </CircleMarker>
      )))}
    </MapContainer>
  );
}
