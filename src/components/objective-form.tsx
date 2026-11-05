"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { adminAddObjective } from "@/app/actions";

const ZonePicker = dynamic(() => import("./zone-picker-impl"), {
  ssr: false,
  loading: () => <div className="flex h-[260px] items-center justify-center rounded-xl bg-line-soft text-sm text-muted">Chargement de la carte…</div>,
});

const TYPES = [
  { id: "km", label: "Kilomètres", unit: "km", hint: "Distance parcourue sur la période." },
  { id: "passages", label: "Passages dans une zone", unit: "passages", hint: "Chaque entrée dans la zone compte une fois." },
  { id: "stationnement", label: "Stationnement dans une zone", unit: "minutes", hint: "Minutes à l'arrêt dans la zone (ex. devant un magasin)." },
  { id: "trajet", label: "Trajet A → B", unit: "trajets", hint: "Arrivée en B moins de 4 h après être passé par A." },
] as const;

/** Ajout d'un objectif à un véhicule de la campagne, avec zones sur la carte si besoin. */
export function ObjectiveForm({ campaignId, vehicles }: { campaignId: string; vehicles: { code: string; label: string }[] }) {
  const [type, setType] = useState<(typeof TYPES)[number]["id"]>("km");
  const t = TYPES.find((x) => x.id === type)!;

  return (
    <form action={adminAddObjective} className="flex flex-col gap-4" data-testid="objective-form">
      <input type="hidden" name="campaignId" value={campaignId} />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <label className="label">
          Véhicule
          <select name="vehicleCode" className="field" required defaultValue="">
            <option value="" disabled>Choisir…</option>
            {vehicles.map((v) => (
              <option key={v.code} value={v.code}>{v.label}</option>
            ))}
          </select>
        </label>
        <label className="label">
          Type
          <select name="type" className="field" value={type} onChange={(e) => setType(e.target.value as typeof type)}>
            {TYPES.map((x) => (
              <option key={x.id} value={x.id}>{x.label}</option>
            ))}
          </select>
        </label>
        <label className="label">
          Période
          <select name="period" className="field" defaultValue="semaine">
            <option value="semaine">Par semaine</option>
            <option value="jour">Chaque jour</option>
          </select>
        </label>
        <label className="label">
          Cible ({t.unit})
          <input name="target" type="number" min={1} max={100000} required className="field" placeholder={type === "km" ? "600" : type === "stationnement" ? "120" : "5"} />
        </label>
      </div>
      <label className="label">
        Libellé visible par la marque et le chauffeur
        <input
          name="label"
          required
          maxLength={160}
          className="field"
          placeholder={
            type === "km" ? "600 km par semaine dans Bruxelles" : type === "passages" ? "Passer 5 fois par jour devant le magasin" : type === "stationnement" ? "2 h stationné devant le magasin le samedi" : "Trajet entrepôt → centre-ville"
          }
        />
      </label>
      <p className="text-sm text-muted">{t.hint}</p>
      {type !== "km" && (
        <div className={`grid grid-cols-1 gap-3 ${type === "trajet" ? "xl:grid-cols-2" : ""}`}>
          <ZonePicker key={`${type}-a`} name="zone" label={type === "trajet" ? "Zone de départ A" : "Zone"} />
          {type === "trajet" && <ZonePicker key="b" name="zoneTo" label="Zone d'arrivée B" color="#0B6E4F" />}
        </div>
      )}
      <button className="btn btn-dark self-start" data-testid="objective-submit">Ajouter l&apos;objectif</button>
    </form>
  );
}
