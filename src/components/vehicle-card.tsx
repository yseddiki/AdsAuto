import Link from "next/link";
import type { Vehicle } from "@/lib/types";
import { nf } from "@/lib/format";

const STATUS = {
  disponible: { label: "Disponible", cls: "bg-ok-soft text-ok" },
  "en-campagne": { label: "En campagne", cls: "bg-band-soft text-band" },
  bientot: { label: "Bientôt libre", cls: "bg-concrete text-muted" },
  "en-verification": { label: "En vérification", cls: "bg-concrete text-muted" },
  refuse: { label: "Refusé", cls: "bg-danger-soft text-danger" },
} as const;

/** Mini-plaque belge : bande bleue « B » et code véhicule en bordeaux. */
export function PlateTag({ code }: { code: string }) {
  return (
    <span className="inline-flex h-9 items-stretch overflow-hidden rounded-[4px] border-2 border-brand bg-paper">
      <span className="sr-only">Véhicule {code}</span>
      <span aria-hidden="true" className="flex w-5 items-end justify-center bg-band pb-0.5 text-[10px] leading-none font-bold text-paper">B</span>
      <span aria-hidden="true" className="flex items-center px-2.5 font-display text-[22px] leading-none font-bold tracking-[0.06em] text-brand tabular-nums">{code}</span>
    </span>
  );
}

/** Fiche plaque d'un véhicule de la galerie. */
export function VehicleCard({ v }: { v: Vehicle; index?: number }) {
  const s = STATUS[v.status];
  return (
    <article className="flex flex-col gap-4 rounded-[8px] border border-line bg-paper p-5">
      {v.photo && (
        // Vraie photo du véhicule (charte : photos réelles uniquement, jamais de dessin).
        // eslint-disable-next-line @next/next/no-img-element
        <img src={v.photo} alt={`${v.model}, ${v.city}`} loading="lazy" className="-mx-5 -mt-5 block aspect-[2/1] w-[calc(100%+2.5rem)] max-w-none rounded-t-[8px] object-cover" />
      )}
      <div className="flex items-center justify-between gap-3">
        <PlateTag code={v.code} />
        <span className={`tag ${s.cls}`}>{s.label}</span>
      </div>
      <div className="flex flex-col gap-0.5">
        <h3 className="font-display text-2xl leading-tight font-bold">{v.model}</h3>
        <span className="text-muted">
          {[v.trade, v.city].filter(Boolean).join(", ")}
        </span>
      </div>
      <dl className="grid grid-cols-2 border-y border-line">
        <div className="flex flex-col py-3 pr-3">
          <dt className="text-[13px] text-muted">Km par semaine</dt>
          <dd className="font-display text-[28px] leading-none font-bold tabular-nums">~{nf.format(v.kmPerWeek)}</dd>
        </div>
        <div className="flex flex-col border-l border-line py-3 pl-4">
          <dt className="text-[13px] text-muted">Surface</dt>
          <dd className="font-display text-[28px] leading-none font-bold tabular-nums">{v.surfaceM2} m²</dd>
        </div>
      </dl>
      <div className="mt-auto flex items-center justify-between gap-3">
        <span className="text-[14px] text-muted">{v.gps ? "GPS actif" : "GPS installable"}</span>
        {v.kind === "car" ? (
          // Voiture : pas encore de prix en ligne, la réservation passe par un devis.
          <Link href="/devis" prefetch={false} className="btn btn-dark min-h-11 px-5 text-[15px]" aria-label={`Demander un devis pour le véhicule ${v.code}`}>
            Demander un devis
          </Link>
        ) : (
          <Link href={`/commander?vehicule=${v.code}`} prefetch={false} className="btn btn-dark min-h-11 px-5 text-[15px]" aria-label={`Réserver le véhicule ${v.code}`}>
            Réserver
          </Link>
        )}
      </div>
    </article>
  );
}
