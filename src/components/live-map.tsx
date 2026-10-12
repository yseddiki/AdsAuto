"use client";

import dynamic from "next/dynamic";

/** La carte Leaflet ne fonctionne que dans le navigateur : on la charge sans rendu serveur. */
export const LiveMap = dynamic(() => import("./live-map-impl"), {
  ssr: false,
  loading: () => (
    <div className="flex h-[420px] w-full items-center justify-center rounded-xl bg-asphalt-2 text-sm text-muted-dark">Chargement de la carte…</div>
  ),
});
