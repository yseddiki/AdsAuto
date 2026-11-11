import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { and, asc, eq } from "drizzle-orm";
import { ObjectiveForm } from "@/components/objective-form";
import { getDb, schema as s } from "@/lib/db";
import { addDays, todayBrussels } from "@/lib/format";
import { PLANS } from "@/lib/plans";
import { WRAP_STATUS } from "@/lib/wrapping";
import { adminDeleteObjective, adminMarkPaid, adminProposeVehicle } from "../../../actions";
import { adminEndCampaign, adminMarkRemoved, adminMarkWrapped, adminStartCampaignAction, deleteTestCampaignAction, scheduleWrapAction } from "../../actions";
import { Empty, Flash, PageHead, Pill, Section, dateFr, dateTimeFr, money } from "../../ui";
import { CAMPAIGN_STATUS, PAY } from "../status";

export const metadata: Metadata = { title: "Campagne" };
export const dynamic = "force-dynamic";

const STEPS = ["Contrat signé", "Payé", "Véhicules placés", "Flocages posés", "Campagne active"];
/** Valeur pour un champ datetime-local, à l'heure de Bruxelles. */
const brusselsLocal = (d: Date) =>
  new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Brussels", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }).format(d).replace(" ", "T");
const OBJ_UNIT: Record<string, string> = { km: "km", passages: "passages", stationnement: "min", trajet: "trajets" };

export default async function CampaignAdminPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string; err?: string }> }) {
  const { id } = await params;
  const { ok, err } = await searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const db = await getDb();
  const c = await db.query.campaigns.findFirst({ where: eq(s.campaigns.id, id), with: { brand: true } });
  if (!c) notFound();

  const [contract, links, offers, objectives, wrappers, available] = await Promise.all([
    db.query.contracts.findFirst({ where: and(eq(s.contracts.campaignId, id), eq(s.contracts.kind, "marque")) }),
    db
      .select({ l: s.campaignVehicles, v: s.vehicles, p: s.providers, w: s.wrappers })
      .from(s.campaignVehicles)
      .innerJoin(s.vehicles, eq(s.vehicles.id, s.campaignVehicles.vehicleId))
      .leftJoin(s.providers, eq(s.providers.id, s.vehicles.providerId))
      .leftJoin(s.wrappers, eq(s.wrappers.id, s.campaignVehicles.wrapperId))
      .where(eq(s.campaignVehicles.campaignId, id))
      .orderBy(asc(s.vehicles.code)),
    db.select({ o: s.offers, v: s.vehicles }).from(s.offers).innerJoin(s.vehicles, eq(s.vehicles.id, s.offers.vehicleId)).where(eq(s.offers.campaignId, id)),
    db.select({ o: s.objectives, code: s.vehicles.code }).from(s.objectives).innerJoin(s.vehicles, eq(s.vehicles.id, s.objectives.vehicleId)).where(eq(s.objectives.campaignId, id)).orderBy(asc(s.objectives.sortOrder)),
    db.select().from(s.wrappers).where(eq(s.wrappers.active, true)).orderBy(asc(s.wrappers.name)),
    db
      .select({ v: s.vehicles, p: s.providers })
      .from(s.vehicles)
      .innerJoin(s.providers, eq(s.providers.id, s.vehicles.providerId))
      .where(eq(s.vehicles.status, "disponible"))
      .orderBy(asc(s.vehicles.code))
      .limit(500),
  ]);

  const plan = c.plan ? PLANS[c.plan] : null;
  const st = CAMPAIGN_STATUS[c.status]!;
  const signed = contract?.status === "signe";
  const paid = c.paymentStatus === "paye";
  const posed = links.filter((x) => x.l.wrapStatus === "pose" || x.l.wrapStatus === "retire").length;
  const allPlaced = links.length >= c.vehicleCount;
  const allPosed = allPlaced && links.every((x) => x.l.wrapStatus === "pose" || x.l.wrapStatus === "retire");
  const stepDone = [signed, paid, allPlaced, allPosed, c.status === "active" || c.status === "terminee"];

  // Économie de la campagne
  const revenue = (c.monthlyPriceCents ?? 0) * c.vehicleCount;
  const offerOf = (vehicleId: string) => offers.find((o) => o.o.vehicleId === vehicleId && o.o.status === "acceptee")?.o;
  const ownerCost = links.reduce((a, x) => a + (offerOf(x.v.id)?.monthlyAmountCents ?? 0), 0);
  const wrapCost = links.reduce((a, x) => a + (x.l.wrapCostCents ?? 0), 0);
  const marginMonth = revenue - ownerCost;
  const marginTotal = marginMonth * c.months - wrapCost;

  const pendingOffers = offers.filter((o) => o.o.status === "proposee");
  const linkedIds = new Set([...links.map((x) => x.v.id), ...pendingOffers.map((o) => o.v.id)]);
  const suggestions = available.filter(({ v }) => !linkedIds.has(v.id)).sort((a, b) => Number(c.cities.includes(b.v.city)) - Number(c.cities.includes(a.v.city)) || Number(c.preferredVehicleCodes.includes(b.v.code)) - Number(c.preferredVehicleCodes.includes(a.v.code)));
  const defaultWhen = `${addDays(todayBrussels(), 3)}T09:00`;
  const inWorkflow = c.status === "en-preparation" || c.status === "active" || c.status === "a-payer" || c.status === "a-signer";

  return (
    <>
      <div className="flex flex-col gap-3">
        <Link href="/admin/campagnes" className="text-sm font-semibold text-muted hover:text-ink">← Campagnes</Link>
        <PageHead eyebrow={`${c.contractRef} · ${plan?.name ?? "—"}`} title={c.brand.name} actions={
          <>
            {(c.status === "active" || c.status === "terminee") && <Link href={`/marque/apercu/${c.id}`} prefetch={false} className="btn btn-dark" data-testid="view-as-brand">Voir comme la marque</Link>}
            {contract && <a href={`/contrats/${contract.id}/pdf`} className="btn btn-outline-dark">Contrat {signed ? "signé" : "(non signé)"}</a>}
            {!c.isTest && <Link href={`/commandes/${c.id}`} className="btn btn-outline-dark">Page client</Link>}
          </>
        }>
          {c.vehicleCount} véhicule{c.vehicleCount > 1 ? "s" : ""} · {c.cities.join(", ") || "—"} · {c.months} mois · {c.wrap ?? "Flocage complet"}
          {c.status === "active" || c.status === "terminee" ? ` · du ${dateFr(c.startDate, { day: "numeric", month: "short" })} au ${dateFr(c.endDate, { day: "numeric", month: "short", year: "numeric" })}` : ""}
        </PageHead>
        <div className="flex flex-wrap items-center gap-3 text-sm"><Pill cls={st.cls} testId="campaign-status">{st.label}</Pill><span className="text-muted">{PAY[c.paymentStatus]}</span>{c.wrapDeadline && c.status === "en-preparation" && <span className={c.wrapDeadline < todayBrussels() ? "font-semibold text-danger" : "text-muted"}>· Pose promise avant le {dateFr(c.wrapDeadline, { day: "numeric", month: "long" })}</span>}</div>
      </div>
      <Flash ok={ok} err={err} />
      {c.isTest && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border-l-4 border-brand bg-brand-soft p-4" data-testid="test-campaign-banner">
          <p className="text-sm">
            <strong>Campagne de test.</strong> Vrais trajets GPS, objectifs et e-mails (objet « [Test] », envoyés à {c.reportRecipients.join(", ") || "personne"}). Non facturée, exclue des revenus, marges et versements.
            {" "}Le chauffeur l&apos;utilise depuis <Link href="/conduite" className="link">/conduite</Link>.
          </p>
          <form action={deleteTestCampaignAction} data-testid="test-campaign-delete-form">
            <input type="hidden" name="campaignId" value={c.id} />
            <button className="btn btn-outline-dark min-h-10 px-4 text-sm" data-testid="test-campaign-delete">Supprimer la campagne de test</button>
          </form>
        </div>
      )}

      <ol className="grid grid-cols-1 gap-2 sm:grid-cols-5" aria-label="Avancement">
        {STEPS.map((label, i) => {
          const done = stepDone[i];
          const current = !done && stepDone.slice(0, i).every(Boolean);
          return (
            <li key={label} className={`flex items-center gap-2 rounded-lg border p-3 text-sm font-semibold ${done ? "border-ok bg-ok-soft text-ok" : current ? "border-brand bg-brand-soft" : "border-line bg-paper text-muted"}`}>
              <span aria-hidden className={`inline-flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-extrabold ${done ? "bg-ok text-white" : current ? "bg-brand text-paper" : "bg-line-soft"}`}>{done ? "✓" : i + 1}</span>
              {label}
              <span className="sr-only">{done ? " (fait)" : current ? " (en cours)" : ""}</span>
            </li>
          );
        })}
      </ol>

      <div className="flex flex-wrap gap-2">
        {c.status === "a-payer" && !paid && (
          <form action={adminMarkPaid}><input type="hidden" name="campaignId" value={c.id} /><button className="btn btn-outline-dark">Paiement reçu par virement</button></form>
        )}
        {c.status === "en-preparation" && (
          <form action={adminStartCampaignAction}>
            <input type="hidden" name="campaignId" value={c.id} />
            <button className="btn btn-primary font-bold disabled:opacity-50" disabled={!allPosed} data-testid="campaign-start" title={allPosed ? undefined : "Tous les véhicules doivent être floqués"}>Démarrer la campagne</button>
          </form>
        )}
        {c.status === "active" && (
          <form action={adminEndCampaign}><input type="hidden" name="campaignId" value={c.id} /><button className="btn btn-outline-dark">Terminer la campagne</button></form>
        )}
      </div>

      {!c.isTest && <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <div className="card flex flex-col gap-1 p-4"><span className="text-sm text-muted">Facturé à la marque</span><strong className="font-display text-2xl">{money(revenue)}<span className="text-sm font-semibold text-muted">/mois</span></strong></div>
        <div className="card flex flex-col gap-1 p-4"><span className="text-sm text-muted">Propriétaires</span><strong className="font-display text-2xl">{money(ownerCost)}<span className="text-sm font-semibold text-muted">/mois</span></strong></div>
        <div className="card flex flex-col gap-1 p-4"><span className="text-sm text-muted">Flocage (total)</span><strong className="font-display text-2xl">{money(wrapCost)}</strong></div>
        <div className="flex flex-col gap-1 rounded-lg bg-ink p-4 text-paper"><span className="text-sm text-line">Marge sur le contrat</span><strong className="font-display text-2xl" data-testid="campaign-margin">{money(marginTotal)}</strong><span className="text-xs text-muted-dark">{money(marginMonth)}/mois avant flocage</span></div>
      </div>}

      <Section title="Visuels de la marque" description="Envoyés par la marque depuis sa page de commande. Le floqueur y accède depuis sa fiche.">
        {c.artworkKeys.length === 0 ? (
          <Empty>Pas encore de visuels. La marque peut les déposer sur sa page de commande, ou les envoyer par e-mail.</Empty>
        ) : (
          <ul className="flex flex-wrap gap-2">
            {c.artworkKeys.map((k) => (
              <li key={k}><a href={`/fichiers/${k}`} className="btn btn-outline-dark min-h-9 px-3 text-sm">{k.split("/").pop()}</a></li>
            ))}
          </ul>
        )}
      </Section>

      <Section title="Véhicules et flocage" id="flocage" description={`${links.length}/${c.vehicleCount} placés · ${posed} floqué(s). Le floqueur reçoit une fiche avec les visuels et valide la pose avec des photos.`}>
        {links.length === 0 ? (
          <Empty>Aucun véhicule n&apos;a encore accepté. Proposez la campagne à des propriétaires ci-dessous.</Empty>
        ) : (
          <ul className="flex flex-col gap-3">
            {links.map(({ l, v, p, w }) => {
              const ws = WRAP_STATUS[l.wrapStatus];
              const offer = offerOf(v.id);
              return (
                <li key={v.id} className="flex flex-col gap-3 rounded-lg border border-line p-4" data-testid={`wrap-${v.code}`}>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex flex-col">
                      <strong>{v.code} · {v.model}{v.plate ? ` · ${v.plate}` : ""}</strong>
                      <span className="text-sm text-muted">{p ? `${p.firstName} ${p.lastName}${p.phone ? ` · ${p.phone}` : ""}` : v.ownerLabel ?? "—"} · {v.city}{offer?.monthlyAmountCents ? ` · ${money(offer.monthlyAmountCents)}/mois au propriétaire` : ""}</span>
                    </div>
                    <Pill cls={ws.cls}>{ws.label}</Pill>
                  </div>
                  {l.wrapStatus === "planifie" && (
                    <p className="text-sm">
                      <strong>{dateTimeFr(l.wrapScheduledAt)}</strong> · {l.wrapAddress} · {w ? `${w.name}${w.phone ? ` (${w.phone})` : ""}` : "—"}{l.wrapCostCents ? ` · ${money(l.wrapCostCents)}` : ""}
                      {l.wrapToken && <> · <a href={`/flocage/${l.wrapToken}`} target="_blank" className="font-semibold underline">fiche du floqueur ↗</a></>}
                    </p>
                  )}
                  {(l.wrapStatus === "pose" || l.wrapStatus === "retire") && (
                    <div className="flex flex-wrap items-center gap-3 text-sm">
                      <span>Posé le {dateFr(l.wrappedOn)}{w ? ` par ${w.name}` : ""}{l.wrapStatus === "retire" ? ` · retiré le ${dateFr(l.removalOn)}` : l.removalOn ? ` · retrait prévu le ${dateFr(l.removalOn)}` : ""}</span>
                      {l.wrapPhotoKeys.map((k) => (
                        // eslint-disable-next-line @next/next/no-img-element
                        <a key={k} href={`/fichiers/${k}`} target="_blank"><img src={`/fichiers/${k}`} alt={`Photo de pose ${v.code}`} className="size-16 rounded-lg object-cover" /></a>
                      ))}
                    </div>
                  )}
                  {(l.wrapStatus === "a-planifier" || l.wrapStatus === "planifie") && (
                    <details open={l.wrapStatus === "a-planifier" && c.status === "en-preparation"}>
                      <summary className="cursor-pointer text-sm font-semibold">{l.wrapStatus === "planifie" ? "Replanifier" : "Planifier le flocage"}</summary>
                      {wrappers.length === 0 ? (
                        <p className="mt-3 text-sm">Ajoutez d&apos;abord un floqueur partenaire dans <Link href="/admin/flocage#floqueurs" className="font-semibold underline">Flocage</Link>.</p>
                      ) : (
                        <form action={scheduleWrapAction} className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5" data-testid={`wrap-form-${v.code}`}>
                          <input type="hidden" name="campaignId" value={c.id} />
                          <input type="hidden" name="vehicleId" value={v.id} />
                          <label className="label">Floqueur
                            <select name="wrapperId" required defaultValue={l.wrapperId ?? wrappers.find((x) => x.cities.includes(v.city))?.id ?? wrappers[0]!.id} className="field">
                              {wrappers.map((x) => <option key={x.id} value={x.id}>{x.name}{x.cities.length ? ` (${x.cities.slice(0, 2).join(", ")})` : ""}</option>)}
                            </select>
                          </label>
                          <label className="label">Date et heure<input type="datetime-local" name="scheduledAt" required defaultValue={l.wrapScheduledAt ? brusselsLocal(l.wrapScheduledAt) : defaultWhen} className="field" /></label>
                          <label className="label xl:col-span-2">Adresse du rendez-vous<input name="address" required defaultValue={l.wrapAddress ?? ""} className="field" placeholder="Atelier du floqueur ou domicile du propriétaire" /></label>
                          <label className="label">Coût HTVA (€)<input name="cost" inputMode="decimal" defaultValue={l.wrapCostCents ? String(l.wrapCostCents / 100) : wrappers[0]?.defaultCostCents ? String(wrappers[0].defaultCostCents / 100) : ""} className="field" /></label>
                          <label className="label sm:col-span-2 xl:col-span-4">Consignes<input name="notes" defaultValue={l.wrapNotes ?? ""} className="field" placeholder="ex. Logo à 20 cm du bas de caisse, éviter la porte coulissante" /></label>
                          <button className="btn btn-dark self-end">Planifier et prévenir</button>
                        </form>
                      )}
                    </details>
                  )}
                  <div className="flex flex-wrap gap-2">
                    {(l.wrapStatus === "a-planifier" || l.wrapStatus === "planifie") && (
                      <form action={adminMarkWrapped}><input type="hidden" name="campaignId" value={c.id} /><input type="hidden" name="vehicleId" value={v.id} /><button className="btn btn-outline-dark min-h-9 px-3 text-sm">Marquer posé</button></form>
                    )}
                    {l.wrapStatus === "pose" && c.status === "terminee" && (
                      <form action={adminMarkRemoved}><input type="hidden" name="campaignId" value={c.id} /><input type="hidden" name="vehicleId" value={v.id} /><button className="btn btn-outline-dark min-h-9 px-3 text-sm">Flocage retiré</button></form>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Section>

      {inWorkflow && (
        <Section title="Proposer à des propriétaires" id="proposer" description="Le propriétaire reçoit la campagne dans son espace, l'accepte et signe sa convention : son véhicule rejoint alors la campagne.">
          {pendingOffers.length > 0 && (
            <p className="text-sm">En attente de réponse : {pendingOffers.map((o) => <strong key={o.o.id} className="mr-2">{o.v.code}{o.o.monthlyAmountCents ? ` (${money(o.o.monthlyAmountCents)})` : ""}</strong>)}</p>
          )}
          {c.preferredVehicleCodes.length > 0 && <p className="text-sm text-muted">Souhaités par la marque : {c.preferredVehicleCodes.join(", ")}</p>}
          <form action={adminProposeVehicle} className="grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_160px] xl:grid-cols-[minmax(0,1.2fr)_160px_minmax(0,1.4fr)_auto]" data-testid="propose-vehicle-form">
            <input type="hidden" name="campaignId" value={c.id} />
            <label className="label">Véhicule
              <select name="vehicleCode" required className="field" defaultValue="">
                <option value="" disabled>{suggestions.length ? "Choisir un véhicule disponible…" : "Aucun véhicule disponible"}</option>
                {suggestions.map(({ v, p }) => (
                  <option key={v.id} value={v.code}>{v.code} · {v.model} · {v.city} · ~{v.kmPerWeek} km/sem. · {p.firstName}{c.preferredVehicleCodes.includes(v.code) ? " ★" : ""}</option>
                ))}
              </select>
            </label>
            <label className="label">€ / mois au propriétaire<input name="monthlyAmount" inputMode="decimal" placeholder={c.monthlyPriceCents ? String(Math.round((c.monthlyPriceCents * 0.4) / 100)) : "120"} className="field" /></label>
            <label className="label sm:col-span-2 xl:col-span-1">Objectifs (résumé pour le propriétaire)<input name="objectives" className="field" placeholder={`ex. Rouler normalement dans ${c.cities[0] ?? "votre zone"}, 400 km / semaine`} /></label>
            <button className="btn btn-dark self-end">Proposer</button>
          </form>
          <p className="text-xs text-muted">Repère : environ 35 à 45 % du prix payé par la marque pour le propriétaire, selon les km et la surface.</p>
        </Section>
      )}

      <Section title="Objectifs" id="objectifs" description="Suivis automatiquement par le GPS : kilomètres, passages et stationnement dans une zone, trajets A → B. Visibles par la marque et le chauffeur.">
        {objectives.length > 0 && (
          <ul className="flex flex-col divide-y divide-line-soft text-sm">
            {objectives.map(({ o, code }) => (
              <li key={o.id} className="flex flex-wrap items-center justify-between gap-3 py-2.5">
                <span><strong>{code}</strong> · {o.label} <span className="text-muted">· {o.target} {OBJ_UNIT[o.type]} / {o.period}{o.detail ? ` · ${o.detail}` : ""}</span></span>
                <form action={adminDeleteObjective}><input type="hidden" name="objectiveId" value={o.id} /><input type="hidden" name="campaignId" value={c.id} /><button className="text-sm font-semibold text-danger underline">Supprimer</button></form>
              </li>
            ))}
          </ul>
        )}
        {links.length === 0 ? (
          <Empty>Les objectifs se fixent par véhicule, une fois les véhicules placés.</Empty>
        ) : (
          <ObjectiveForm campaignId={c.id} vehicles={links.map(({ v }) => ({ code: v.code, label: `${v.code} · ${v.model}` }))} />
        )}
      </Section>
    </>
  );
}
