import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { LaneDash, TruckArt, VanArt } from "@/components/illustrations";
import { CheckIcon, FlagIcon } from "@/components/icons";
import { VehicleCard } from "@/components/vehicle-card";
import { LiveMap } from "@/components/live-map";
import { formatObjectiveValue, isReached, nf, objectiveProgress } from "@/lib/format";
import { showcase } from "@/lib/showcase";
import { listPublicVehicles } from "@/lib/data";
import { PLAN_LIST, euro } from "@/lib/plans";
import { COMPANY, SITE_URL } from "@/lib/config";

const STEPS = [
  { n: "1", title: "Devis en 2 minutes", text: "Vous choisissez vos communes, le nombre de véhicules et la durée. Réponse sous 24 h." },
  { n: "2", title: "Contrat signé en ligne", text: "Les objectifs sont écrits noir sur blanc : zones, trajets, kilomètres. Signature électronique, sans papier." },
  { n: "3", title: "Flocage + GPS posés", text: "Nous floquons votre visuel et installons un boîtier GPS sur chaque véhicule. Photo de contrôle à l'appui." },
];

const COMPARE: [string, string, string, string][] = [
  ["Visible dans la rue, en mouvement", "Oui", "Un seul endroit", "Non"],
  ["Preuve GPS de chaque kilomètre", "Oui, en temps réel", "Non", "Clics, pas la rue"],
  ["Objectifs écrits dans le contrat", "Zones, trajets A→B, km", "Non", "Budget seulement"],
  ["Ciblage commune par commune", "Oui", "Limité", "Oui"],
  ["Rapport automatique chaque lundi", "Oui, par e-mail", "Non", "À configurer"],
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
    logo: `${url}/favicon.svg`,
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
  const campaign = showcase;
  const reached = campaign.objectives.filter(isReached).length;

  return (
    <>
      <SiteHeader />
      <main>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd()).replace(/</g, "\\u003c") }} />
        {/* HERO */}
        <section className="overflow-hidden bg-asphalt pt-16 pb-28 text-surface">
          <div className="container-page flex flex-wrap items-center gap-14">
            <div className="flex min-w-0 flex-[1_1_520px] flex-col gap-7">
              <span className="inline-flex items-center gap-2 self-start rounded-full bg-asphalt-2 px-3 py-1.5 text-[13px] font-semibold tracking-[0.04em] text-signal uppercase">
                <span className="size-2 rounded-full bg-route-bright" />
                Publicité mobile · Belgique
              </span>
              <h1 className="h-display text-[clamp(44px,6.4vw,84px)] leading-[0.96]">
                Votre marque
                <br />
                sur la route.
                <br />
                <span className="text-signal">Chaque km prouvé.</span>
              </h1>
              <p className="max-w-[560px] text-[19px] leading-[30px] text-line">
                Adsmove floque les camionnettes d&apos;artisans et les camions de déménagement qui roulent déjà dans vos villes. GPS sur chaque véhicule,
                objectifs fixés dans le contrat, rapport dans votre boîte mail chaque lundi.
              </p>
              <div className="flex flex-wrap gap-3.5">
                <Link href="/devis" className="btn btn-lg btn-signal font-bold">Demander un devis</Link>
                <Link href="/proprietaires" className="btn btn-lg btn-outline-light" data-testid="home-hero-owners">J&apos;ai un véhicule</Link>
              </div>
              <ul className="flex flex-wrap gap-6 text-sm text-line">
                {["GPS sur chaque véhicule", "Contrat signé en ligne", "Rapport chaque lundi"].map((t) => (
                  <li key={t} className="inline-flex items-center gap-2"><CheckIcon className="text-route-bright" />{t}</li>
                ))}
              </ul>
            </div>

            <div className="flex min-w-0 flex-[1_1_480px] flex-col gap-4">
              <div className="flex flex-col gap-4 rounded-[20px] bg-asphalt-2 px-6 pt-7 pb-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm text-line">Renault Master · Bruxelles</span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-route px-2.5 py-1 text-[13px] font-semibold text-white">
                    <span className="size-2 animate-pulse rounded-full bg-white" />
                    En circulation
                  </span>
                </div>
                <VanArt wrap="placeholder" className="block h-auto w-full" label="Camionnette blanche avec un emplacement pour votre marque" />
                <LaneDash count={4} w={48} h={6} gap={12} className="justify-center" />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="flex flex-col rounded-[14px] bg-raised px-4 py-3.5 text-asphalt"><span className="text-xs text-muted">Km cette semaine</span><span className="font-display text-[26px] font-black">{nf.format(campaign.kmThisWeek)}</span></div>
                <div className="flex flex-col rounded-[14px] bg-raised px-4 py-3.5 text-asphalt"><span className="text-xs text-muted">Communes</span><span className="font-display text-[26px] font-black">{campaign.communesCovered}</span></div>
                <div className="flex flex-col rounded-[14px] bg-signal px-4 py-3.5 text-asphalt"><span className="text-xs">Objectifs</span><span className="font-display text-[26px] font-black">{reached} / {campaign.objectives.length}</span></div>
              </div>
              <span className="text-right text-xs text-muted-dark">Exemple de campagne</span>
            </div>
          </div>
        </section>

        {/* FLEET TYPES */}
        <section className="-mt-14 pb-24">
          <div className="container-page grid grid-cols-[repeat(auto-fit,minmax(300px,1fr))] gap-6">
            <div className="card flex flex-wrap items-center gap-5 rounded-[20px] p-7">
              <VanArt className="h-auto w-40 flex-none" />
              <div className="flex flex-[1_1_220px] flex-col gap-1.5">
                <h2 className="font-display text-[22px] font-extrabold">Camionnettes d&apos;artisans</h2>
                <p className="text-muted">Plombiers, électriciens, livreurs : ils sillonnent les mêmes communes tous les jours. Idéal pour une présence locale répétée.</p>
              </div>
            </div>
            <div className="card flex flex-wrap items-center gap-5 rounded-[20px] p-7">
              <TruckArt className="h-auto w-40 flex-none" />
              <div className="flex flex-[1_1_220px] flex-col gap-1.5">
                <h2 className="font-display text-[22px] font-extrabold">Camions de déménagement</h2>
                <p className="text-muted">Nos agences de déménagement partenaires offrent jusqu&apos;à 20 m² de surface et traversent tout le pays. Impact maximal.</p>
              </div>
            </div>
          </div>
        </section>

        {/* BRANDS */}
        <section id="marques" className="scroll-mt-6 pb-28">
          <div className="container-page flex flex-col gap-12">
            <div className="flex max-w-[760px] flex-col gap-4">
              <span className="eyebrow text-signal-ink">Pour les marques</span>
              <h2 className="h-display text-[clamp(34px,4vw,52px)] leading-[1.02]">De la demande de devis aux kilomètres prouvés, en 4 étapes.</h2>
            </div>
            <ol className="grid grid-cols-[repeat(auto-fit,minmax(250px,1fr))] gap-5">
              {STEPS.map((s) => (
                <li key={s.n} className="card flex flex-col gap-3 p-6">
                  <span className="inline-flex size-11 items-center justify-center rounded-xl bg-signal font-display text-xl font-black">{s.n}</span>
                  <h3 className="font-display text-xl font-extrabold">{s.title}</h3>
                  <p className="text-[15px] text-muted">{s.text}</p>
                </li>
              ))}
              <li className="flex flex-col gap-3 rounded-2xl bg-asphalt p-6 text-surface">
                <span className="inline-flex size-11 items-center justify-center rounded-xl bg-route-bright font-display text-xl font-black text-asphalt">4</span>
                <h3 className="font-display text-xl font-extrabold">Objectifs suivis en direct</h3>
                <p className="text-[15px] text-line">Tableau de bord en temps réel et rapport automatique dans votre boîte mail chaque lundi matin.</p>
              </li>
            </ol>

            <div className="card overflow-x-auto rounded-[20px]">
              <table className="w-full min-w-[640px] border-collapse text-[15px]">
                <thead>
                  <tr className="text-left">
                    <th scope="col" className="border-b border-line px-6 py-5 font-semibold text-muted">Ce que vous obtenez</th>
                    <th scope="col" className="border-b border-line bg-signal-soft px-6 py-5 font-display text-lg font-black">Adsmove</th>
                    <th scope="col" className="border-b border-line px-6 py-5 font-semibold">Affichage fixe</th>
                    <th scope="col" className="border-b border-line px-6 py-5 font-semibold">Pub en ligne</th>
                  </tr>
                </thead>
                <tbody>
                  {COMPARE.map(([row, a, b, c], i) => (
                    <tr key={row} className={i < COMPARE.length - 1 ? "border-b border-line-soft" : ""}>
                      <th scope="row" className="px-6 py-4 text-left font-medium">{row}</th>
                      <td className="bg-signal-soft px-6 py-4 font-bold text-route">{a}</td>
                      <td className="px-6 py-4 text-muted">{b}</td>
                      <td className="px-6 py-4 text-muted">{c}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* PLANS */}
        <section id="formules" className="scroll-mt-6 pb-28">
          <div className="container-page flex flex-col gap-10">
            <div className="flex max-w-[760px] flex-col gap-4">
              <span className="eyebrow text-signal-ink">Formules</span>
              <h2 className="h-display text-[clamp(34px,4vw,52px)] leading-[1.02]">Un prix par véhicule et par mois. Tout est inclus.</h2>
              <p className="text-lg text-muted">Conception, impression, pose et retrait du flocage, suivi GPS et rapports. Contrat signé en ligne, paiement mensuel.</p>
            </div>
            <div className="grid grid-cols-[repeat(auto-fit,minmax(300px,1fr))] gap-6">
              {PLAN_LIST.map((p, i) => (
                <div key={p.id} className={`flex flex-col gap-5 rounded-[24px] p-8 ${i === 1 ? "bg-asphalt text-surface" : "card"}`}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex flex-col gap-1">
                      <h3 className="font-display text-3xl font-black">{p.name}</h3>
                      <span className={i === 1 ? "text-line" : "text-muted"}>{p.tagline}</span>
                    </div>
                    {i === 1 && <span className="rounded-full bg-signal px-3 py-1 text-xs font-bold text-asphalt">Le plus complet</span>}
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className={`font-display text-5xl font-black ${i === 1 ? "text-signal" : ""}`}>{euro(p.monthlyPriceCents)}</span>
                    <span className={i === 1 ? "text-line" : "text-muted"}>HTVA / véhicule / mois</span>
                  </div>
                  <ul className="flex flex-col gap-2.5">
                    {p.features.map((f) => (
                      <li key={f} className="flex gap-2.5"><CheckIcon className={`mt-0.5 shrink-0 ${i === 1 ? "text-route-bright" : "text-route"}`} />{f}</li>
                    ))}
                  </ul>
                  <Link href={`/commander?formule=${p.id}`} prefetch={false} className={`btn btn-lg mt-auto font-bold ${i === 1 ? "btn-signal" : "btn-dark"}`}>Commander {p.name}</Link>
                </div>
              ))}
            </div>
            <p className="text-sm text-muted">Besoin d&apos;une flotte nationale ou de plus de 20 véhicules ? <Link href="/devis" className="font-semibold text-signal-ink underline">Demandez un devis sur mesure</Link>.</p>
          </div>
        </section>

        {/* VEHICLES PREVIEW */}
        <section className="pb-28">
          <div className="container-page flex flex-col gap-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="flex flex-col gap-3">
                <span className="eyebrow text-signal-ink">Disponibles maintenant</span>
                <h2 className="h-display text-[clamp(30px,3.4vw,44px)] leading-[1.05]">Des véhicules prêts à porter votre marque</h2>
              </div>
              <Link href="/vehicules" className="btn btn-dark min-h-12">Voir les {available} véhicules</Link>
            </div>
            <div className="grid grid-cols-[repeat(auto-fit,minmax(280px,1fr))] gap-5">
              {preview.map((v, i) => (
                <VehicleCard key={v.id} v={v} index={i} />
              ))}
            </div>
          </div>
        </section>

        {/* TRACKING */}
        <section id="tracking" className="scroll-mt-6 bg-asphalt py-28 text-surface">
          <div className="container-page flex flex-wrap items-center gap-14">
            <div className="flex min-w-0 flex-[1_1_400px] flex-col gap-5">
              <span className="inline-flex items-center gap-2 self-start rounded-full bg-route px-3 py-1.5 text-[13px] font-semibold text-white">
                <span className="size-2 rounded-full bg-white" />
                Tracking GPS en direct
              </span>
              <h2 className="h-display text-[clamp(34px,4vw,52px)] leading-[1.02]">Des objectifs, pas des promesses.</h2>
              <p className="text-lg leading-7 text-line">
                Chaque contrat fixe ses objectifs : passer par telle commune, faire tel trajet de A à B, rouler tant de kilomètres. Le GPS valide chaque
                objectif automatiquement, et il passe au vert.
              </p>
              <ul className="flex flex-col gap-2.5">
                {campaign.objectives.slice(0, 4).map((o) => (
                  <li key={o.id} className="flex items-center justify-between gap-3 rounded-xl bg-asphalt-2 px-4 py-3.5">
                    <span>{o.label}</span>
                    {isReached(o) ? (
                      <span className="shrink-0 rounded-full bg-route-bright px-2.5 py-0.5 text-[13px] font-bold text-asphalt">Atteint</span>
                    ) : (
                      <span className="shrink-0 rounded-full bg-signal px-2.5 py-0.5 text-[13px] font-bold text-asphalt">{formatObjectiveValue(o)}</span>
                    )}
                  </li>
                ))}
              </ul>
              <Link href="/marque" className="btn btn-lg btn-signal self-start font-bold">Voir le tableau de bord</Link>
            </div>
            <div className="min-w-0 flex-[1_1_560px] rounded-[20px] bg-asphalt-2 p-4">
              <LiveMap fleet={campaign.fleet} zones={campaign.zones} height={440} />
              <p className="mt-2 text-right text-xs text-muted-dark">Exemple de campagne : trajets fictifs à Bruxelles</p>
            </div>
          </div>
        </section>

        {/* PROVIDERS */}
        <section id="prestataires" className="scroll-mt-6 py-28">
          <div className="container-page">
            <div className="flex flex-wrap items-center gap-12 rounded-[28px] bg-signal p-[clamp(28px,5vw,64px)]">
              <div className="flex min-w-0 flex-[1_1_440px] flex-col gap-5">
                <span className="eyebrow">Pour les prestataires</span>
                <h2 className="h-display text-[clamp(34px,4vw,52px)] leading-[1.02]">Votre camionnette roule déjà. Faites-la payer.</h2>
                <ul className="flex flex-col gap-3 text-[17px]">
                  {[
                    "Un revenu chaque mois pour chaque véhicule floqué",
                    "Flocage, GPS et retrait à nos frais",
                    "Vos objectifs du jour reçus par e-mail chaque matin",
                    "Un bonus quand tous les objectifs passent au vert",
                  ].map((t) => (
                    <li key={t} className="flex gap-2.5"><CheckIcon size={22} className="shrink-0" />{t}</li>
                  ))}
                </ul>
                <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
                  <Link href="/proprietaires" className="btn btn-lg btn-dark font-bold" data-testid="home-owners-cta">Mettre mon véhicule en ligne</Link>
                  <Link href="/proprietaires#simulateur" className="font-semibold underline underline-offset-4 hover:no-underline" data-testid="home-owners-simulator">
                    Estimer mes gains
                  </Link>
                </div>
              </div>
              <div className="flex min-w-0 flex-[1_1_380px] flex-col gap-3.5 rounded-[20px] bg-raised p-6 shadow-[0_24px_48px_rgba(21,23,28,0.18)]">
                <div className="flex items-center justify-between gap-2"><strong>Vos objectifs du jour</strong><span className="text-[13px] text-muted">E-mail de 7 h</span></div>
                {showcase.providerToday.map((o) =>
                  isReached(o) ? (
                    <div key={o.id} className="flex items-center gap-3 rounded-xl bg-route-soft px-3.5 py-3">
                      <FlagIcon className="text-route" />
                      <span className="flex-1">{o.label}</span>
                      <span className="font-bold text-route">Atteint</span>
                    </div>
                  ) : (
                    <div key={o.id} className="flex flex-col gap-2 rounded-xl border border-line px-3.5 py-3">
                      <div className="flex justify-between gap-2"><span>{o.label}</span><span className="font-bold">{formatObjectiveValue(o)}</span></div>
                      <div className="h-2 rounded-full bg-line-soft"><div className="h-2 rounded-full bg-route" style={{ width: `${objectiveProgress(o)}%` }} /></div>
                    </div>
                  ),
                )}
              </div>
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="pb-28">
          <div className="container-page flex flex-col items-center gap-6 text-center">
            <LaneDash count={3} w={48} h={8} gap={10} />
            <h2 className="h-display max-w-[900px] text-[clamp(36px,5vw,64px)] leading-none">Prêt à faire rouler votre marque ?</h2>
            <p className="max-w-[560px] text-lg text-muted">Dites-nous vos villes. Nous vous proposons une flotte, des objectifs et un prix sous 24 h.</p>
            <div className="flex flex-wrap justify-center gap-3.5">
              <Link href="/devis" className="btn btn-lg btn-signal font-bold">Demander un devis</Link>
              <Link href="/vehicules" className="btn btn-lg btn-outline-dark">Parcourir les véhicules</Link>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
