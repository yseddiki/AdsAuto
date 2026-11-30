import type { Metadata } from "next";
import Link from "next/link";
import { DemoBanner, Logo } from "@/components/site-chrome";
import { Plate } from "@/components/plate";
import { FlagIcon, MailIcon, PlusIcon } from "@/components/icons";
import { LogoutButton } from "@/components/logout";
import { ProgressBar } from "@/components/objective-status";
import { requireRole } from "@/lib/auth";
import { getProviderView } from "@/lib/data";
import { formatObjectiveValue, frDay, isReached } from "@/lib/format";
import type { VehicleStatus } from "@/lib/types";
import { enableAppTracking, respondToOffer } from "../actions";
import { LiveMap } from "@/components/live-map";
import { SITE_URL } from "@/lib/config";
import { euro } from "@/lib/plans";
import { AddVehicleForm } from "./add-vehicle-form";
import { ownerLeadVehicleFor } from "@/lib/owner-leads-db";
import { DocumentsSection } from "./documents-section";
import { and, asc, eq, inArray } from "drizzle-orm";
import { getDb, schema as s } from "@/lib/db";
import { providerPayouts } from "@/lib/payouts";
import { driverVehicles, openTripFor } from "@/lib/trips";
import { CopyButton } from "@/components/copy-button";

export const metadata: Metadata = { title: "Espace prestataire" };
export const dynamic = "force-dynamic";

const STATUS: Record<VehicleStatus, { label: string; cls: string }> = {
  "en-verification": { label: "En vérification", cls: "bg-line-soft text-muted" },
  disponible: { label: "En ligne", cls: "bg-ok-soft text-ok" },
  "en-campagne": { label: "En campagne", cls: "bg-brand-soft text-brand" },
  bientot: { label: "Bientôt libre", cls: "bg-line-soft text-muted" },
  refuse: { label: "Refusé", cls: "bg-danger-soft text-danger" },
};

export default async function ProviderSpace({ searchParams }: { searchParams: Promise<{ contrat?: string; signature?: string; doc?: string; docErr?: string }> }) {
  const { contrat, signature, doc, docErr } = await searchParams;
  const user = await requireRole("prestataire", "/prestataire");
  const p = user.providerId ? await getProviderView(user.providerId) : null;
  if (!p) return null;

  // Premier véhicule d'un compte rattaché à une pré-inscription : le formulaire reprend ce qui a déjà été saisi.
  const prefill = p.vehicles.length === 0 ? await ownerLeadVehicleFor(p.id) : null;

  const db = await getDb();
  const [appointments, payouts] = await Promise.all([
    p.vehicles.length
      ? db
          .select({ l: s.campaignVehicles, v: s.vehicles, b: s.brands, w: s.wrappers })
          .from(s.campaignVehicles)
          .innerJoin(s.vehicles, eq(s.vehicles.id, s.campaignVehicles.vehicleId))
          .innerJoin(s.campaigns, eq(s.campaigns.id, s.campaignVehicles.campaignId))
          .innerJoin(s.brands, eq(s.brands.id, s.campaigns.brandId))
          .leftJoin(s.wrappers, eq(s.wrappers.id, s.campaignVehicles.wrapperId))
          .where(and(inArray(s.campaignVehicles.vehicleId, p.vehicles.map((v) => v.id)), eq(s.campaignVehicles.wrapStatus, "planifie")))
          .orderBy(asc(s.campaignVehicles.wrapScheduledAt))
      : Promise.resolve([]),
    providerPayouts(p.id),
  ]);
  const paidTotal = payouts.filter((x) => x.p.status === "paye").reduce((a, x) => a + x.p.amountCents, 0);

  // État honnête du suivi : pas de « suivi actif » tant qu'aucune marque n'est en route.
  const drivable = await driverVehicles(user);
  const openTrip = await openTripFor(drivable.map((v) => v.id));
  const trackState = (vehicleId: string) => {
    const dv = drivable.find((x) => x.id === vehicleId);
    if (openTrip?.vehicleId === vehicleId) return openTrip.status === "en-arret" ? { label: "En arrêt", cls: "bg-ink text-paper" } : { label: "En trajet", cls: "bg-ok text-white" };
    if (!dv?.campaigns.length) return { label: "Pas encore de campagne", cls: "bg-line-soft text-muted" };
    return { label: "Prêt — appuyez sur Démarrer", cls: "bg-brand-soft text-brand" };
  };
  const activeVehicleId = p.active ? drivable.find((x) => x.campaigns.some((c) => c.id === p.active!.campaignId))?.id : undefined;

  const left = p.todayObjectives.filter((o) => !isReached(o)).length;
  const today = new Date().toLocaleDateString("fr-BE", { weekday: "long", day: "numeric", month: "long", timeZone: "Europe/Brussels" });
  const title = !p.active
    ? `Bonjour ${p.firstName}, bienvenue sur Ads Auto.`
    : left > 0
      ? `Bonjour ${p.firstName}, il vous reste ${left} objectif${left > 1 ? "s" : ""} aujourd'hui.`
      : `Bonjour ${p.firstName}, tous vos objectifs sont au vert.`;

  return (
    <>
      <DemoBanner />
      <header className="border-b border-line bg-paper">
        <div className="container-page flex flex-wrap items-center justify-between gap-4 py-3">
          <Logo width={116} />
          <nav aria-label="Espace prestataire" className="flex flex-wrap gap-1.5 text-[15px] font-semibold">
            <Link href="/prestataire" aria-current="page" className="inline-flex min-h-10 items-center rounded-full bg-ink px-3.5 text-paper">Aujourd&apos;hui</Link>
            <Link href="/conduite" className="inline-flex min-h-10 items-center rounded-full bg-brand px-3.5 text-paper">Conduite</Link>
            <Link href="#vehicules" className="inline-flex min-h-10 items-center rounded-full px-3.5 hover:bg-line-soft">Mes véhicules</Link>
            <Link href="#documents" className="inline-flex min-h-10 items-center rounded-full px-3.5 hover:bg-line-soft">Documents</Link>
            <Link href="#contrats" className="inline-flex min-h-10 items-center rounded-full px-3.5 hover:bg-line-soft">Campagnes</Link>
            <Link href="#paiements" className="inline-flex min-h-10 items-center rounded-full px-3.5 hover:bg-line-soft">Paiements</Link>
          </nav>
          <div className="flex items-center gap-3">
            <span className="inline-flex size-10 items-center justify-center rounded-full bg-brand font-extrabold text-paper">{p.firstName[0]}{p.lastName[0]}</span>
            <span className="font-semibold">{p.firstName} {p.lastName}</span>
            <LogoutButton className="text-sm text-muted underline hover:text-ink" />
          </div>
        </div>
      </header>

      <main className="container-page flex flex-col gap-6 pt-8 pb-16 text-[15px] leading-[22px]">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-col gap-1.5">
            <span className="text-sm text-muted first-letter:uppercase">{today}</span>
            <h1 className="h-display text-[clamp(30px,3.4vw,42px)] leading-[1.05]">{title}</h1>
          </div>
          <Link href="#ajouter" className="btn btn-primary min-h-12 font-bold"><PlusIcon />Ajouter un véhicule</Link>
        </div>

        {contrat === "signe" && <p className="rounded-lg bg-ok-soft p-4 font-semibold text-ok">Convention signée, merci ! Nous vous contactons pour planifier la pose du flocage.</p>}
        {signature && signature !== "signing_complete" && <p className="rounded-lg bg-brand-soft p-4 text-brand">La signature n&apos;a pas été finalisée. Vous pouvez la reprendre depuis « Campagnes ».</p>}

        {appointments.map(({ l, v, b, w }) => (
          <section key={`${l.campaignId}-${v.id}`} className="flex flex-wrap items-center justify-between gap-4 rounded-lg bg-ink p-6 text-paper" data-testid="wrap-appointment">
            <div className="flex flex-col gap-1">
              <span className="eyebrow text-paper">Rendez-vous flocage · {b.name}</span>
              <strong className="font-display text-2xl font-extrabold first-letter:uppercase">
                {l.wrapScheduledAt?.toLocaleString("fr-BE", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Brussels" })}
              </strong>
              <span className="text-line">{l.wrapAddress} · {v.model}{w ? ` · floqueur : ${w.name}` : ""}</span>
            </div>
            <span className="max-w-xs text-sm text-line">Venez avec le véhicule lavé et sec. Comptez 2 à 4 heures.{w?.phone ? <> Contact : <a href={`tel:${w.phone}`} className="font-semibold text-paper underline">{w.phone}</a></> : null}</span>
          </section>
        ))}

        {p.active ? (
          <div className="flex flex-wrap items-start gap-5">
            <section className="card flex min-w-0 flex-[999_1_560px] flex-col gap-3.5 rounded-lg p-6" aria-labelledby="obj-title">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 id="obj-title" className="font-display text-[22px] font-extrabold">Objectifs du jour</h2>
                <span className="text-[13px] text-muted">Campagne {p.active.brand} · {p.active.vehicle.model} {p.active.vehicle.plate}</span>
              </div>
              {p.todayObjectives.length === 0 && <p className="text-muted">Pas d&apos;objectif quotidien aujourd&apos;hui : roulez normalement.</p>}
              {p.todayObjectives.map((o) =>
                isReached(o) ? (
                  <div key={o.id} className="flex items-center gap-3.5 rounded-lg bg-ok-soft p-4">
                    <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-lg bg-ok text-white"><FlagIcon size={22} /></span>
                    <div className="flex flex-1 flex-col"><strong>{o.label}</strong><span className="text-[13px] text-ok">Validé par GPS · {formatObjectiveValue(o)}</span></div>
                    <span className="font-extrabold text-ok">Atteint</span>
                  </div>
                ) : (
                  <div key={o.id} className="flex flex-col gap-2.5 rounded-lg border border-line p-4">
                    <div className="flex items-center gap-3.5">
                      <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand"><FlagIcon size={22} filled={false} /></span>
                      <div className="flex flex-1 flex-col"><strong>{o.label}</strong>{o.detail && <span className="text-[13px] text-muted">{o.detail}</span>}</div>
                      <span className="font-extrabold whitespace-nowrap">{formatObjectiveValue(o)}</span>
                    </div>
                    <ProgressBar o={o} height={10} />
                  </div>
                ),
              )}
              <div className="flex flex-wrap items-center gap-2.5 rounded-lg bg-ink px-3.5 py-3 text-sm text-paper">
                <MailIcon className="shrink-0 text-paper" />
                Vous recevez ces objectifs par e-mail chaque matin à 7 h.
              </div>
            </section>

            <div className="flex min-w-0 flex-[1_1_340px] flex-col gap-5">
              <section className="flex flex-col gap-3.5 rounded-lg bg-ink p-6 text-paper">
                <span className="text-[13px] font-semibold text-line">Ce mois-ci</span>
                <span className="font-display text-[44px] leading-[44px] font-extrabold text-paper">{p.monthObjectivesDone} / {p.monthObjectivesTotal}</span>
                <span className="text-sm text-line">objectifs atteints · chacun compte pour votre bonus</span>
                <div className="flex justify-between text-sm"><span className="text-line">Cette semaine</span><span className="font-bold text-ok-bright">{p.weekDone} / {p.weekTotal}</span></div>
              </section>
              <section className="card flex flex-col gap-3 rounded-lg p-5">
                <Link href="/conduite" className="btn btn-lg btn-primary w-full font-bold" data-testid="open-driver">Ouvrir l&apos;écran de conduite</Link>
                <div className="flex flex-col gap-2 rounded-lg bg-concrete p-4">
                  <span className="text-[13px] font-semibold text-muted">Floqué aux couleurs de</span>
                  <Plate text={p.active.brand} size="md" label={`${p.active.vehicle.model} floqué ${p.active.brand}`} />
                </div>
                <div className="flex items-center justify-between gap-2">
                  <strong>{p.active.vehicle.model}{p.active.vehicle.plate ? ` · ${p.active.vehicle.plate}` : ""}</strong>
                  {activeVehicleId && <span className={`rounded-full px-2.5 py-0.5 text-[13px] font-bold ${trackState(activeVehicleId).cls}`}>{trackState(activeVehicleId).label}</span>}
                </div>
                {(p.active.vehicle.wrappedOn || p.active.vehicle.removalOn) && (
                  <span className="text-sm text-muted">
                    {p.active.vehicle.wrappedOn && `Flocage posé le ${frDay(p.active.vehicle.wrappedOn, { day: "numeric", month: "short" })}`}
                    {p.active.vehicle.removalOn && ` · Retrait prévu le ${frDay(p.active.vehicle.removalOn, { day: "numeric", month: "short" })}`}
                  </span>
                )}
                {p.active.photoDue && (
                  <div className="rounded-lg bg-brand-soft p-3 text-sm">
                    <strong>Photo de contrôle</strong> à envoyer avant le {frDay(p.active.photoDue, { day: "numeric", month: "long" })} (répondez à l&apos;e-mail du matin avec la photo).
                  </div>
                )}
              </section>
            </div>
          </div>
        ) : (
          <section className="card flex flex-col gap-2 rounded-lg p-6">
            <h2 className="font-display text-[22px] font-extrabold">Pas encore de campagne</h2>
            <p className="text-muted">Mettez votre véhicule en ligne ci-dessous. Dès qu&apos;une marque le choisit, la campagne vous est proposée ici et vos objectifs du jour apparaissent.</p>
          </section>
        )}

        <section id="vehicules" className="card flex scroll-mt-6 flex-col gap-3 rounded-lg p-6">
          <h2 className="font-display text-[22px] font-extrabold">Mes véhicules et leur suivi GPS</h2>
          {p.vehicles.length === 0 && <p className="text-muted">Aucun véhicule pour l&apos;instant : ajoutez-en un ci-dessous.</p>}
          {p.vehicles.map((v) => (
            <article key={v.id} className="flex flex-col gap-3 border-t border-line-soft pt-4 first-of-type:border-0 first-of-type:pt-0">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span><strong>{v.model}</strong>{v.plate ? ` · ${v.plate}` : ""} <span className="text-sm text-muted">({v.code})</span></span>
                <span className={`rounded-full px-2.5 py-0.5 text-[13px] font-bold ${STATUS[v.status].cls}`}>{STATUS[v.status].label}</span>
              </div>
              {v.status !== "refuse" && (
                <div className="flex flex-wrap gap-4 rounded-lg bg-concrete p-4">
                  <div className="flex min-w-0 flex-[1_1_320px] flex-col gap-2 text-sm">
                    <div className="flex flex-wrap items-center gap-2">
                      <strong className="text-base">Suivi par l&apos;application Ads Auto</strong>
                      <span className={`rounded-full px-2.5 py-0.5 text-[13px] font-bold ${trackState(v.id).cls}`} data-testid={`track-state-${v.code}`}>{trackState(v.id).label}</span>
                    </div>
                    <p>Au départ, ouvrez l&apos;écran de conduite et appuyez sur <strong>Démarrer</strong> ; <strong>Terminer</strong> à l&apos;arrivée. Le GPS du téléphone ne tourne que pendant le trajet.</p>
                    <div className="flex flex-wrap items-center gap-4">
                      <Link href="/conduite" className="btn btn-dark min-h-11 px-4">Écran de conduite</Link>
                      <span>Aujourd&apos;hui : <strong>{v.kmToday} km</strong></span>
                      {v.lastSeenAt && <span className="text-muted">Dernière position : {new Date(v.lastSeenAt).toLocaleTimeString("fr-BE", { timeZone: "Europe/Brussels", hour: "2-digit", minute: "2-digit" })}</span>}
                    </div>
                    {v.trackingMode === "boitier" ? (
                      <p className="text-muted">Boîtier GPS : en développement.</p>
                    ) : (
                      <details className="mt-1">
                        <summary className="cursor-pointer font-semibold">Option : suivi écran verrouillé avec Traccar Client</summary>
                        {v.trackingDeviceId ? (
                          <ol className="mt-2 list-decimal space-y-1 pl-5">
                            <li>Installez l&apos;app gratuite <strong>Traccar Client</strong> (App Store / Google Play).</li>
                            <li><em>Server URL</em> = <code className="rounded bg-paper px-1.5 py-0.5 select-all">{SITE_URL}/api/traccar/osmand</code> <CopyButton text={`${SITE_URL}/api/traccar/osmand`} label="Copier" doneLabel="Copié ✓" className="ml-1 text-sm font-semibold text-brand underline" /></li>
                            <li><em>Device identifier</em> = <code className="rounded bg-paper px-1.5 py-0.5 font-bold select-all">{v.trackingDeviceId}</code> <CopyButton text={v.trackingDeviceId} label="Copier" doneLabel="Copié ✓" className="ml-1 text-sm font-semibold text-brand underline" /></li>
                            <li>Précision : haute · Fréquence : 30 s. Démarrez toujours vos trajets dans l&apos;écran de conduite.</li>
                          </ol>
                        ) : (
                          <form action={enableAppTracking} className="mt-2">
                            <input type="hidden" name="vehicleId" value={v.id} />
                            <button className="btn btn-outline-dark min-h-10 px-4 text-sm">Obtenir mon identifiant Traccar</button>
                          </form>
                        )}
                      </details>
                    )}
                  </div>
                  {v.routeToday.length > 0 && (
                    <div className="min-w-0 flex-[1_1_320px]">
                      <LiveMap animate={false} height={240} zoom={13} fleet={[{ vehicleId: v.code, label: v.model, driver: `${p.firstName} ${p.lastName}`, online: v.gpsOnline, location: "", kmToday: v.kmToday, route: v.routeToday }]} />
                    </div>
                  )}
                </div>
              )}
            </article>
          ))}
        </section>

        <DocumentsSection providerId={p.id} vehicles={p.vehicles} ok={doc ? doc.slice(0, 20) : undefined} err={docErr ? docErr.slice(0, 300) : undefined} />

        <section id="paiements" className="card flex scroll-mt-6 flex-col gap-3 rounded-lg p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-display text-[22px] font-extrabold">Mes paiements</h2>
            {paidTotal > 0 && <span className="text-sm text-muted">Déjà reçu : <strong className="text-ink">{euro(paidTotal)}</strong></span>}
          </div>
          {payouts.length === 0 ? (
            <p className="text-muted">Vos paiements apparaîtront ici : chaque début de mois, Ads Auto vire le montant de votre convention pour le mois écoulé.</p>
          ) : (
            <ul className="flex flex-col">
              {payouts.map(({ p: x, brand, vehicle }) => (
                <li key={x.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-line-soft py-3 last:border-0">
                  <span><strong className="first-letter:uppercase">{frDay(x.month, { month: "long", year: "numeric" })}</strong> <span className="text-sm text-muted">· {brand} · {vehicle} · {x.days} jours</span></span>
                  <span className="flex items-center gap-3">
                    <strong className="tabular-nums">{euro(x.amountCents)}</strong>
                    <span className={`rounded-full px-2.5 py-0.5 text-[13px] font-bold ${x.status === "paye" ? "bg-ok-soft text-ok" : "bg-brand-soft text-brand"}`}>{x.status === "paye" ? "Versé" : "En préparation"}</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        {p.contracts.length > 0 && (
          <section className="card flex flex-col gap-3 rounded-lg p-6">
            <h2 className="font-display text-[22px] font-extrabold">Mes conventions</h2>
            <ul className="flex flex-col">
              {p.contracts.map((c) => (
                <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-line-soft py-3 last:border-0">
                  <span><strong>{c.brand}</strong> <span className="text-sm text-muted">· {c.reference}</span></span>
                  <span className="flex items-center gap-3">
                    {c.status === "a-signer" ? (
                      <Link href={`/contrats/${c.id}/signer`} prefetch={false} className="btn btn-primary min-h-9 px-3 text-sm font-bold">Signer</Link>
                    ) : (
                      <span className={`rounded-full px-2.5 py-0.5 text-[13px] font-bold ${c.status === "signe" ? "bg-ok-soft text-ok" : "bg-danger-soft text-danger"}`}>{c.status === "signe" ? "Signée" : "Refusée"}</span>
                    )}
                    <a href={`/contrats/${c.id}/pdf`} className="text-sm font-semibold text-brand underline">PDF</a>
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {p.pendingOffer && (
          <section id="contrats" className="flex scroll-mt-6 flex-wrap items-center justify-between gap-5 rounded-lg border-2 border-brand bg-brand-soft p-6">
            <div className="flex flex-[1_1_420px] flex-col gap-1.5">
              <span className="eyebrow text-brand">Nouvelle campagne proposée</span>
              <h2 className="font-display text-[26px] leading-[30px] font-extrabold">{p.pendingOffer.brand} · {p.pendingOffer.duration} · {p.pendingOffer.area}</h2>
              <span>Objectifs : {p.pendingOffer.objectives}.</span>
              {p.pendingOffer.monthlyAmountCents && <span className="font-bold">Rémunération : {euro(p.pendingOffer.monthlyAmountCents)} par mois</span>}
            </div>
            <form action={respondToOffer} className="flex flex-wrap gap-2.5">
              <input type="hidden" name="offerId" value={p.pendingOffer.id} />
              <button type="submit" name="decision" value="refuse" className="btn btn-lg btn-outline-dark">Refuser</button>
              <button type="submit" name="decision" value="accept" className="btn btn-lg btn-dark font-bold">Accepter et signer</button>
            </form>
            <p className="w-full text-sm">« Accepter » ouvre la convention à signer en ligne. La campagne démarre à la pose du flocage, à nos frais.</p>
          </section>
        )}

        <section id="ajouter" className="card flex scroll-mt-6 flex-col gap-5 rounded-lg p-4 sm:p-7">
          <div className="flex flex-col gap-1.5">
            <h2 className="font-display text-2xl font-extrabold">Mettre un véhicule en ligne</h2>
            <span className="text-muted">Il apparaîtra dans la galerie dès qu&apos;Ads Auto l&apos;aura vérifié (sous 48 h).</span>
          </div>
          <AddVehicleForm prefill={prefill} />
        </section>
        {user.isDemo && <span className="text-xs text-muted">Compte de démonstration : les données affichées sont des exemples.</span>}
      </main>
    </>
  );
}
