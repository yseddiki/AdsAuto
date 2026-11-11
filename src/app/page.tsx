import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { CheckIcon, FlagIcon } from "@/components/icons";
import { VehicleCard } from "@/components/vehicle-card";
import { LiveMap } from "@/components/live-map";
import { Odometer } from "@/components/odometer";
import { formatObjectiveValue, isReached, nf, objectiveProgress } from "@/lib/format";
import { showcase } from "@/lib/showcase";
import { listPublicVehicles } from "@/lib/data";
import { PLAN_IN_DEVELOPMENT, PLAN_LIST, euro } from "@/lib/plans";
import { COMPANY, SITE_URL, vatTerms } from "@/lib/config";

const STEPS = [
  { n: "01", title: "Devis en 2 minutes", text: "Vous choisissez vos communes, le nombre de véhicules et la durée. Réponse sous 24 h." },
  { n: "02", title: "Contrat signé en ligne", text: "Les objectifs sont écrits noir sur blanc : zones, trajets, kilomètres. Signature électronique, sans papier." },
  { n: "03", title: "Flocage et GPS posés", text: "Nous floquons votre visuel et activons le suivi GPS par l'application du chauffeur. Photo de contrôle à l'appui." },
  { n: "04", title: "Objectifs suivis en direct", text: "Tableau de bord en temps réel et rapport automatique dans votre boîte mail chaque lundi matin." },
];

const COMPARE: [string, string, string, string][] = [
  ["Visible dans la rue, en mouvement", "Oui", "Un seul endroit", "Non"],
  ["Preuve GPS de chaque kilomètre", "Oui, en temps réel", "Non", "Clics, pas la rue"],
  ["Objectifs écrits dans le contrat", "Zones, trajets A à B, km", "Non", "Budget seulement"],
  ["Ciblage commune par commune", "Oui", "Limité", "Oui"],
  ["Rapport automatique chaque lundi", "Oui, par e-mail", "Non", "À configurer"],
];

const PROVIDER_BENEFITS = [
  "Un revenu chaque mois pour chaque véhicule floqué",
  "Flocage, GPS et retrait à nos frais",
  "Vos objectifs du jour reçus par e-mail chaque matin",
  "Un bonus quand tous les objectifs passent au vert",
];

export const dynamic = "force-dynamic";

/** Données structurées Organization (schema.org). Les valeurs encore à compléter (entre crochets) sont omises. */
function organizationJsonLd() {
  const known = (v: string) => (v && !v.startsWith("[") ? v : undefined);
  const url = SITE_URL.replace(/\/$/, "");
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: COMPANY.name,
    url,
    logo: `${url}/brand/adsauto-mark.svg`,
    email: COMPANY.email,
    slogan: "La pub qui roule. Chaque kilomètre prouvé.",
    description:
      "Publicité mobile en Belgique : camionnettes d'artisans et camions de déménagement floqués, suivi GPS de chaque kilomètre et rapport hebdomadaire.",
    areaServed: { "@type": "Country", name: "Belgique" },
    address: known(COMPANY.address) ? { "@type": "PostalAddress", streetAddress: COMPANY.address, addressCountry: "BE" } : undefined,
    vatID: known(COMPANY.vat),
    contactPoint: { "@type": "ContactPoint", contactType: "customer service", email: COMPANY.email, availableLanguage: "fr" },
  };
}

export default async function Home() {
  const vehicles = await listPublicVehicles();
  const preview = vehicles.filter((v) => v.status === "disponible").slice(0, 3);
  const available = vehicles.length;
  const vat = vatTerms();
  const campaign = showcase;
  const reached = campaign.objectives.filter(isReached).length;

  return (
    <>
      <SiteHeader />
      <main>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd()).replace(/</g, "\\u003c") }} />
        {/* En-tête de page : promesse à gauche, compteur kilométrique à droite */}
        <section className="border-b border-line">
          <div className="container-page grid items-end gap-x-16 gap-y-12 pt-14 pb-16 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:pt-20 lg:pb-24">
            <div className="flex min-w-0 flex-col gap-7">
              <h1 className="h-display text-[clamp(46px,6.6vw,96px)]">Votre marque sur les camionnettes qui roulent déjà dans votre ville.</h1>
              <p className="max-w-[34em] text-lg leading-[1.55] text-muted">
                Un GPS sur chaque véhicule, des objectifs écrits dans le contrat, un rapport dans votre boîte mail chaque lundi.
              </p>
              <div className="flex flex-wrap gap-3">
                <Link href="/devis" className="btn btn-lg btn-primary">Demander un devis</Link>
                <Link href="/proprietaires" className="btn btn-lg btn-outline-dark" data-testid="home-hero-owners">J&apos;ai un véhicule</Link>
              </div>
            </div>

            <div className="flex min-w-0 flex-col gap-4">
              <Odometer value={campaign.kmThisWeek} label={`${nf.format(campaign.kmThisWeek)} kilomètres prouvés cette semaine`} />
              <p className="text-[15px] text-muted">km prouvés cette semaine, exemple de campagne Brasserie Nova</p>
              <dl className="grid grid-cols-2 border-t border-ink">
                <div className="flex flex-col gap-0.5 border-r border-line pt-3 pr-4">
                  <dt className="text-[15px] text-muted">Communes couvertes</dt>
                  <dd className="font-display text-4xl font-bold tabular-nums">{campaign.communesCovered}</dd>
                </div>
                <div className="flex flex-col gap-0.5 pt-3 pl-4">
                  <dt className="text-[15px] text-muted">Objectifs atteints</dt>
                  <dd className="font-display text-4xl font-bold tabular-nums">
                    {reached}/{campaign.objectives.length}
                  </dd>
                </div>
              </dl>
            </div>
          </div>
        </section>

        {/* Suivi GPS : la vraie carte et les objectifs du contrat */}
        <section id="tracking" className="scroll-mt-6 bg-ink py-16 text-paper lg:py-24">
          <div className="container-page flex flex-col gap-10">
            <div className="flex max-w-[820px] flex-col gap-4">
              <h2 className="h-display text-[clamp(34px,4.4vw,56px)]">Des objectifs écrits au contrat, validés par le GPS.</h2>
              <p className="max-w-[38em] text-lg text-line">
                Passer par telle commune, faire tel trajet, rouler tant de kilomètres : chaque objectif est vérifié automatiquement à partir des positions GPS.
              </p>
            </div>
            <div className="grid gap-10 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
              <div className="min-w-0">
                <LiveMap fleet={campaign.fleet} zones={campaign.zones} height={420} animate={false} />
                <p className="mt-2 text-[13px] text-muted-dark">Exemple de campagne : trajets fictifs à Bruxelles</p>
              </div>
              <div className="flex min-w-0 flex-col gap-6">
                <ul className="flex flex-col border-b border-ink-line">
                  {campaign.objectives.map((o) => (
                    <li key={o.id} className="flex items-center justify-between gap-4 border-t border-ink-line py-4">
                      <span>{o.label}</span>
                      {isReached(o) ? (
                        <span className="tag bg-ok text-paper">Atteint</span>
                      ) : (
                        <span className="shrink-0 font-semibold whitespace-nowrap tabular-nums">{formatObjectiveValue(o)}</span>
                      )}
                    </li>
                  ))}
                </ul>
                <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
                  <Link href="/demo" className="btn btn-outline-light">Voir le tableau de bord</Link>
                  <Link href="/demo#rapport" className="font-semibold text-paper underline underline-offset-2 hover:text-line">Voir un exemple de rapport</Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Marques */}
        <section id="marques" className="scroll-mt-6 py-16 lg:py-24">
          <div className="container-page flex flex-col gap-14">
            <div className="grid gap-x-16 gap-y-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
              <h2 className="h-display text-[clamp(34px,4.4vw,56px)]">De la demande de devis aux kilomètres prouvés, en 4 étapes.</h2>
              <ol className="flex flex-col border-b border-line">
                {STEPS.map((s) => (
                  <li key={s.n} className="grid grid-cols-[56px_minmax(0,1fr)] gap-x-4 gap-y-1 border-t border-line py-5 sm:grid-cols-[72px_minmax(0,0.8fr)_minmax(0,1.2fr)] sm:gap-x-6">
                    <span className="font-display text-3xl leading-none font-bold text-brand tabular-nums">{s.n}</span>
                    <h3 className="font-display text-2xl leading-tight font-bold">{s.title}</h3>
                    <p className="col-start-2 text-muted sm:col-start-3 sm:row-start-1">{s.text}</p>
                  </li>
                ))}
              </ol>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] border-collapse text-[16px]">
                <caption className="pb-4 text-left font-display text-2xl font-bold">Ads Auto, affichage fixe ou pub en ligne</caption>
                <thead>
                  <tr className="text-left">
                    <th scope="col" className="border-b border-ink py-4 pr-6 font-semibold text-muted">Ce que vous obtenez</th>
                    <th scope="col" className="border-t-4 border-b border-t-brand border-b-ink px-6 py-4 font-display text-xl font-bold text-brand">Ads Auto</th>
                    <th scope="col" className="border-b border-ink px-6 py-4 font-semibold">Affichage fixe</th>
                    <th scope="col" className="border-b border-ink px-6 py-4 font-semibold">Pub en ligne</th>
                  </tr>
                </thead>
                <tbody>
                  {COMPARE.map(([row, a, b, c]) => (
                    <tr key={row} className="border-b border-line">
                      <th scope="row" className="py-4 pr-6 text-left font-medium">{row}</th>
                      <td className="px-6 py-4 font-semibold text-brand">{a}</td>
                      <td className="px-6 py-4 text-muted">{b}</td>
                      <td className="px-6 py-4 text-muted">{c}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* Formules */}
        <section id="formules" className="scroll-mt-6 border-t border-line py-16 lg:py-24">
          <div className="container-page flex flex-col gap-10">
            <div className="flex max-w-[760px] flex-col gap-4">
              <h2 className="h-display text-[clamp(34px,4.4vw,56px)]">Un prix par véhicule et par mois. Tout est inclus.</h2>
              <p className="text-lg text-muted">Conception, impression, pose et retrait du flocage, suivi GPS et rapports. Contrat signé en ligne, paiement mensuel.</p>
            </div>
            <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,320px),1fr))] gap-5">
              {PLAN_LIST.map((p) => {
                // Formule vendue : carte encre, mise en avant. Formule pas encore vendue (Pro GPS, boîtier) : visible, « En développement », sans prix ni commande.
                const live = p.available;
                return (
                  <div key={p.id} className={`flex flex-col gap-5 rounded-lg p-7 ${live ? "bg-ink text-paper" : "border-2 border-dashed border-line bg-concrete"}`} data-testid={`plan-card-${p.id}`}>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex flex-col gap-1">
                        <h3 className={`font-display text-3xl font-extrabold ${live ? "" : "text-muted"}`}>{p.name}</h3>
                        <span className={live ? "text-line" : "text-muted"}>{p.tagline}</span>
                      </div>
                      {!live && <span className="tag bg-band-soft text-band">{PLAN_IN_DEVELOPMENT}</span>}
                    </div>
                    {live ? (
                      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1 border-t border-ink-line pt-4">
                        <span className="font-display text-5xl font-extrabold tabular-nums">{euro(p.monthlyPriceCents)}</span>
                        <span className="text-line">{vat.excl ? `${vat.excl} / ` : ""}véhicule / mois</span>
                        {vat.notice && <span className="w-full text-xs text-line">{vat.notice}</span>}
                      </div>
                    ) : (
                      <p className="border-t border-line pt-4 text-muted">Pas encore disponible. Aujourd&apos;hui, le suivi se fait par l&apos;application du chauffeur.</p>
                    )}
                    <ul className={`flex flex-col gap-2.5 ${live ? "" : "text-muted"}`}>
                      {p.features.map((f) => (
                        <li key={f} className="flex gap-2.5">
                          <CheckIcon className={`mt-0.5 shrink-0 ${live ? "text-paper" : "text-muted"}`} />
                          {f}
                        </li>
                      ))}
                    </ul>
                    {live ? (
                      <Link href={`/commander?formule=${p.id}`} prefetch={false} className="btn btn-lg btn-primary mt-auto">
                        Commander {p.name}
                      </Link>
                    ) : (
                      <Link href="/devis" prefetch={false} className="btn btn-lg btn-outline-dark mt-auto">
                        Être prévenu
                      </Link>
                    )}
                  </div>
                );
              })}
            </div>
            <p className="text-[15px] text-muted">
              Besoin d&apos;une flotte nationale ou de plus de 20 véhicules ? <Link href="/devis" className="link">Demandez un devis sur mesure</Link>.
            </p>
          </div>
        </section>

        {/* Véhicules disponibles */}
        <section className="border-t border-line py-16 lg:py-24">
          <div className="container-page flex flex-col gap-10">
            <div className="flex flex-wrap items-end justify-between gap-6">
              <div className="flex max-w-[720px] flex-col gap-4">
                <h2 className="h-display text-[clamp(34px,4.4vw,56px)]">Des véhicules prêts à porter votre marque.</h2>
                <p className="text-lg text-muted">
                  Des camionnettes d&apos;artisans qui repassent chaque jour dans les mêmes communes, et des camions de déménagement jusqu&apos;à 20 m² qui
                  traversent le pays.
                </p>
              </div>
              <Link href="/vehicules" className="btn btn-outline-dark">{available > 1 ? `Voir les ${available} véhicules` : "Voir les véhicules"}</Link>
            </div>
            <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,290px),1fr))] gap-5">
              {preview.map((v) => (
                <VehicleCard key={v.id} v={v} />
              ))}
            </div>
          </div>
        </section>

        {/* Prestataires */}
        <section id="prestataires" className="scroll-mt-6 bg-concrete py-16 lg:py-24">
          <div className="container-page grid items-start gap-x-16 gap-y-12 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
            <div className="flex min-w-0 flex-col gap-7">
              <h2 className="h-display text-[clamp(34px,4.4vw,56px)]">Votre camionnette roule déjà. Faites-la payer.</h2>
              <ul className="flex flex-col gap-3 text-lg">
                {PROVIDER_BENEFITS.map((t) => (
                  <li key={t} className="flex gap-3">
                    <CheckIcon size={22} className="mt-0.5 shrink-0 text-brand" />
                    {t}
                  </li>
                ))}
              </ul>
              <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
                <Link href="/proprietaires" className="btn btn-lg btn-primary" data-testid="home-owners-cta">Mettre mon véhicule en ligne</Link>
                <Link href="/proprietaires#simulateur" className="link" data-testid="home-owners-simulator">Estimer mes gains</Link>
              </div>
            </div>

            <div className="flex min-w-0 flex-col rounded-[8px] border border-line bg-paper">
              <div className="flex items-baseline justify-between gap-3 px-5 py-4">
                <strong className="font-display text-2xl font-bold">Vos objectifs du jour</strong>
                <span className="text-[14px] text-muted">E-mail de 7 h</span>
              </div>
              <ul className="flex flex-col">
                {showcase.providerToday.map((o) => (
                  <li key={o.id} className="flex flex-col gap-2.5 border-t border-line px-5 py-4">
                    <div className="flex items-center justify-between gap-3">
                      <span className="flex items-center gap-2.5">
                        {isReached(o) && <FlagIcon className="shrink-0 text-ok" />}
                        {o.label}
                      </span>
                      {isReached(o) ? (
                        <span className="tag bg-ok-soft text-ok">Atteint</span>
                      ) : (
                        <span className="font-semibold whitespace-nowrap tabular-nums">{formatObjectiveValue(o)}</span>
                      )}
                    </div>
                    {!isReached(o) && (
                      <div className="h-1.5 bg-concrete" aria-hidden="true">
                        <div className="h-1.5 bg-ink" style={{ width: `${objectiveProgress(o)}%` }} />
                      </div>
                    )}
                  </li>
                ))}
              </ul>
              <p className="border-t border-line px-5 py-3 text-[13px] text-muted">Exemple d&apos;une journée de prestataire</p>
            </div>
          </div>
        </section>

        {/* Appel final */}
        <section className="py-16 lg:py-24">
          <div className="container-page flex flex-col items-start gap-6">
            <h2 className="h-display max-w-[16em] text-[clamp(36px,5vw,64px)]">Dites-nous vos villes. Nous vous répondons sous 24 h.</h2>
            <p className="max-w-[36em] text-lg text-muted">Une flotte, des objectifs et un prix, avec le contrat à signer en ligne.</p>
            <div className="flex flex-wrap gap-3">
              <Link href="/devis" className="btn btn-lg btn-primary">Demander un devis</Link>
              <Link href="/vehicules" className="btn btn-lg btn-outline-dark">Parcourir les véhicules</Link>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
