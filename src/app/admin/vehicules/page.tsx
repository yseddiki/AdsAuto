import type { Metadata } from "next";
import { desc, eq, inArray, sql } from "drizzle-orm";
import { getDb, schema as s } from "@/lib/db";
import { setVehicleStatus } from "../../actions";
import { GpsKeyForm } from "../gps-key-form";
import { TrackingSection } from "../tracking-section";
import { Empty, PageHead, Pill, Section, Stat } from "../ui";

export const metadata: Metadata = { title: "Véhicules" };
export const dynamic = "force-dynamic";

const STATUS: Record<string, { label: string; cls: string }> = {
  disponible: { label: "Disponible", cls: "bg-route-soft text-route" },
  "en-campagne": { label: "En campagne", cls: "bg-signal-soft text-signal-ink" },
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
            <table className="w-full min-w-[760px] text-sm">
              <thead><tr className="text-left text-muted"><th className="py-2">Véhicule</th><th>Propriétaire</th><th>Zone</th><th>Km/sem.</th><th>Photos</th><th>Déposé le</th><th /></tr></thead>
              <tbody>
                {pending.map(({ v, p }) => (
                  <tr key={v.id} className="border-t border-line-soft align-top" data-testid={`pending-${v.code}`}>
                    <td className="py-3"><strong>{v.model}</strong><br /><span className="text-muted">{v.plate} · {v.code}</span></td>
                    <td className="py-3">{p ? `${p.firstName} ${p.lastName}` : "—"}<br /><span className="text-muted">{p?.email}{p?.phone ? ` · ${p.phone}` : ""}</span></td>
                    <td className="py-3">{v.city}</td>
                    <td className="py-3">~{v.kmPerWeek}</td>
                    <td className="py-3">{v.photoKeys.length}</td>
                    <td className="py-3">{v.createdAt.toLocaleDateString("fr-BE")}</td>
                    <td className="py-3">
                      <form action={setVehicleStatus} className="flex gap-2">
                        <input type="hidden" name="vehicleId" value={v.id} />
                        <button name="status" value="disponible" className="btn btn-dark min-h-9 px-3 text-sm" data-testid="vehicle-approve">Valider</button>
                        <button name="status" value="refuse" className="btn btn-outline-dark min-h-9 px-3 text-sm">Refuser</button>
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
            <table className="w-full min-w-[760px] text-sm">
              <thead><tr className="text-left text-muted"><th className="py-2">Code</th><th>Véhicule</th><th>Ville</th><th>Km/sem.</th><th>Surface</th><th>Propriétaire</th><th>Statut</th></tr></thead>
              <tbody>
                {fleet.map(({ v, p }) => (
                  <tr key={v.id} className="border-t border-line-soft">
                    <td className="py-2.5 font-bold">{v.code}</td>
                    <td>{v.model}{v.trade ? <span className="text-muted"> · {v.trade}</span> : null}</td>
                    <td>{v.city}</td>
                    <td className="tabular-nums">~{v.kmPerWeek}</td>
                    <td className="tabular-nums">{v.surfaceM2} m²</td>
                    <td>{p ? (p.company ?? `${p.firstName} ${p.lastName}`) : v.ownerLabel ?? "—"}{p && !p.userId ? <span className="text-muted"> (sans compte)</span> : null}</td>
                    <td><Pill cls={STATUS[v.status]!.cls}>{STATUS[v.status]!.label}</Pill></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Section>

      <TrackingSection />

      <Section title="Clés API GPS (boîtiers connectés directement)" description={<>Chaque boîtier envoie ses positions à <code>/api/gps</code> avec sa clé. Régénérer une clé désactive l&apos;ancienne.</>}>
        {inCampaign.length === 0 ? (
          <Empty>Aucun véhicule en campagne.</Empty>
        ) : (
          <ul className="flex flex-col">
            {inCampaign.map(({ v }) => (
              <li key={v.id} className="flex flex-wrap items-center justify-between gap-3 border-t border-line-soft py-3 text-sm">
                <span><strong>{v.code}</strong> · {v.model} {v.plate ? `· ${v.plate}` : ""} <span className={v.gpsOnline ? "text-route" : "text-danger"}>{v.gpsOnline ? "● en ligne" : "● hors ligne"}</span></span>
                <GpsKeyForm vehicleId={v.id} hasKey={Boolean(v.gpsDeviceKeyHash)} />
              </li>
            ))}
          </ul>
        )}
      </Section>
    </>
  );
}
