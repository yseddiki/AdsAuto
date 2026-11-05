"use client";

import "leaflet/dist/leaflet.css";
import { useState } from "react";
import { Circle, CircleMarker, MapContainer, TileLayer, useMapEvents } from "react-leaflet";

const TILE_URL = process.env.NEXT_PUBLIC_MAP_TILES_URL ?? "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const TILE_ATTRIBUTION = process.env.NEXT_PUBLIC_MAP_TILES_ATTRIBUTION ?? '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';

function ClickToPlace({ onPick }: { onPick: (lat: number, lng: number) => void }) {
  useMapEvents({ click: (e) => onPick(e.latlng.lat, e.latlng.lng) });
  return null;
}

/**
 * Choix d'une zone circulaire sur la carte : un clic place le centre, le curseur règle le rayon.
 * Champs envoyés : <name>Name, <name>Lat, <name>Lng, <name>Radius.
 */
export default function ZonePickerImpl({ name, label, color = "#FFB81C", defaultName = "", center = [50.846, 4.36] as [number, number] }: { name: string; label: string; color?: string; defaultName?: string; center?: [number, number] }) {
  const [pos, setPos] = useState<[number, number] | null>(null);
  const [radius, setRadius] = useState(250);
  const [zoneName, setZoneName] = useState(defaultName);

  return (
    <fieldset className="flex flex-col gap-2 rounded-xl border border-line p-3" data-testid={`zone-picker-${name}`}>
      <legend className="px-1 text-sm font-bold">{label}</legend>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_auto]">
        <label className="label">
          Nom du lieu
          <input name={`${name}Name`} value={zoneName} onChange={(e) => setZoneName(e.target.value)} className="field" placeholder="ex. Magasin Ixelles" maxLength={80} />
        </label>
        <label className="label">
          Rayon : {radius} m
          <input type="range" name={`${name}Radius`} min={50} max={3000} step={50} value={radius} onChange={(e) => setRadius(Number(e.target.value))} className="min-h-11 accent-[#15171c]" />
        </label>
      </div>
      <input type="hidden" name={`${name}Lat`} value={pos ? pos[0].toFixed(6) : ""} />
      <input type="hidden" name={`${name}Lng`} value={pos ? pos[1].toFixed(6) : ""} />
      <div className="overflow-hidden rounded-lg">
        <MapContainer center={center} zoom={12} scrollWheelZoom={false} style={{ height: 260, width: "100%" }}>
          <TileLayer url={TILE_URL} attribution={TILE_ATTRIBUTION} />
          <ClickToPlace onPick={(lat, lng) => setPos([lat, lng])} />
          {pos && (
            <>
              <Circle center={pos} radius={radius} pathOptions={{ color, weight: 2, fillColor: color, fillOpacity: 0.2 }} />
              <CircleMarker center={pos} radius={6} pathOptions={{ color: "#15171C", weight: 2, fillColor: color, fillOpacity: 1 }} />
            </>
          )}
        </MapContainer>
      </div>
      <p className={`text-xs ${pos ? "text-route" : "text-muted"}`} aria-live="polite">
        {pos ? `Centre : ${pos[0].toFixed(5)}, ${pos[1].toFixed(5)}` : "Cliquez sur la carte pour placer le centre de la zone."}
      </p>
    </fieldset>
  );
}
