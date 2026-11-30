import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { and, desc, eq } from "drizzle-orm";
import { PlateTag } from "@/components/vehicle-card";
import { getDb, schema as s } from "@/lib/db";
import { isVehicleOnline } from "@/lib/data";
import { DOC_KINDS, DOC_STATE_ADMIN, providerDocumentsForAdmin } from "@/lib/documents";
import { todayBrussels } from "@/lib/format";
import { colorLabel, kindLabel, placementLabels, typeOfKind } from "@/lib/vehicle-options";
import { WRAP_STATUS } from "@/lib/wrapping";
import { CAMPAIGN_STATUS } from "../../campagnes/status";
import { DocumentCard } from "../../proprietaires/document-card";
import { createTestCampaignAction } from "../../actions";
import { Empty, Flash, PageHead, Pill, Section, dateFr, dateTimeFr } from "../../ui";

export const metadata: Metadata = { title: "Fiche véhicule" };
export const dynamic = "force-dynamic";

const STATUS: Record<string, { label: string; cls: string }> = {
  disponible: { label: "Disponible", cls: "bg-ok-soft text-ok" },
  "en-campagne": { label: "En campagne", cls: "bg-brand-soft text-brand" },
  bientot: { label: "Bientôt libre", cls: "bg-line-soft text-muted" },
  "en-verification": { label: "À vérifier", cls: "bg-danger-soft text-danger" },
  refuse: { label: "Refusé", cls: "bg-line-soft text-muted" },
};
const VALIDATED = ["disponible", "en-campagne", "bientot"];

export default async function AdminVehicle({ params, searchParams }: { params: Promise<{ code: string }>; searchParams: Promise<{ ok?: string; err?: string }> }) {
  const { code } = await params;
  const { ok, err } = await searchParams;
  if (!/^V\d{3,5}$/.test(code)) notFound();
  const db = await getDb();
  const v = await db.query.vehicles.findFirst({ where: eq(s.vehicles.code, code), with: { provider: { with: { user: true } } } });
  if (!v) notFound();
  const p = v.provider;
  const today = todayBrussels();

  const [links, [stat], [last], docs] = await Promise.all([
    db
      .select({ l: s.campaignVehicles, c: s.campaigns, b: s.brands })
      .from(s.campaignVehicles)
      .innerJoin(s.campaigns, eq(s.campaigns.id, s.campaignVehicles.campaignId))
      .innerJoin(s.brands, eq(s.brands.id, s.campaigns.brandId))
      .where(eq(s.campaignVehicles.vehicleId, v.id))
      .orderBy(desc(s.campaigns.startDate)),
    db.select({ km: s.dailyStats.km, minutes: s.dailyStats.minutesDriving }).from(s.dailyStats).where(and(eq(s.dailyStats.vehicleId, v.id), eq(s.dailyStats.day, today))),
    db.select({ at: s.gpsPositions.recordedAt }).from(s.gpsPositions).where(eq(s.gpsPositions.vehicleId, v.id)).orderBy(desc(s.gpsPositions.recordedAt)).limit(1),
    p ? providerDocumentsForAdmin(p.id) : Promise.resolve(null),
  ]);

  const online = isVehicleOnline(v);
  const current = links.filter(({ c }) => ["active", "en-preparation"].includes(c.status));
  const past = links.filter((x) => !current.includes(x));
  const slots = docs ? docs.slots.filter((x) => x.kind === "piece-identite" || x.vehicle?.id === v.id) : [];
  const missing = docs
    ? slots.filter((x) => x.state !== "verifie").map((x) => DOC_KINDS[x.kind].label.toLowerCase())
    : ["pièce d'identité", "certificat d'immatriculation", "attestation d'assurance"];
  const back = `/admin/vehicules/${v.code}`;
  const lastSeen = last?.at ?? v.lastSeenAt;

  return (
    <>
      <PageHead
        eyebrow="Fiche véhicule"
        title={`${v.model}${v.plate ? ` · ${v.plate}` : ""}`}
        actions={<Link href="/admin/vehicules" className="btn btn-outline-dark min-h-10 px-4 text-sm">Tous les véhicules</Link>}
      >
        Inscrit le {dateFr(v.createdAt)}{v.trade ? ` · ${v.trade}` : ""}
      </PageHead>
      <Flash ok={ok?.slice(0, 200)} err={err?.slice(0, 300)} />

      {VALIDATED.includes(v.status) && missing.length > 0 && (
        <p role="note" className="rounded-lg border-l-4 border-brand bg-brand-soft p-4 text-sm" data-testid="vehicle-docs-warning">
          <strong>Véhicule validé sans dossier complet.</strong> Documents non vérifiés : {missing.join(", ")}.{" "}
          {p ? <Link href={`/admin/proprietaires/${p.id}`} className="link">Voir le propriétaire</Link> : "Aucun propriétaire inscrit n'est rattaché à ce véhicule."}
        </p>
      )}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <Section title="Véhicule">
          <div className="flex flex-wrap items-center gap-3">
            <PlateTag code={v.code} />
            <Pill cls={STATUS[v.status]!.cls}>{STATUS[v.status]!.label}</Pill>
            {v.isTest && <Pill cls="bg-brand-soft text-brand">Véhicule de test</Pill>}
          </div>
          <dl className="grid grid-cols-[150px_1fr] gap-x-4 gap-y-2.5 text-sm">
            <dt className="text-muted">Plaque</dt><dd className="font-semibold">{v.plate ?? "—"}</dd>
            <dt className="text-muted">Modèle</dt><dd>{v.model}</dd>
            {v.make && <><dt className="text-muted">Marque</dt><dd>{v.make}</dd></>}
            <dt className="text-muted">Type</dt><dd>{kindLabel(v.kind)}</dd>
            <dt className="text-muted">Couleur</dt><dd>{v.color ? colorLabel(v.color) : "—"}</dd>
            <dt className="text-muted">Flocage accepté</dt>
            <dd className="flex flex-wrap gap-1.5" data-testid="vehicle-placements">
              {v.placements && v.placements.length > 0
                ? placementLabels(v.placements, typeOfKind(v.kind)).map((x) => <span key={x} className="tag bg-concrete text-ink">{x}</span>)
                : <span className="text-muted">Non renseigné (inscrit avant le choix des emplacements)</span>}
            </dd>
            <dt className="text-muted">Ville</dt><dd>{v.city}</dd>
            <dt className="text-muted">Km par semaine</dt><dd className="tabular-nums">~{v.kmPerWeek} km</dd>
            <dt className="text-muted">Surface floquable</dt><dd className="tabular-nums">{v.surfaceM2} m²</dd>
            <dt className="text-muted">Disponible dès</dt><dd>{v.availableFrom ? dateFr(v.availableFrom) : "—"}</dd>
          </dl>
          {v.photoKeys.length > 0 ? (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {v.photoKeys.map((_, i) => (
                <a key={i} href={`/admin/vehicules/${v.code}/photo/${i}`} target="_blank" rel="noopener">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/admin/vehicules/${v.code}/photo/${i}`} alt={`${v.model}, photo ${i + 1}`} loading="lazy" className="aspect-[4/3] w-full rounded-[4px] border border-line bg-concrete object-cover" />
                </a>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted">Pas de photo envoyée.</p>
          )}
        </Section>

        <Section title="Conducteur / propriétaire">
          {p ? (
            <dl className="grid grid-cols-[150px_1fr] gap-x-4 gap-y-2.5 text-sm">
              <dt className="text-muted">Nom complet</dt>
              <dd><Link href={`/admin/proprietaires/${p.id}`} className="link">{p.firstName} {p.lastName}</Link></dd>
              <dt className="text-muted">Entreprise</dt><dd>{p.company ?? "—"}</dd>
              <dt className="text-muted">Téléphone</dt><dd>{p.phone ? <a href={`tel:${p.phone}`} className="link">{p.phone}</a> : "—"}</dd>
              <dt className="text-muted">E-mail</dt><dd><a href={`mailto:${p.email}`} className="link">{p.email}</a></dd>
              <dt className="text-muted">Compte</dt><dd>{p.user ? "Inscrit" : "Sans compte"}</dd>
              <dt className="text-muted">Documents</dt>
              <dd className="flex flex-wrap gap-1.5">
                {slots.map((x) => (
                  <Pill key={x.kind} cls={DOC_STATE_ADMIN[x.state].cls}>{DOC_KINDS[x.kind].label} : {DOC_STATE_ADMIN[x.state].label.toLowerCase()}</Pill>
                ))}
              </dd>
            </dl>
          ) : (
            <Empty>Pas de propriétaire inscrit : {v.ownerLabel ?? "aucun nom enregistré"}.</Empty>
          )}

          <div className="flex flex-col gap-2 rounded-lg bg-concrete p-4 text-sm" data-testid="vehicle-gps">
            <strong className="text-base">Suivi GPS</strong>
            <span className={online ? "font-semibold text-ok" : "font-semibold text-muted"}>{online ? "● En ligne" : "○ Hors ligne"}</span>
            <span>
              Mode : application Ads Auto (écran chauffeur /conduite)
              {v.trackingMode === "app" && v.trackingDeviceId ? <> · arrière-plan Traccar Client <code>{v.trackingDeviceId}</code></> : null}
              {v.trackingMode === "boitier" ? <> · boîtier <code>{v.trackingDeviceId}</code> <Pill cls="bg-line-soft text-muted">En développement</Pill></> : null}
            </span>
            <span>Dernière position reçue : <strong>{lastSeen ? dateTimeFr(lastSeen) : "jamais"}</strong>{v.lastLocationLabel && online ? ` · ${v.lastLocationLabel}` : ""}</span>
            <span>Aujourd&apos;hui : <strong className="tabular-nums">{Math.round((stat?.km ?? 0) * 10) / 10} km</strong>{stat?.minutes ? ` · ${Math.round(stat.minutes)} min de conduite` : ""}</span>
          </div>
        </Section>
      </div>

      {/* Campagne de test : seulement sur un véhicule de test, jamais sur le véhicule d'un propriétaire. */}
      {v.isTest && !current.some(({ c }) => c.status === "active") && (
        <Section title="Campagne de test" description="Vous roulez avec ce véhicule de test depuis /conduite : les km valident l'objectif, les e-mails partent avec « [Test] » dans l'objet. Exclue des revenus et des versements.">
          <form action={createTestCampaignAction} className="flex flex-wrap items-end gap-3" data-testid="vehicle-test-campaign-form">
            <input type="hidden" name="vehicleId" value={v.id} />
            <input type="hidden" name="back" value={back} />
            <label className="label">Objectif (km / jour)<input name="kmTarget" inputMode="numeric" defaultValue="5" className="field w-32" /></label>
            <button className="btn btn-primary font-bold">Créer une campagne de test pour ce véhicule</button>
          </form>
        </Section>
      )}

      <Section title="Campagnes" description="En cours puis passées.">
        {links.length === 0 ? (
          <Empty>Ce véhicule n&apos;a encore participé à aucune campagne.</Empty>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-sm">
              <thead><tr className="text-left text-muted"><th className="py-2">Campagne</th><th>Marque</th><th>Période</th><th>Statut</th><th>Flocage</th></tr></thead>
              <tbody>
                {[...current, ...past].map(({ l, c, b }) => (
                  <tr key={c.id} className="border-t border-line-soft">
                    <td className="py-2.5"><Link href={`/admin/campagnes/${c.id}`} className="font-semibold hover:underline">{c.contractRef}</Link><span className="text-muted"> · {c.name}</span>{c.isTest && <> <Pill cls="bg-brand-soft text-brand">Test</Pill></>}</td>
                    <td>{b.name}</td>
                    <td className="whitespace-nowrap">{dateFr(c.startDate)} → {dateFr(c.endDate)}</td>
                    <td><Pill cls={CAMPAIGN_STATUS[c.status]?.cls ?? "bg-line-soft text-muted"}>{CAMPAIGN_STATUS[c.status]?.label ?? c.status}</Pill></td>
                    <td><Pill cls={WRAP_STATUS[l.wrapStatus].cls}>{WRAP_STATUS[l.wrapStatus].label}</Pill></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Section>

      {p && (
        <Section title="Documents" id="documents" description="Pièce d'identité du propriétaire et documents de ce véhicule. Aperçus réservés à Ads Auto.">
          <div className="grid gap-3 xl:grid-cols-2">
            {slots.map((x) => <DocumentCard key={x.kind} slot={x} back={back} reviewers={docs!.reviewers} />)}
          </div>
        </Section>
      )}
    </>
  );
}
