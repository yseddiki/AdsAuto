import type { Metadata } from "next";
import Link from "next/link";
import { desc, eq, inArray, sql } from "drizzle-orm";
import { getDb, schema as s } from "@/lib/db";
import { DOC_STATE_ADMIN, docStatesForVehicles } from "@/lib/documents";
import { setVehicleStatus } from "../../actions";
import { GpsKeyForm } from "../gps-key-form";
import { TrackingSection } from "../tracking-section";
import { Empty, PageHead, Pill, Section, Stat } from "../ui";
import { colorLabel, kindLabel, placementLabels, typeOfKind } from "@/lib/vehicle-options";

export const metadata: Metadata = { title: "Véhicules" };
export const dynamic = "force-dynamic";

const STATUS: Record<string, { label: string; cls: string }> = {
  disponible: { label: "Disponible", cls: "bg-ok-soft text-ok" },
  "en-campagne": { label: "En campagne", cls: "bg-brand-soft text-brand" },
  bientot: { label: "Bientôt libre", cls: "bg-line-soft text-muted" },
  "en-verification": { label: "À vérifier", cls: "bg-danger-soft text-danger" },
  refuse: { label: "Refusé", cls: "bg-line-soft text-muted" },
};

export default async function AdminVehicles() {
  const db = await getDb();
  const [[counts], pending, fleet, inCampaign] = await Promise.all([
    db
      .select({
        online: sql<number>`count(*) filter (where ${s.vehicles.status} in ('disponible','en-campagne','bientot'))::int`,
        available: sql<number>`count(*) filter (where ${s.vehicles.status} = 'disponible')::int`,
        busy: sql<number>`count(*) filter (where ${s.vehicles.status} = 'en-campagne')::int`,
        gps: sql<number>`count(*) filter (where ${s.vehicles.gpsOnline})::int`,
      })
      .from(s.vehicles),
    db
      .select({ v: s.vehicles, p: s.providers })
      .from(s.vehicles)
      .leftJoin(s.providers, eq(s.providers.id, s.vehicles.providerId))
      .where(eq(s.vehicles.status, "en-verification"))
      .orderBy(desc(s.vehicles.createdAt)),
    db
      .select({ v: s.vehicles, p: s.providers })
      .from(s.vehicles)
      .leftJoin(s.providers, eq(s.providers.id, s.vehicles.providerId))
      .where(inArray(s.vehicles.status, ["disponible", "en-campagne", "bientot"]))
      .orderBy(s.vehicles.city, s.vehicles.code)
      .limit(500),
    db.select({ v: s.vehicles }).from(s.vehicles).where(eq(s.vehicles.status, "en-campagne")).orderBy(s.vehicles.code),
  ]);
  // État des documents (identité du propriétaire, certificat, assurance) : signalé, jamais bloquant.
  const docStates = await docStatesForVehicles([...pending, ...fleet].map(({ v }) => ({ id: v.id, providerId: v.providerId })));
  const docsCell = (id: string) => {
    const d = docStates.get(id);
    if (!d) return null;
    const items = [["Identité", d.identity], ["Certificat", d.registration], ["Assurance", d.insurance]] as const;
    return (
      <span className="flex flex-col gap-0.5 text-xs">
        {items.map(([label, st]) => (
          <span key={label} className={st === "verifie" ? "text-ok" : st === "a-verifier" ? "font-semibold text-danger" : "text-muted"}>
            {label} : {DOC_STATE_ADMIN[st].label.toLowerCase()}
          </span>
        ))}
      </span>
    );
  };

  // Type, couleur et emplacements de flocage acceptés (petites étiquettes) ; rien pour les anciens véhicules sans emplacements.
  const describe = (v: (typeof fleet)[number]["v"]) => (
    <span className="flex flex-col gap-1">
      <span className="text-muted">{kindLabel(v.kind)}{v.color ? ` · ${colorLabel(v.color).toLowerCase()}` : ""}</span>
      {v.placements && v.placements.length > 0 && (
        <span className="flex max-w-[260px] flex-wrap gap-1" data-testid={`placements-${v.code}`}>
          {placementLabels(v.placements, typeOfKind(v.kind)).map((p) => <span key={p} className="tag bg-concrete text-xs text-ink">{p}</span>)}
        </span>
      )}
    </span>
  );

  return (
    <>
      <PageHead eyebrow="Offre" title="Véhicules">
        Les véhicules des propriétaires : validation des nouveaux inscrits, flotte disponible à proposer aux marques, et suivi GPS.
      </PageHead>
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Stat label="En ligne" value={counts?.online ?? 0} />
        <Stat tone="signal" label="Disponibles" value={counts?.available ?? 0} hint="À placer dans une proposition" />
        <Stat label="En campagne" value={counts?.busy ?? 0} />
        <Stat tone="dark" label="GPS connectés" value={counts?.gps ?? 0} />
      </div>

      <Section title="À vérifier" id="verifier" description="Contrôlez les photos, la plaque et l'état du véhicule avant de le mettre en ligne.">
        {pending.length === 0 ? (
          <Empty>Aucun véhicule en attente.</Empty>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[880px] text-sm">
              <thead><tr className="text-left text-muted"><th className="py-2">Véhicule</th><th>Propriétaire</th><th>Zone</th><th>Km/sem.</th><th>Photos</th><th>Documents</th><th>Déposé le</th><th /></tr></thead>
              <tbody>
                {pending.map(({ v, p }) => (
                  <tr key={v.id} className="border-t border-line-soft align-top" data-testid={`pending-${v.code}`}>
                    <td className="py-3"><Link href={`/admin/vehicules/${v.code}`} className="font-bold hover:underline">{v.model}</Link><br /><span className="text-muted">{v.plate} · {v.code}</span>{describe(v)}</td>
                    <td className="py-3">{p ? `${p.firstName} ${p.lastName}` : "—"}<br /><span className="text-muted">{p?.email}{p?.phone ? ` · ${p.phone}` : ""}</span></td>
                    <td className="py-3">{v.city}</td>
                    <td className="py-3">~{v.kmPerWeek}</td>
                    <td className="py-3">{v.photoKeys.length}</td>
                    <td className="py-3">{docsCell(v.id)}</td>
                    <td className="py-3">{v.createdAt.toLocaleDateString("fr-BE")}</td>
                    <td className="py-3">
                      <form action={setVehicleStatus} className="flex min-w-[220px] flex-col gap-2">
                        <input type="hidden" name="vehicleId" value={v.id} />
                        <div className="flex gap-2">
                          <button name="status" value="disponible" className="btn btn-dark min-h-9 px-3 text-sm" data-testid="vehicle-approve">Valider</button>
                          <button name="status" value="refuse" className="btn btn-outline-dark min-h-9 px-3 text-sm" data-testid="vehicle-refuse">Refuser</button>
                        </div>
                        <input name="reason" maxLength={500} placeholder="Motif du refus (conseillé, envoyé au propriétaire)" aria-label="Motif du refus" className="field min-h-9 text-xs" />
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Section>

      <Section title="Flotte en ligne" id="flotte" description="Codes à utiliser dans les propositions et les campagnes.">
        {fleet.length === 0 ? (
          <Empty>Aucun véhicule en ligne pour l&apos;instant : recrutez des propriétaires via la page « Propriétaires » du site.</Empty>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1040px] text-sm">
              <thead><tr className="text-left text-muted"><th className="py-2">Code</th><th>Véhicule</th><th>Type et emplacements</th><th>Ville</th><th>Km/sem.</th><th>Surface</th><th>Propriétaire</th><th>Documents</th><th>Statut</th></tr></thead>
              <tbody>
                {fleet.map(({ v, p }) => (
                  <tr key={v.id} className="border-t border-line-soft">
                    <td className="py-2.5 font-bold"><Link href={`/admin/vehicules/${v.code}`} className="hover:underline">{v.code}</Link></td>
                    <td>{v.model}{v.trade ? <span className="text-muted"> · {v.trade}</span> : null}</td>
                    <td className="py-2">{describe(v)}</td>
                    <td>{v.city}</td>
                    <td className="tabular-nums">~{v.kmPerWeek}</td>
                    <td className="tabular-nums">{v.surfaceM2} m²</td>
                    <td>{p ? (p.company ?? `${p.firstName} ${p.lastName}`) : v.ownerLabel ?? "—"}{p && !p.userId ? <span className="text-muted"> (sans compte)</span> : null}</td>
                    <td>
                      {docStates.get(v.id)?.allVerified ? (
                        <span className="text-xs text-ok">Vérifiés</span>
                      ) : (
                        <Link href={`/admin/vehicules/${v.code}#documents`} className="text-xs font-semibold text-brand hover:underline" title="Véhicule en ligne sans dossier complet">À compléter</Link>
                      )}
                    </td>
                    <td><Pill cls={STATUS[v.status]!.cls}>{STATUS[v.status]!.label}</Pill></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Section>

      <TrackingSection />

      <Section title="Clés API GPS (boîtiers) · en développement" description={<>Pas de boîtier proposé pour l&apos;instant : le suivi se fait avec l&apos;application Ads Auto (/conduite). Clés gardées pour les essais de boîtiers : chaque boîtier envoie ses positions à <code>/api/gps</code> avec sa clé.</>}>
        {inCampaign.length === 0 ? (
          <Empty>Aucun véhicule en campagne.</Empty>
        ) : (
          <ul className="flex flex-col">
            {inCampaign.map(({ v }) => (
              <li key={v.id} className="flex flex-wrap items-center justify-between gap-3 border-t border-line-soft py-3 text-sm">
                <span><strong>{v.code}</strong> · {v.model} {v.plate ? `· ${v.plate}` : ""} <span className={v.gpsOnline ? "text-ok" : "text-danger"}>{v.gpsOnline ? "● en ligne" : "● hors ligne"}</span></span>
                <GpsKeyForm vehicleId={v.id} hasKey={Boolean(v.gpsDeviceKeyHash)} />
              </li>
            ))}
          </ul>
        )}
      </Section>
    </>
  );
}
