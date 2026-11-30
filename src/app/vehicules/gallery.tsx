"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import type { Vehicle } from "@/lib/types";
import { VehicleCard } from "@/components/vehicle-card";
import { SHOW_CARS_PUBLICLY } from "@/lib/vehicle-options";

const TYPES = [
  { id: "all", label: "Tous" },
  { id: "van", label: "Camionnettes" },
  { id: "truck", label: "Camions de déménagement" },
  { id: "car", label: "Voitures" },
] as const;
/** Filtre « Voitures » seulement quand les voitures sont publiées (prix fixé par la finance). */
const SHOWN_TYPES = TYPES.filter((t) => t.id !== "car" || SHOW_CARS_PUBLICLY);

const PAGE = 12;

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      className={`choice min-h-10 text-[15px] ${on ? "choice-on" : "choice-off"}`}
    >
      {children}
    </button>
  );
}

export function Gallery({ vehicles, cities }: { vehicles: Vehicle[]; cities: readonly string[] }) {
  const [type, setType] = useState<(typeof TYPES)[number]["id"]>("all");
  const [city, setCity] = useState("Toutes");
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [shown, setShown] = useState(PAGE);

  const list = useMemo(
    () =>
      vehicles
        .filter((v) => type === "all" || v.kind === type)
        .filter((v) => city === "Toutes" || v.city === city)
        .filter((v) => !onlyAvailable || v.status === "disponible")
        .sort((a, b) => b.kmPerWeek - a.kmPerWeek),
    [vehicles, type, city, onlyAvailable],
  );

  const reset = () => setShown(PAGE);

  return (
    <div className="flex flex-col gap-7">
      <div className="flex flex-col gap-3.5 border-b border-line pb-6">
        <div className="flex flex-wrap items-center gap-2">
          <span className="w-full text-[15px] font-semibold sm:w-[90px]">Type</span>
          {SHOWN_TYPES.map((t) => (
            <Chip key={t.id} on={type === t.id} onClick={() => { setType(t.id); reset(); }}>{t.label}</Chip>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="w-full text-[15px] font-semibold sm:w-[90px]">Ville</span>
          {["Toutes", ...cities].map((c) => (
            <Chip key={c} on={city === c} onClick={() => { setCity(c); reset(); }}>{c}</Chip>
          ))}
        </div>
        <label className="flex items-center gap-2.5 text-[15px] font-semibold">
          <input type="checkbox" checked={onlyAvailable} onChange={(e) => { setOnlyAvailable(e.target.checked); reset(); }} className="size-5 accent-brand" />
          Disponibles uniquement
        </label>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="font-semibold" aria-live="polite">{list.length} véhicule{list.length > 1 ? "s" : ""}</span>
        <span className="text-[15px] text-muted">Triés par km par semaine</span>
      </div>

      {list.length === 0 ? (
        <div className="rounded-[8px] bg-concrete p-8 text-ink">
          Aucun véhicule pour ce filtre pour l&apos;instant. <Link href="/devis" className="link">Demandez un devis</Link>, nous recrutons dans votre zone.
        </div>
      ) : (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,290px),1fr))] gap-5">
          {list.slice(0, shown).map((v) => (
            <VehicleCard key={v.id} v={v} />
          ))}
        </div>
      )}

      {shown < list.length && (
        <div className="flex justify-center">
          <button type="button" onClick={() => setShown((s) => s + PAGE)} className="btn btn-lg btn-outline-dark">
            Afficher plus de véhicules ({list.length - shown})
          </button>
        </div>
      )}
    </div>
  );
}
