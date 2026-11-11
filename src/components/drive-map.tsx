"use client";

import dynamic from "next/dynamic";

/** Carte de l'écran chauffeur, chargée seulement dans le navigateur (Leaflet). */
export const DriveMap = dynamic(() => import("./drive-map-impl"), {
  ssr: false,
  loading: () => <div className="flex h-[240px] w-full items-center justify-center rounded-[4px] bg-concrete text-sm text-muted">Chargement de la carte…</div>,
});
