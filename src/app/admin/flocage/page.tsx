import type { Metadata } from "next";
import Link from "next/link";
import { and, asc, eq, inArray } from "drizzle-orm";
import { CITIES } from "@/lib/config";
import { getDb, schema as s } from "@/lib/db";
import { WRAP_STATUS } from "@/lib/wrapping";
import { createWrapper, toggleWrapper } from "../actions";
import { Empty, Flash, PageHead, Pill, Section, Stat, dateFr, dateTimeFr, money } from "../ui";

export const metadata: Metadata = { title: "Flocage" };
export const dynamic = "force-dynamic";

export default async function WrappingPage({ searchParams }: { searchParams: Promise<{ ok?: string; err?: string }> }) {
  const { ok, err } = await searchParams;
  const db = await getDb();
  const [jobs, wrappers] = await Promise.all([
    db
      .select({ l: s.campaignVehicles, v: s.vehicles, c: s.campaigns, b: s.brands, w: s.wrappers })
      .from(s.campaignVehicles)
      .innerJoin(s.vehicles, eq(s.vehicles.id, s.campaignVehicles.vehicleId))
      .innerJoin(s.campaigns, eq(s.campaigns.id, s.campaignVehicles.campaignId))
      .innerJoin(s.brands, eq(s.brands.id, s.campaigns.brandId))
      .leftJoin(s.wrappers, eq(s.wrappers.id, s.campaignVehicles.wrapperId))
      .where(and(inArray(s.campaigns.status, ["en-preparation", "active", "terminee"]), inArray(s.campaignVehicles.wrapStatus, ["a-planifier", "planifie", "pose"])))
      .orderBy(asc(s.campaignVehicles.wrapScheduledAt)),
    db.select().from(s.wrappers).orderBy(asc(s.wrappers.name)),
  ]);
  const toPlan = jobs.filter((j) => j.l.wrapStatus === "a-planifier" && j.c.status !== "terminee");
  const planned = jobs.filter((j) => j.l.wrapStatus === "planifie");
  const toRemove = jobs.filter((j) => j.l.wrapStatus === "pose" && j.c.status === "terminee");

  const Row = ({ j }: { j: (typeof jobs)[number] }) => (
    <li>
      <Link href={`/admin/campagnes/${j.c.id}#flocage`} className="flex flex-col gap-1 py-3 hover:underline sm:flex-row sm:items-center sm:justify-between">
        <span className="flex flex-col">
          <strong>{j.b.name} · {j.v.code} {j.v.model}</strong>
          <span className="text-sm text-muted">
            {j.l.wrapStatus === "planifie" ? `${dateTimeFr(j.l.wrapScheduledAt)} · ${j.l.wrapAddress ?? ""} · ${j.w?.name ?? "—"}` : `${j.v.city}${j.c.wrapDeadline ? ` · avant le ${dateFr(j.c.wrapDeadline, { day: "numeric", month: "short" })}` : ""}`}
            {j.l.wrapStatus === "pose" && j.l.removalOn ? `Retrait prévu le ${dateFr(j.l.removalOn)}` : ""}
          </span>
        </span>
        <Pill cls={WRAP_STATUS[j.l.wrapStatus].cls}>{WRAP_STATUS[j.l.wrapStatus].label}</Pill>
      </Link>
    </li>
  );

  return (
    <>
      <PageHead eyebrow="Exploitation" title="Flocage">
        Vous envoyez un floqueur partenaire poser chaque campagne. Il reçoit une fiche avec les visuels, prévient le propriétaire et valide la pose avec des photos.
      </PageHead>
      <Flash ok={ok} err={err} />
      <div className="grid grid-cols-3 gap-3">
        <Stat tone={toPlan.length ? "signal" : "default"} label="À planifier" value={toPlan.length} />
        <Stat label="Planifiés" value={planned.length} />
        <Stat label="À retirer" value={toRemove.length} hint="Campagnes terminées" />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <Section title="À planifier">
          {toPlan.length === 0 ? <Empty>Rien à planifier.</Empty> : <ul className="flex flex-col divide-y divide-line-soft">{toPlan.map((j) => <Row key={`${j.c.id}-${j.v.id}`} j={j} />)}</ul>}
        </Section>
        <Section title="Rendez-vous à venir">
          {planned.length === 0 ? <Empty>Aucun rendez-vous planifié.</Empty> : <ul className="flex flex-col divide-y divide-line-soft">{planned.map((j) => <Row key={`${j.c.id}-${j.v.id}`} j={j} />)}</ul>}
        </Section>
      </div>
      {toRemove.length > 0 && (
        <Section title="Retraits à organiser">
          <ul className="flex flex-col divide-y divide-line-soft">{toRemove.map((j) => <Row key={`${j.c.id}-${j.v.id}`} j={j} />)}</ul>
        </Section>
      )}

      <Section title="Floqueurs partenaires" id="floqueurs" description="Ateliers de covering avec qui vous travaillez, par zone.">
        {wrappers.length === 0 ? (
          <Empty>Aucun floqueur enregistré. Ajoutez votre premier partenaire ci-dessous.</Empty>
        ) : (
          <ul className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
            {wrappers.map((w) => (
              <li key={w.id} className={`flex flex-col gap-2 rounded-2xl border p-4 ${w.active ? "border-line" : "border-dashed border-line opacity-60"}`}>
                <div className="flex items-start justify-between gap-2">
                  <span className="flex flex-col"><strong>{w.name}</strong>{w.company && <span className="text-sm text-muted">{w.company}</span>}</span>
                  <Pill cls={w.active ? "bg-route-soft text-route" : "bg-line-soft text-muted"}>{w.active ? "Actif" : "Inactif"}</Pill>
                </div>
                <span className="text-sm"><a href={`mailto:${w.email}`} className="underline">{w.email}</a>{w.phone ? <> · <a href={`tel:${w.phone}`} className="underline">{w.phone}</a></> : null}</span>
                <span className="text-sm text-muted">{w.cities.join(", ") || "Toutes zones"}{w.defaultCostCents ? ` · ~${money(w.defaultCostCents)} / véhicule` : ""}</span>
                {w.notes && <span className="text-sm text-muted">{w.notes}</span>}
                <form action={toggleWrapper}><input type="hidden" name="wrapperId" value={w.id} /><button className="text-sm font-semibold underline">{w.active ? "Désactiver" : "Réactiver"}</button></form>
              </li>
            ))}
          </ul>
        )}
        <details className="rounded-2xl border border-line p-4" open={wrappers.length === 0}>
          <summary className="cursor-pointer font-semibold">Ajouter un floqueur</summary>
          <form action={createWrapper} className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3" data-testid="wrapper-form">
            <label className="label">Nom *<input name="name" required className="field" placeholder="Prénom Nom" /></label>
            <label className="label">Société<input name="company" className="field" placeholder="ex. Covering Bruxelles SRL" /></label>
            <label className="label">E-mail *<input name="email" type="email" required className="field" /></label>
            <label className="label">Téléphone<input name="phone" type="tel" className="field" /></label>
            <label className="label">Tarif habituel / véhicule (€ HTVA)<input name="cost" inputMode="decimal" className="field" placeholder="ex. 450" /></label>
            <label className="label">Notes<input name="notes" className="field" placeholder="Délais, spécialités…" /></label>
            <fieldset className="flex flex-col gap-2 sm:col-span-2 xl:col-span-3">
              <legend className="mb-1 text-sm font-semibold">Zones couvertes</legend>
              <div className="flex flex-wrap gap-2">
                {CITIES.map((c) => (
                  <label key={c} className="flex min-h-10 cursor-pointer items-center rounded-full border border-line px-3.5 text-sm font-semibold has-[:checked]:border-asphalt has-[:checked]:bg-asphalt has-[:checked]:text-surface">
                    <input type="checkbox" name="cities" value={c} className="sr-only" />
                    {c}
                  </label>
                ))}
              </div>
            </fieldset>
            <button className="btn btn-dark self-start">Ajouter</button>
          </form>
        </details>
      </Section>
    </>
  );
}
