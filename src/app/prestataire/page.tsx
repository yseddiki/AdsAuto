import type { Metadata } from "next";
import Link from "next/link";
import { DemoBanner, Logo } from "@/components/site-chrome";
import { FlagIcon, MailIcon, PlusIcon } from "@/components/icons";
import { LogoutButton } from "@/components/logout";
import { ProgressBar } from "@/components/objective-status";
import { requireRole } from "@/lib/auth";
import { getProviderView } from "@/lib/data";
import { formatObjectiveValue, frDay, isReached } from "@/lib/format";
import type { VehicleStatus } from "@/lib/types";
import { respondToOffer } from "../actions";
import { AddVehicleForm } from "./add-vehicle-form";

export const metadata: Metadata = { title: "Espace prestataire" };
export const dynamic = "force-dynamic";

const STATUS: Record<VehicleStatus, { label: string; cls: string }> = {
  "en-verification": { label: "En vérification", cls: "bg-concrete text-muted" },
  disponible: { label: "En ligne", cls: "bg-ok-soft text-ok" },
  "en-campagne": { label: "En campagne", cls: "bg-band-soft text-band" },
  bientot: { label: "Bientôt libre", cls: "bg-concrete text-muted" },
  refuse: { label: "Refusé", cls: "bg-danger-soft text-danger" },
};

export default async function ProviderSpace() {
  const user = await requireRole("prestataire", "/prestataire");
  const p = user.providerId ? await getProviderView(user.providerId) : null;
  if (!p) return null;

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
          <Logo width={120} />
          <nav aria-label="Espace prestataire" className="flex flex-wrap gap-1.5 text-[15px] font-semibold">
            <Link href="#" aria-current="page" className="inline-flex min-h-10 items-center rounded-[4px] bg-ink px-3.5 text-paper">Aujourd&apos;hui</Link>
            <Link href="#vehicules" className="inline-flex min-h-10 items-center rounded-[4px] px-3.5 hover:bg-concrete">Mes véhicules</Link>
            <Link href="#contrats" className="inline-flex min-h-10 items-center rounded-[4px] px-3.5 hover:bg-concrete">Campagnes</Link>
          </nav>
          <div className="flex items-center gap-3">
            <span className="inline-flex size-10 items-center justify-center rounded-[4px] bg-brand font-bold text-paper">{p.firstName[0]}{p.lastName[0]}</span>
            <span className="font-semibold">{p.firstName} {p.lastName}</span>
            <LogoutButton className="text-sm text-muted underline hover:text-ink" />
          </div>
        </div>
      </header>

      <main className="container-page flex flex-col gap-6 pt-8 pb-16 text-[15px] leading-[22px]">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-col gap-1.5">
            <span className="text-sm text-muted first-letter:uppercase">{today}</span>
            <h1 className="h-display text-[clamp(32px,3.6vw,46px)]">{title}</h1>
          </div>
          <Link href="#ajouter" className="btn btn-primary min-h-12"><PlusIcon />Ajouter un véhicule</Link>
        </div>

        {p.active ? (
          <div className="flex flex-wrap items-start gap-5">
            <section className="card flex min-w-0 flex-[999_1_560px] flex-col gap-3.5 p-6" aria-labelledby="obj-title">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 id="obj-title" className="font-display text-2xl font-bold">Objectifs du jour</h2>
                <span className="text-[14px] text-muted">Campagne {p.active.brand}, {p.active.vehicle.model} {p.active.vehicle.plate}</span>
              </div>
              {p.todayObjectives.length === 0 && <p className="text-muted">Pas d&apos;objectif quotidien aujourd&apos;hui : roulez normalement.</p>}
              {p.todayObjectives.map((o) =>
                isReached(o) ? (
                  <div key={o.id} className="flex items-center gap-3.5 rounded-[4px] bg-ok-soft p-4">
                    <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-[4px] bg-ok text-paper"><FlagIcon size={22} /></span>
                    <div className="flex flex-1 flex-col"><strong>{o.label}</strong><span className="text-[14px] text-ok">Validé par GPS, {formatObjectiveValue(o)}</span></div>
                    <span className="font-bold text-ok">Atteint</span>
                  </div>
                ) : (
                  <div key={o.id} className="flex flex-col gap-2.5 rounded-[4px] border border-line p-4">
                    <div className="flex items-center gap-3.5">
                      <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-[4px] bg-concrete text-ink"><FlagIcon size={22} filled={false} /></span>
                      <div className="flex flex-1 flex-col"><strong>{o.label}</strong>{o.detail && <span className="text-[13px] text-muted">{o.detail}</span>}</div>
                      <span className="font-bold whitespace-nowrap tabular-nums">{formatObjectiveValue(o)}</span>
                    </div>
                    <ProgressBar o={o} height={10} />
                  </div>
                ),
              )}
              <div className="flex flex-wrap items-center gap-2.5 rounded-[4px] bg-concrete px-3.5 py-3 text-sm text-ink">
                <MailIcon className="shrink-0" />
                Vous recevez ces objectifs par e-mail chaque matin à 7 h.
              </div>
            </section>

            <div className="flex min-w-0 flex-[1_1_340px] flex-col gap-5">
              <section className="flex flex-col gap-3.5 rounded-[8px] bg-ink p-6 text-paper">
                <span className="text-[13px] font-semibold text-line">Ce mois-ci</span>
                <span className="font-display text-[48px] leading-[44px] font-bold tabular-nums">{p.monthObjectivesDone} / {p.monthObjectivesTotal}</span>
                <span className="text-sm text-line">objectifs atteints, chacun compte pour votre bonus</span>
                <div className="flex justify-between text-sm"><span className="text-line">Cette semaine</span><span className="font-bold tabular-nums">{p.weekDone} / {p.weekTotal}</span></div>
              </section>
              <section className="card flex flex-col gap-3 p-5">
                <span className="text-[14px] text-muted">Véhicule floqué {p.active.brand}</span>
                <div className="flex items-center justify-between gap-2">
                  <strong>{p.active.vehicle.model}{p.active.vehicle.plate ? `, ${p.active.vehicle.plate}` : ""}</strong>
                  <span className={`tag ${p.active.vehicle.gpsOnline ? "bg-ok-soft text-ok" : "bg-danger-soft text-danger"}`}>{p.active.vehicle.gpsOnline ? "GPS connecté" : "GPS hors ligne"}</span>
                </div>
                {(p.active.vehicle.wrappedOn || p.active.vehicle.removalOn) && (
                  <span className="text-sm text-muted">
                    {p.active.vehicle.wrappedOn && `Flocage posé le ${frDay(p.active.vehicle.wrappedOn, { day: "numeric", month: "short" })}`}
                    {p.active.vehicle.removalOn && `${p.active.vehicle.wrappedOn ? ", r" : "R"}etrait prévu le ${frDay(p.active.vehicle.removalOn, { day: "numeric", month: "short" })}`}
                  </span>
                )}
                {p.active.photoDue && (
                  <div className="rounded-[4px] bg-concrete p-3 text-sm">
                    <strong>Photo de contrôle</strong> à envoyer avant le {frDay(p.active.photoDue, { day: "numeric", month: "long" })} (répondez à l&apos;e-mail du matin avec la photo).
                  </div>
                )}
              </section>
            </div>
          </div>
        ) : (
          <section className="card flex flex-col gap-2 p-6">
            <h2 className="font-display text-2xl font-bold">Pas encore de campagne</h2>
            <p className="text-muted">Mettez votre véhicule en ligne ci-dessous. Dès qu&apos;une marque le choisit, la campagne vous est proposée ici et vos objectifs du jour apparaissent.</p>
          </section>
        )}

        <section id="vehicules" className="card flex scroll-mt-6 flex-col gap-3 p-6">
          <h2 className="font-display text-2xl font-bold">Mes véhicules</h2>
          {p.vehicles.length === 0 ? (
            <p className="text-muted">Aucun véhicule pour l&apos;instant.</p>
          ) : (
            <ul className="flex flex-col">
              {p.vehicles.map((v) => (
                <li key={v.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-line py-3 last:border-0">
                  <span><strong>{v.model}</strong>{v.plate ? `, ${v.plate}` : ""} <span className="text-sm text-muted">({v.code})</span></span>
                  <span className={`tag ${STATUS[v.status].cls}`}>{STATUS[v.status].label}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        {p.pendingOffer && (
          <section id="contrats" className="flex scroll-mt-6 flex-wrap items-center justify-between gap-5 rounded-[8px] border border-t-4 border-line border-t-brand bg-paper p-6">
            <div className="flex flex-[1_1_420px] flex-col gap-1.5">
              <h2 className="font-display text-[28px] leading-[30px] font-bold">Nouvelle campagne proposée : {p.pendingOffer.brand}</h2>
              <span className="text-muted">{p.pendingOffer.duration}, {p.pendingOffer.area}</span>
              <span>Objectifs : {p.pendingOffer.objectives}.</span>
            </div>
            <form action={respondToOffer} className="flex flex-wrap gap-2.5">
              <input type="hidden" name="offerId" value={p.pendingOffer.id} />
              <button type="submit" name="decision" value="refuse" className="btn btn-lg btn-outline-dark">Refuser</button>
              <button type="submit" name="decision" value="accept" className="btn btn-lg btn-primary">Accepter</button>
            </form>
            <p className="w-full text-sm text-muted">Après acceptation, le contrat avec les objectifs vous est envoyé pour signature électronique.</p>
          </section>
        )}

        <section id="ajouter" className="card flex scroll-mt-6 flex-col gap-5 p-6 sm:p-7">
          <div className="flex flex-col gap-1.5">
            <h2 className="font-display text-[28px] font-bold">Mettre un véhicule en ligne</h2>
            <span className="text-muted">Il apparaîtra dans la galerie dès qu&apos;Ads Auto l&apos;aura vérifié (sous 48 h).</span>
          </div>
          <AddVehicleForm />
        </section>
        {user.isDemo && <span className="text-xs text-muted">Compte de démonstration : les données affichées sont des exemples.</span>}
      </main>
    </>
  );
}
