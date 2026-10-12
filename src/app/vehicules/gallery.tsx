"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import type { Vehicle } from "@/lib/types";
import { VehicleCard } from "@/components/vehicle-card";

const TYPES = [
  { id: "all", label: "Tous" },
  { id: "van", label: "Camionnettes" },
  { id: "truck", label: "Camions de déménagement" },
] as const;

const PAGE = 12;

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      className={`min-h-10 rounded-full border px-4 text-sm font-semibold transition-colors ${on ? "border-asphalt bg-asphalt text-surface" : "border-line bg-raised text-asphalt hover:border-asphalt"}`}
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
      <div className="card flex flex-col gap-3.5 px-5 py-[18px] shadow-[0_12px_32px_rgba(21,23,28,0.08)]">
        <div className="flex flex-wrap items-center gap-2">
          <span className="w-[90px] text-[13px] font-bold tracking-[0.04em] text-muted uppercase">Type</span>
          {TYPES.map((t) => (
            <Chip key={t.id} on={type === t.id} onClick={() => { setType(t.id); reset(); }}>{t.label}</Chip>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="w-[90px] text-[13px] font-bold tracking-[0.04em] text-muted uppercase">Ville</span>
          {["Toutes", ...cities].map((c) => (
            <Chip key={c} on={city === c} onClick={() => { setCity(c); reset(); }}>{c}</Chip>
          ))}
        </div>
        <label className="flex items-center gap-2.5 text-sm font-semibold">
          <input type="checkbox" checked={onlyAvailable} onChange={(e) => { setOnlyAvailable(e.target.checked); reset(); }} className="size-5 accent-asphalt" />
          Disponibles uniquement
        </label>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="font-semibold" aria-live="polite">{list.length} véhicule{list.length > 1 ? "s" : ""}</span>
        <span className="text-sm text-muted">Triés par km / semaine</span>
      </div>

      {list.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line bg-raised p-10 text-center text-muted">
          Aucun véhicule pour ce filtre pour l&apos;instant. <Link href="/devis" className="font-semibold text-signal-ink underline">Demandez un devis</Link>, nous recrutons dans votre zone.
        </div>
      ) : (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(280px,1fr))] gap-5">
          {list.slice(0, shown).map((v, i) => (
            <VehicleCard key={v.id} v={v} index={i} />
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
