import type { Metadata } from "next";
import Link from "next/link";
import { DemoBanner, Logo } from "@/components/site-chrome";
import { VanArt } from "@/components/illustrations";
import { FlagIcon, MailIcon, PlusIcon } from "@/components/icons";
import { ProgressBar } from "@/components/objective-status";
import { campaign, formatObjectiveValue, isReached, provider as p } from "@/lib/mock";
import { AddVehicleForm } from "./add-vehicle-form";

export const metadata: Metadata = { title: "Espace prestataire" };
export const dynamic = "force-dynamic";

const fmt = (iso: string) => new Date(iso).toLocaleDateString("fr-BE", { day: "numeric", month: "short" });

export default function ProviderSpace() {
  const left = p.todayObjectives.filter((o) => !isReached(o)).length;
  const today = new Date().toLocaleDateString("fr-BE", { weekday: "long", day: "numeric", month: "long" });

  return (
    <>
      <DemoBanner />
      <header className="border-b border-line bg-raised">
        <div className="container-page flex flex-wrap items-center justify-between gap-4 py-3">
          <Logo dark={false} size={24} />
          <nav aria-label="Espace prestataire" className="flex flex-wrap gap-1.5 text-[15px] font-semibold">
            <Link href="#" aria-current="page" className="inline-flex min-h-10 items-center rounded-full bg-asphalt px-3.5 text-surface">Aujourd&apos;hui</Link>
            <Link href="#vehicule" className="inline-flex min-h-10 items-center rounded-full px-3.5 hover:bg-line-soft">Mon véhicule</Link>
            <Link href="#gains" className="inline-flex min-h-10 items-center rounded-full px-3.5 hover:bg-line-soft">Mes gains</Link>
            <Link href="#contrats" className="inline-flex min-h-10 items-center rounded-full px-3.5 hover:bg-line-soft">Contrats</Link>
          </nav>
          <div className="flex items-center gap-2.5">
            <span className="inline-flex size-10 items-center justify-center rounded-full bg-signal font-extrabold">{p.firstName[0]}{p.lastName[0]}</span>
            <span className="font-semibold">{p.firstName} {p.lastName}</span>
          </div>
        </div>
      </header>

      <main className="container-page flex flex-col gap-6 pt-8 pb-16 text-[15px] leading-[22px]">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-col gap-1.5">
            <span className="text-sm text-muted first-letter:uppercase">{today}</span>
            <h1 className="h-display text-[clamp(30px,3.4vw,42px)] leading-[1.05]">
              Bonjour {p.firstName}, {left > 0 ? `il vous reste ${left} objectif${left > 1 ? "s" : ""} aujourd'hui.` : "tous vos objectifs sont au vert."}
            </h1>
          </div>
          <Link href="#ajouter" className="btn btn-signal min-h-12 font-bold"><PlusIcon />Ajouter un véhicule</Link>
        </div>

        <div className="flex flex-wrap items-start gap-5">
          <section className="card flex min-w-0 flex-[999_1_560px] flex-col gap-3.5 rounded-[20px] p-6" aria-labelledby="obj-title">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 id="obj-title" className="font-display text-[22px] font-extrabold">Objectifs du jour</h2>
              <span className="text-[13px] text-muted">Campagne {campaign.brand} · {p.vehicle.model} {p.vehicle.plate}</span>
            </div>
            {p.todayObjectives.map((o) =>
              isReached(o) ? (
                <div key={o.id} className="flex items-center gap-3.5 rounded-[14px] bg-route-soft p-4">
                  <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl bg-route text-white"><FlagIcon size={22} /></span>
                  <div className="flex flex-1 flex-col"><strong>{o.label}</strong><span className="text-[13px] text-route">Validé par GPS · {formatObjectiveValue(o)}</span></div>
                  <span className="font-extrabold text-route">Atteint</span>
                </div>
              ) : (
                <div key={o.id} className="flex flex-col gap-2.5 rounded-[14px] border border-line p-4">
                  <div className="flex items-center gap-3.5">
                    <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl bg-signal-soft text-signal-ink"><FlagIcon size={22} filled={false} /></span>
                    <div className="flex flex-1 flex-col"><strong>{o.label}</strong><span className="text-[13px] text-muted">{o.detail}</span></div>
                    <span className="font-extrabold whitespace-nowrap">{formatObjectiveValue(o)}</span>
                  </div>
                  <ProgressBar o={o} height={10} />
                </div>
              ),
            )}
            <div className="flex flex-wrap items-center gap-2.5 rounded-xl bg-asphalt px-3.5 py-3 text-sm text-surface">
              <MailIcon className="shrink-0 text-signal" />
              Vous recevez ces objectifs par e-mail chaque matin à 7 h.
              <Link href="/apercu-emails/prestataire" className="font-semibold text-signal hover:underline">Voir l&apos;e-mail</Link>
            </div>
          </section>

          <div className="flex min-w-0 flex-[1_1_340px] flex-col gap-5">
            <section id="gains" className="flex scroll-mt-6 flex-col gap-3.5 rounded-[20px] bg-asphalt p-6 text-surface">
              <span className="text-[13px] font-semibold text-line">Ce mois-ci</span>
              <span className="font-display text-[44px] leading-[44px] font-black text-signal">{p.monthObjectivesDone} / {p.monthObjectivesTotal}</span>
              <span className="text-sm text-line">objectifs atteints — chacun compte pour votre bonus</span>
              <div className="flex flex-col gap-2 text-sm">
                <div className="flex justify-between"><span className="text-line">Forfait véhicule</span><span>selon contrat</span></div>
                <div className="flex justify-between"><span className="text-line">Bonus objectifs</span><span className="font-bold text-route-bright">en cours</span></div>
                <div className="flex justify-between"><span className="text-line">Prochain paiement</span><span>le {p.nextPayment}</span></div>
              </div>
            </section>

            <section id="vehicule" className="card flex scroll-mt-6 flex-col gap-3 rounded-[20px] p-5">
              <div className="rounded-xl bg-signal-soft px-6 pt-4 pb-1.5">
                <VanArt wrap={{ label: campaign.brand.toUpperCase(), fill: "#0B6E4F", text: "#FFFFFF" }} className="block h-auto w-full" label={`${p.vehicle.model} floqué ${campaign.brand}`} />
              </div>
              <div className="flex items-center justify-between gap-2"><strong>{p.vehicle.model} · {p.vehicle.plate}</strong><span className="rounded-full bg-route-soft px-2.5 py-0.5 text-[13px] font-bold text-route">GPS connecté</span></div>
              <span className="text-sm text-muted">Flocage posé le {fmt(p.vehicle.wrappedOn)} · Retrait prévu le {fmt(p.vehicle.removalOn)}</span>
              <div className="flex items-center justify-between gap-2.5 rounded-xl bg-signal-soft p-3 text-sm">
                <span><strong>Photo de contrôle</strong> à envoyer avant le {p.photoDue}.</span>
                <button type="button" className="btn btn-dark min-h-10 px-3.5">Envoyer</button>
              </div>
            </section>
          </div>
        </div>

        <section id="contrats" className="flex scroll-mt-6 flex-wrap items-center justify-between gap-5 rounded-[20px] bg-signal p-6">
          <div className="flex flex-[1_1_420px] flex-col gap-1.5">
            <span className="eyebrow">Nouvelle campagne proposée</span>
            <h2 className="font-display text-[26px] leading-[30px] font-black">{p.pendingOffer.brand} · {p.pendingOffer.duration} · {p.pendingOffer.area}</h2>
            <span>Objectifs : {p.pendingOffer.objectives}.</span>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <button type="button" className="btn btn-lg btn-outline-dark">Refuser</button>
            <button type="button" className="btn btn-lg btn-dark font-bold" title="Signature électronique DocuSign : branchée à l'étape suivante">Lire et signer le contrat</button>
          </div>
        </section>

        <section id="ajouter" className="card flex scroll-mt-6 flex-col gap-5 rounded-[20px] p-7">
          <div className="flex flex-col gap-1.5">
            <h2 className="font-display text-2xl font-extrabold">Mettre un véhicule en ligne</h2>
            <span className="text-muted">Il apparaîtra dans la galerie dès qu&apos;Adsmove l&apos;aura vérifié (sous 48 h).</span>
          </div>
          <AddVehicleForm />
        </section>
      </main>
    </>
  );
}
