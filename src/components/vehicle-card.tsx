import Link from "next/link";
import type { Vehicle } from "@/lib/types";
import { nf } from "@/lib/format";
import { TruckArt, VanArt } from "./illustrations";
import { PinIcon } from "./icons";

const STATUS = {
  disponible: { label: "Disponible", cls: "bg-route-soft text-route" },
  "en-campagne": { label: "En campagne", cls: "bg-signal-soft text-signal-ink" },
  bientot: { label: "Bientôt libre", cls: "bg-line-soft text-muted" },
  "en-verification": { label: "En vérification", cls: "bg-line-soft text-muted" },
  refuse: { label: "Refusé", cls: "bg-danger-soft text-danger" },
} as const;

const BGS = ["bg-signal-soft", "bg-route-soft", "bg-line-soft"];

export function VehicleCard({ v, index = 0 }: { v: Vehicle; index?: number }) {
  const s = STATUS[v.status];
  return (
    <article className="card flex flex-col overflow-hidden">
      <div className={`${BGS[index % 3]} px-9 pt-6 pb-3`}>
        {v.photo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={v.photo} alt={`${v.model}, ${v.city}`} loading="lazy" className="block aspect-[2/1] w-full rounded-lg object-cover" />
        ) : v.kind === "truck" ? (
          <TruckArt className="block h-auto w-full" />
        ) : (
          <VanArt className="block h-auto w-full" />
        )}
      </div>
      <div className="flex flex-1 flex-col gap-3 px-5 pt-[18px] pb-5">
        <div className="flex items-start justify-between gap-2">
          <div className="flex flex-col">
            <h3 className="text-[17px] font-bold">{v.model}</h3>
            <span className="text-sm text-muted">{v.trade}</span>
          </div>
          <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-[13px] font-semibold ${s.cls}`}>{s.label}</span>
        </div>
        <dl className="grid grid-cols-3 gap-2 border-y border-line-soft py-3">
          <div className="flex flex-col"><dt className="text-xs text-muted">Zone</dt><dd className="text-sm font-semibold">{v.city}</dd></div>
          <div className="flex flex-col"><dt className="text-xs text-muted">Km / sem.</dt><dd className="text-sm font-semibold">~{nf.format(v.kmPerWeek)}</dd></div>
          <div className="flex flex-col"><dt className="text-xs text-muted">Surface</dt><dd className="text-sm font-semibold">{v.surfaceM2} m²</dd></div>
        </dl>
        <div className="mt-auto flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-route">
            <PinIcon />
            {v.gps ? "GPS actif" : "GPS installable"}
          </span>
          <Link href={`/commander?vehicule=${v.code}`} prefetch={false} className="btn btn-dark min-h-11 px-4 text-sm">Réserver</Link>
        </div>
      </div>
    </article>
  );
}
