import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { LaneDash, TruckArt, VanArt } from "@/components/illustrations";
import { CheckIcon, PinIcon } from "@/components/icons";
import { getCurrentUser } from "@/lib/auth";
import { COMPANY } from "@/lib/config";
import { frDay, nf, todayBrussels } from "@/lib/format";
import { PLANS, WRAP_DELAY_DAYS, euro } from "@/lib/plans";
import { CONTACTS_PER_KM, effectiveStatus, estimateReach, getProposalByToken, proposalTotals, proposalVehicles, recordProposalView } from "@/lib/sales";
import { declineProposalAction } from "../actions";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ token: string }> }): Promise<Metadata> {
  const p = await getProposalByToken((await params).token);
  return { title: p ? `Proposition pour ${p.company}` : "Proposition", robots: { index: false, follow: false } };
}

const STEPS = [
  { t: "Vous acceptez", d: "En un clic, ici. Vous complétez la raison sociale et le signataire." },
  { t: "Vous signez en ligne", d: "Contrat électronique avec les objectifs écrits noir sur blanc." },
  { t: "Vous payez au mois", d: "Carte, Bancontact ou domiciliation. L'abonnement s'arrête seul à l'échéance." },
  { t: "Nous floquons", d: `Notre floqueur pose vos visuels sous ${WRAP_DELAY_DAYS} jours, photos à l'appui.` },
  { t: "Vous suivez chaque km", d: "Carte en direct, objectifs, et un rapport dans votre boîte mail chaque lundi." },
];

export default async function ProposalPage({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<{ reponse?: string }> }) {
  const { token } = await params;
  const { reponse } = await searchParams;
  const p = await getProposalByToken(token);
  if (!p) notFound();

  const user = await getCurrentUser();
  const isAdmin = user?.role === "admin";
  if (!isAdmin) await recordProposalView(p);

  const st = effectiveStatus(p, todayBrussels());
  const plan = PLANS[p.plan];
  const t = proposalTotals(p);
  const vehicles = await proposalVehicles(p.vehicleCodes);
  const reach = estimateReach(p.vehicleCount, vehicles.map((v) => v.kmPerWeek), p.months);
  const surface = vehicles.reduce((a, v) => a + v.surfaceM2, 0) + Math.max(0, p.vehicleCount - vehicles.length) * 8;
  const cpm = reach.contactsPerMonth ? Math.round((t.monthlyHt / reach.contactsPerMonth) * 1000) : 0;
  const open = st === "envoyee" || st === "vue" || (isAdmin && st === "brouillon");
  const firstName = p.contactName?.split(" ")[0];
  // Le message rédigé dans le back-office commence souvent par « Bonjour X, » : ne pas saluer deux fois.
  const messageHasGreeting = /^\s*(bonjour|bonsoir|hello|salut|cher|chère|madame|monsieur)\b/i.test(p.message ?? "");
  // Nom sur le camion : mots entiers, 22 caractères au plus (la taille du texte s'adapte dans VanArt).
  let vanLabel = "";
  for (const w of p.company.toUpperCase().trim().split(/\s+/)) {
    if (!vanLabel) vanLabel = w.slice(0, 22);
    else if (vanLabel.length + 1 + w.length <= 22) vanLabel += " " + w;
    else break;
  }

  return (
    <>
      <SiteHeader />
      <main>
        {isAdmin && (
          <div className="bg-signal-soft py-2 text-center text-sm font-semibold text-signal-ink">
            Aperçu Adsmove : vos visites ne sont pas comptées. <Link href="/admin/propositions" className="underline">Retour au back-office</Link>
          </div>
        )}

        {/* En-tête */}
        <section className="overflow-hidden bg-asphalt pt-14 pb-24 text-surface">
          <div className="container-page grid grid-cols-1 items-center gap-12 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
            <div className="flex min-w-0 flex-col gap-6">
              <span className="inline-flex items-center gap-2 self-start rounded-full bg-asphalt-2 px-3 py-1.5 text-[13px] font-semibold tracking-[0.04em] text-signal uppercase">
                Proposition {p.reference} · pour {p.company}
              </span>
              <h1 className="h-display text-[clamp(38px,5.4vw,72px)] leading-[0.98]" data-testid="proposal-title">{p.title}</h1>
              <p className="max-w-[560px] text-lg leading-8 text-line">
                {p.vehicleCount} véhicule{p.vehicleCount > 1 ? "s" : ""} floqué{p.vehicleCount > 1 ? "s" : ""} à vos couleurs, qui roulent chaque jour dans {p.cities.join(", ")}. Chaque kilomètre suivi par GPS, pendant {p.months} mois.
              </p>
              <ul className="flex flex-wrap gap-2.5">
                {[`${p.vehicleCount} véhicule${p.vehicleCount > 1 ? "s" : ""}`, p.cities.join(" · "), `${p.months} mois`, plan.name].map((x) => (
                  <li key={x} className="rounded-full border border-asphalt-2 bg-asphalt-2 px-3.5 py-1.5 text-sm font-semibold">{x}</li>
                ))}
              </ul>
            </div>
            <div className="flex min-w-0 flex-col gap-4 rounded-[24px] bg-asphalt-2 px-6 pt-8 pb-6">
              <VanArt wrap={{ label: vanLabel, fill: "#FFB81C", text: "#15171C" }} className="block h-auto w-full" label={`Camionnette floquée ${p.company}`} />
              <LaneDash count={4} w={48} h={6} gap={12} className="justify-center" />
              <p className="text-center text-xs text-muted-dark">Illustration : le visuel final est validé avec vous avant la pose.</p>
            </div>
          </div>
        </section>

        <div className="container-page -mt-12 grid grid-cols-1 items-start gap-8 pb-24 lg:grid-cols-[minmax(0,1fr)_380px]">
          <div className="flex min-w-0 flex-col gap-10">
            {/* Statut */}
            {(st === "acceptee" || reponse === "refusee" || st === "refusee" || st === "expiree") && (
              <div role="status" className={`rounded-[20px] p-6 ${st === "acceptee" ? "bg-route-soft text-route" : "bg-raised"} card`}>
                {st === "acceptee" && <p className="font-semibold">Proposition acceptée. {user?.role === "marque" && p.campaignId ? <Link href={`/commandes/${p.campaignId}`} className="underline">Suivre ma commande</Link> : "Connectez-vous à votre espace marque pour suivre la commande."}</p>}
                {(st === "refusee" || reponse === "refusee") && st !== "acceptee" && <p className="font-semibold">Merci pour votre réponse. Nous restons disponibles si votre besoin évolue : {COMPANY.email}.</p>}
                {st === "expiree" && <p className="font-semibold">Cette proposition n&apos;est plus valable. Écrivez-nous à <a href={`mailto:${COMPANY.email}?subject=${encodeURIComponent(`Proposition ${p.reference}`)}`} className="underline">{COMPANY.email}</a> : nous la mettons à jour.</p>}
              </div>
            )}

            {/* Mot personnel */}
            <section className="card flex flex-col gap-4 rounded-[20px] p-7" aria-label="Message">
              {!messageHasGreeting && <p className="text-lg font-semibold">{firstName ? `Bonjour ${firstName},` : "Bonjour,"}</p>}
              <p className="leading-7 whitespace-pre-line text-asphalt">
                {p.message?.trim() ||
                  `Voici notre proposition pour rendre ${p.company} visible là où vos clients vivent et circulent. Pas d'écran qu'on zappe : des véhicules réels, floqués à vos couleurs, dont chaque trajet est enregistré et rapporté.`}
              </p>
              <p className="text-sm text-muted">— L&apos;équipe {COMPANY.name} · <a href={`mailto:${COMPANY.email}`} className="underline">{COMPANY.email}</a></p>
            </section>

            {/* Chiffres */}
            <section aria-labelledby="impact-title" className="flex flex-col gap-5">
              <div className="flex flex-col gap-2">
                <span className="eyebrow text-signal-ink">Ce que vous obtenez</span>
                <h2 id="impact-title" className="h-display text-[clamp(28px,3.2vw,40px)] leading-[1.05]">Votre marque, vue tous les jours.</h2>
              </div>
              <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                {[
                  ["Km parcourus / mois", `~${nf.format(reach.kmPerMonth)}`],
                  ["Personnes exposées / mois", `~${nf.format(reach.contactsPerMonth)}`],
                  ["Surface publicitaire", `${nf.format(surface)} m²`],
                  ["Coût pour 1 000 contacts", cpm ? euro(cpm * 1) : "—"],
                ].map(([k, v], i) => (
                  <div key={k} className={`flex flex-col gap-1 rounded-2xl p-5 ${i === 1 ? "bg-signal" : "card"}`}>
                    <dt className={`text-sm ${i === 1 ? "text-asphalt/80" : "text-muted"}`}>{k}</dt>
                    <dd className="font-display text-[30px] leading-none font-black tracking-[-0.02em]">{v}</dd>
                  </div>
                ))}
              </dl>
              <p className="text-xs text-muted">
                Estimations : {vehicles.length ? "kilomètres habituels des véhicules proposés" : "450 km par semaine et par véhicule"}, et une hypothèse prudente de {CONTACTS_PER_KM} personnes exposées par km en ville. Les kilomètres réels sont mesurés par GPS et figurent dans vos rapports.
              </p>
            </section>

            {/* Véhicules */}
            {vehicles.length > 0 && (
              <section aria-labelledby="fleet-title" className="flex flex-col gap-5">
                <div className="flex flex-col gap-2">
                  <span className="eyebrow text-signal-ink">Votre flotte</span>
                  <h2 id="fleet-title" className="h-display text-[clamp(28px,3.2vw,40px)] leading-[1.05]">{vehicles.length === p.vehicleCount ? "Les véhicules sélectionnés pour vous" : `${vehicles.length} véhicules déjà repérés sur ${p.vehicleCount}`}</h2>
                </div>
                <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {vehicles.map((v, i) => (
                    <li key={v.id} className="card flex flex-col overflow-hidden">
                      <div className={`${["bg-signal-soft", "bg-route-soft", "bg-line-soft"][i % 3]} px-8 pt-5 pb-2`}>
                        {v.photoKeys[0] ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={`/media/${v.photoKeys[0]}`} alt={`${v.model}, ${v.city}`} loading="lazy" className="block aspect-[2/1] w-full rounded-lg object-cover" />
                        ) : v.kind === "truck" ? <TruckArt className="block h-auto w-full" /> : <VanArt className="block h-auto w-full" />}
                      </div>
                      <div className="flex flex-col gap-2 p-4">
                        <strong>{v.model}</strong>
                        <span className="text-sm text-muted">{v.trade ?? (v.kind === "truck" ? "Déménagement" : "Artisan")}</span>
                        <dl className="grid grid-cols-3 gap-2 border-t border-line-soft pt-2.5 text-sm">
                          <div><dt className="text-xs text-muted">Zone</dt><dd className="font-semibold">{v.city}</dd></div>
                          <div><dt className="text-xs text-muted">Km / sem.</dt><dd className="font-semibold">~{nf.format(v.kmPerWeek)}</dd></div>
                          <div><dt className="text-xs text-muted">Surface</dt><dd className="font-semibold">{v.surfaceM2} m²</dd></div>
                        </dl>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {/* Inclus */}
            <section aria-labelledby="included-title" className="card flex flex-col gap-5 rounded-[20px] p-7">
              <h2 id="included-title" className="font-display text-2xl font-extrabold">Inclus dans la formule {plan.name}</h2>
              <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {[...plan.features, `${p.wrap} : conception validée avec vous, pose et retrait`, "Rémunération et suivi des chauffeurs gérés par Adsmove"].map((f) => (
                  <li key={f} className="flex gap-2.5"><CheckIcon className="mt-0.5 shrink-0 text-route" />{f}</li>
                ))}
              </ul>
              <p className="flex items-center gap-2 text-sm text-muted"><PinIcon /> Zones : {p.cities.join(", ")}</p>
            </section>

            {/* Étapes */}
            <section aria-labelledby="steps-title" className="flex flex-col gap-5">
              <h2 id="steps-title" className="h-display text-[clamp(28px,3.2vw,40px)] leading-[1.05]">Et ensuite ?</h2>
              <ol className="grid grid-cols-1 gap-3 md:grid-cols-5">
                {STEPS.map((s, i) => (
                  <li key={s.t} className="flex flex-col gap-2 rounded-2xl border border-line bg-raised p-4">
                    <span className="inline-flex size-9 items-center justify-center rounded-xl bg-asphalt font-display font-black text-signal">{i + 1}</span>
                    <strong>{s.t}</strong>
                    <span className="text-sm text-muted">{s.d}</span>
                  </li>
                ))}
              </ol>
            </section>
          </div>

          {/* Prix et décision */}
          <aside className="flex flex-col gap-4 lg:sticky lg:top-6" aria-label="Prix et réponse">
            <div className="flex flex-col gap-4 rounded-[24px] border border-line bg-raised p-6 shadow-[0_24px_60px_-30px_rgba(21,23,28,0.35)]">
              <span className="eyebrow text-muted">Votre investissement</span>
              <div className="flex flex-col">
                <span className="font-display text-[46px] leading-none font-black tracking-[-0.03em]" data-testid="proposal-monthly">{euro(t.monthlyHt)}</span>
                <span className="text-sm text-muted">HTVA par mois · {euro(t.monthlyTtc)} TVAC</span>
              </div>
              <dl className="flex flex-col gap-2 border-y border-line-soft py-4 text-sm">
                <div className="flex justify-between gap-3"><dt className="text-muted">Par véhicule / mois</dt><dd className="font-semibold">{t.discountPct > 0 && <s className="mr-1.5 font-normal text-muted">{euro(plan.monthlyPriceCents)}</s>}{euro(p.monthlyPriceCents)}</dd></div>
                <div className="flex justify-between gap-3"><dt className="text-muted">Véhicules</dt><dd className="font-semibold">{p.vehicleCount}</dd></div>
                <div className="flex justify-between gap-3"><dt className="text-muted">Durée</dt><dd className="font-semibold">{p.months} mois</dd></div>
                <div className="flex justify-between gap-3"><dt className="text-muted">Total sur la durée</dt><dd className="font-semibold">{euro(t.totalHt)} HTVA</dd></div>
              </dl>
              {t.discountPct > 0 && <p className="rounded-xl bg-signal-soft px-3 py-2 text-sm font-semibold text-signal-ink">Remise de {t.discountPct} % incluse</p>}
              {open ? (
                <>
                  <Link href={`/proposition/${p.token}/accepter`} prefetch={false} className="btn btn-lg btn-signal font-bold" data-testid="proposal-accept">Accepter la proposition</Link>
                  <p className="text-center text-xs text-muted">Valable jusqu&apos;au {frDay(p.validUntil, { day: "numeric", month: "long", year: "numeric" })}. Vous signez à l&apos;étape suivante.</p>
                  <details className="text-sm">
                    <summary className="cursor-pointer text-center text-muted underline">Ce n&apos;est pas pour nous</summary>
                    <form action={declineProposalAction} className="mt-3 flex flex-col gap-2">
                      <input type="hidden" name="token" value={p.token} />
                      <label className="label">Pouvez-vous nous dire pourquoi ? (facultatif)
                        <select name="reason" className="field" defaultValue="">
                          <option value="">—</option>
                          <option>Budget trop élevé</option>
                          <option>Pas le bon moment</option>
                          <option>Zones ou véhicules ne conviennent pas</option>
                          <option>Nous avons choisi une autre solution</option>
                          <option>Autre</option>
                        </select>
                      </label>
                      <button className="btn btn-outline-dark" data-testid="proposal-decline" disabled={isAdmin}>Décliner</button>
                    </form>
                  </details>
                </>
              ) : null}
            </div>
            <div className="flex flex-col gap-1 rounded-2xl bg-asphalt p-5 text-sm text-line">
              <strong className="text-surface">Une question avant de décider ?</strong>
              <a href={`mailto:${COMPANY.email}?subject=${encodeURIComponent(`Proposition ${p.reference}`)}`} className="font-semibold text-signal underline">{COMPANY.email}</a>
              <span>Réponse le jour même, du lundi au vendredi.</span>
            </div>
          </aside>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
