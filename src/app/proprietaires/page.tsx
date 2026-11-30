import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { Plate } from "@/components/plate";
import { CheckIcon } from "@/components/icons";
import { CITIES, COMPANY } from "@/lib/config";
import { MONTH_OPTIONS, PLANS, PLAN_IN_DEVELOPMENT } from "@/lib/plans";
import { EarningsSimulator } from "./earnings-simulator";
import { OwnerLeadForm } from "./owner-lead-form";

/**
 * Création directe de l'espace (lien secondaire). Elle fonctionne dans tous les cas, ce qui garde la page statique :
 * - non connecté → connexion, puis /inscription?role=prestataire ;
 * - connecté sans rôle → /connexion redirige vers `next` ;
 * - déjà prestataire → /inscription redirige vers son espace.
 */
const SIGNUP_HREF = "/connexion?next=%2Finscription%3Frole%3Dprestataire";
/** Appel à l'action principal : la pré-inscription sans compte, plus bas sur la page (lien des e-mails de prospection). */
const LEAD_HREF = "#inscription";
const CTA_LABEL = "Inscrire mon véhicule";

const TITLE = "Gagnez de l'argent avec votre véhicule";
const DESCRIPTION =
  "Votre voiture, votre camionnette ou votre camion roule déjà en Belgique ? Toutes les marques de véhicule sont acceptées. Vous choisissez les emplacements à floquer, Ads Auto s'occupe du flocage et vous rémunère pendant chaque campagne.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/proprietaires" },
  openGraph: { title: `${TITLE} · Ads Auto`, description: DESCRIPTION, url: "/proprietaires", type: "website", locale: "fr_BE" },
  twitter: { card: "summary_large_image", title: `${TITLE} · Ads Auto`, description: DESCRIPTION },
};

const FACTS = [
  { value: "0 €", label: "Flocage, pose et retrait à nos frais" },
  { value: `${MONTH_OPTIONS[0]} à ${MONTH_OPTIONS[MONTH_OPTIONS.length - 1]} mois`, label: "Durée d'une campagne" },
  { value: "Chaque mois", label: "Paiement par virement" },
  { value: "Aucun détour", label: "Vous roulez comme d'habitude" },
];

const STEPS = [
  {
    title: "Inscrivez votre véhicule",
    text: "Décrivez votre véhicule, choisissez sur le schéma les emplacements où vous acceptez un flocage, laissez vos coordonnées : nous vous contactons. Puis créez votre espace et ajoutez quelques photos, notre équipe vérifie son état et le valide.",
    detail: "3 étapes courtes pour commencer",
  },
  {
    title: "Acceptez une campagne",
    text: "Quand une marque cherche des véhicules dans votre zone, nous vous la proposons. Vous voyez la rémunération et la durée, vous acceptez et signez la convention en ligne.",
    detail: "Vous restez libre de refuser",
  },
  {
    title: "Un floqueur pose le flocage",
    text: "Un floqueur professionnel pose le visuel de la marque, gratuitement, à un rendez-vous qui vous convient. Photos de contrôle avant et après.",
    detail: "0 € pour vous",
  },
  {
    title: "Roulez, soyez payé",
    text: "Vous roulez normalement. Le suivi GPS se fait par l'application gratuite Traccar Client sur votre téléphone, et votre rémunération est versée chaque mois.",
    detail: "Virement mensuel",
  },
];

const REQUIREMENTS = [
  { title: "Véhicule en bon état", text: "Carrosserie saine, sans rouille ni gros impacts : le film adhère sur une peinture en bon état." },
  { title: "Plaque belge, toute marque", text: "Voiture, camionnette ou camion, de n'importe quelle marque, immatriculé en Belgique à votre nom ou à celui de votre société." },
  { title: "Au moins 2 emplacements", text: "Capot, flancs, arrière, vitre arrière : vous choisissez où un flocage est possible. Rien n'est posé ailleurs." },
  { title: "Il roule régulièrement", text: "Plusieurs jours par semaine, en ville ou entre les villes : c'est ce que les marques recherchent." },
  { title: "Assurance en ordre", text: "Responsabilité civile auto valide et contrôle technique à jour pendant toute la campagne." },
];

const FAQ: { q: string; a: React.ReactNode; text: string }[] = [
  {
    q: "Le flocage abîme-t-il la peinture ?",
    text: "Non. Nous utilisons des films adhésifs conçus pour les véhicules, posés et retirés par un floqueur professionnel sur une peinture d'origine en bon état. Le retrait en fin de campagne est inclus et à nos frais. L'état de la carrosserie est photographié avant la pose et après le retrait.",
    a: (
      <>
        Non. Nous utilisons des films adhésifs conçus pour les véhicules, posés et retirés par un floqueur professionnel sur une peinture d&apos;origine en
        bon état. <strong>Le retrait en fin de campagne est inclus et à nos frais.</strong> L&apos;état de la carrosserie est photographié avant la pose et
        après le retrait.
      </>
    ),
  },
  {
    q: "Dois-je changer mes trajets ?",
    text: "Non, vous roulez comme d'habitude. Certaines campagnes proposent des objectifs (passer par une commune, faire un trajet de A à B) : ils sont facultatifs et donnent droit à un bonus prévu dans la convention lorsqu'ils sont atteints. Vous les recevez par e-mail chaque matin.",
    a: (
      <>
        Non, vous roulez comme d&apos;habitude. Certaines campagnes proposent des objectifs (passer par une commune, faire un trajet de A à B)&nbsp;: ils
        sont <strong>facultatifs</strong> et donnent droit à un bonus prévu dans la convention lorsqu&apos;ils sont atteints. Vous les recevez par e-mail
        chaque matin.
      </>
    ),
  },
  {
    q: "Et mes données GPS, ma vie privée ?",
    text: "Votre véhicule n'est suivi que pendant la campagne, et uniquement s'il en fait partie. Les positions servent à prouver les kilomètres à la marque et à calculer vos objectifs ; elles ne sont jamais vendues. Tous les détails sont dans notre politique de confidentialité.",
    a: (
      <>
        Votre véhicule n&apos;est suivi <strong>que pendant la campagne</strong>, et uniquement s&apos;il en fait partie. Les positions servent à prouver les
        kilomètres à la marque et à calculer vos objectifs&nbsp;; elles ne sont jamais vendues. Tous les détails sont dans notre{" "}
        <Link href="/confidentialite" className="font-semibold text-brand underline underline-offset-2">politique de confidentialité</Link>.
      </>
    ),
  },
  {
    q: "Combien de temps dure une campagne ?",
    text: "De 1 à 12 mois, selon la marque. La durée est indiquée dans la convention avant que vous ne signiez. À la fin d'une campagne, une autre peut vous être proposée.",
    a: <>De 1 à 12 mois, selon la marque. La durée est indiquée dans la convention avant que vous ne signiez. À la fin d&apos;une campagne, une autre peut vous être proposée.</>,
  },
  {
    q: "Qui paie le flocage ?",
    text: "Pas vous. La conception, l'impression, la pose et le retrait sont pris en charge par Ads Auto et la marque. L'inscription est gratuite, sans engagement tant que vous n'avez pas signé de convention.",
    a: (
      <>
        Pas vous. La conception, l&apos;impression, la pose et le retrait sont pris en charge par Ads Auto et la marque. L&apos;inscription est gratuite,
        sans engagement tant que vous n&apos;avez pas signé de convention.
      </>
    ),
  },
  {
    q: "Comment suis-je payé ?",
    text: "Par virement, chaque mois, pendant toute la durée de la campagne. Le montant est fixé dans la convention. Ces revenus sont à déclarer selon votre situation (société, indépendant ou particulier).",
    a: (
      <>
        Par virement, chaque mois, pendant toute la durée de la campagne. Le montant est fixé dans la convention. Ces revenus sont à déclarer selon votre
        situation (société, indépendant ou particulier).
      </>
    ),
  },
];

const faqJsonLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: FAQ.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.text } })),
};

export default function ProprietairesPage() {
  return (
    <>
      <SiteHeader active="/proprietaires" />
      <main>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd).replace(/</g, "\\u003c") }} />

        {/* HERO */}
        <section className="overflow-hidden bg-ink pt-14 pb-28 text-paper sm:pt-16" aria-labelledby="hero-title">
          <div className="container-page flex flex-wrap items-center gap-14">
            <div className="flex min-w-0 flex-[1_1_520px] flex-col gap-7">
              <span className="inline-flex items-center gap-2 self-start rounded-full bg-ink-2 px-3 py-1.5 text-[13px] font-semibold tracking-[0.04em] text-paper uppercase">
                <span className="size-2 rounded-full bg-ok-bright" />
                Propriétaires de véhicules · Belgique
              </span>
              <h1 id="hero-title" className="h-display text-[clamp(40px,6vw,80px)] leading-[0.98]">
                Gagnez de l&apos;argent
                <br />
                <span className="text-paper">avec votre véhicule.</span>
              </h1>
              <p className="max-w-[560px] text-[19px] leading-[30px] text-line">
                Voiture, camionnette ou camion, de toute marque&nbsp;: votre véhicule roule déjà tous les jours. Vous choisissez les emplacements, nous le
                faisons floquer gratuitement aux couleurs d&apos;une marque, et vous êtes rémunéré chaque mois de campagne. Sans changer vos trajets.
              </p>
              <div className="flex flex-wrap gap-3.5">
                <a href={LEAD_HREF} className="btn btn-lg btn-primary font-bold" data-testid="owners-hero-cta">{CTA_LABEL}</a>
                <a href="#simulateur" className="btn btn-lg btn-outline-light" data-testid="owners-hero-simulator">Estimer mes gains</a>
              </div>
              <ul className="flex flex-wrap gap-x-6 gap-y-3 text-sm text-line">
                {["Inscription gratuite", "Vous choisissez les emplacements", "Vous acceptez chaque campagne"].map((t) => (
                  <li key={t} className="inline-flex items-center gap-2"><CheckIcon className="text-ok-bright" />{t}</li>
                ))}
              </ul>
            </div>

            <div className="flex min-w-0 flex-[1_1_440px] flex-col gap-4">
              <div className="flex flex-col gap-4 rounded-lg bg-ink-2 px-6 pt-7 pb-5 sm:pb-14">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm text-line">Ford Transit · Liège</span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-ok px-2.5 py-1 text-[13px] font-semibold text-white">
                    <span className="size-2 rounded-full bg-white motion-safe:animate-pulse" />
                    En campagne
                  </span>
                </div>
                <Plate text="Brasserie Nova" size="lg" label="Camionnette floquée aux couleurs d'une marque" />
                <span className="text-[13px] text-muted-dark">Votre véhicule porte la marque pendant la campagne, puis le flocage est retiré.</span>
              </div>
              <div className="flex items-center gap-4 rounded-lg bg-paper p-4 text-ink shadow-[0_24px_48px_rgba(0,0,0,0.35)] sm:mx-6 sm:-mt-10">
                <span className="flex size-11 flex-none items-center justify-center rounded-full bg-ok-soft text-ok">
                  <CheckIcon size={22} />
                </span>
                <div className="flex min-w-0 flex-1 flex-col">
                  <span className="text-[13px] text-muted">Virement reçu · Ads Auto</span>
                  <span className="truncate text-sm font-semibold">Campagne Brasserie Nova · octobre</span>
                </div>
                <span className="font-display text-2xl font-extrabold text-ok tabular-nums">+115&nbsp;€</span>
              </div>
              <span className="text-right text-xs text-muted-dark">Exemple illustratif</span>
            </div>
          </div>
        </section>

        {/* FACTS */}
        <section className="-mt-14 pb-24" aria-label="En bref">
          <div className="container-page">
            <dl className="grid grid-cols-2 overflow-hidden rounded-lg border border-line bg-paper lg:grid-cols-4">
              {FACTS.map((f, i) => (
                <div
                  key={f.label}
                  className={`flex flex-col-reverse gap-1 p-5 sm:p-7 ${i % 2 === 1 ? "border-l border-line-soft" : ""} ${i >= 2 ? "border-t border-line-soft lg:border-t-0" : ""} ${i === 2 ? "lg:border-l" : ""}`}
                >
                  <dt className="text-sm text-muted">{f.label}</dt>
                  <dd className="font-display text-[clamp(22px,2.6vw,30px)] leading-tight font-extrabold">{f.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        {/* PRÉ-INSCRIPTION (sans compte) : destination des e-mails de prospection */}
        <section id="inscription" className="scroll-mt-6 pb-28" aria-labelledby="inscription-title">
          <div className="container-page grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
            <div className="flex flex-col gap-4 lg:sticky lg:top-8 lg:self-start">
              <span className="eyebrow text-brand">Pré-inscription</span>
              <h2 id="inscription-title" className="h-display text-[clamp(32px,4vw,52px)] leading-[1.02]">Inscrivez votre véhicule en 3&nbsp;étapes.</h2>
              <p className="text-lg text-muted">
                Voitures, camionnettes et camions de toute marque sont acceptés. Trois étapes courtes&nbsp;: votre véhicule, les emplacements où vous
                acceptez un flocage, vos coordonnées. Pas de compte à créer maintenant.
              </p>
              <ul className="flex flex-col gap-2.5 text-[15px]">
                {["Gratuit et sans engagement", "Vous choisissez les emplacements à floquer (2 minimum)", "Vous acceptez ou refusez chaque campagne", "Flocage posé et retiré à nos frais"].map((t) => (
                  <li key={t} className="flex items-start gap-2"><CheckIcon className="mt-1 shrink-0 text-ok" />{t}</li>
                ))}
              </ul>
            </div>
            <OwnerLeadForm signupHref={SIGNUP_HREF} />
          </div>
        </section>

        {/* SIMULATOR */}
        <section id="simulateur" className="scroll-mt-6 pb-28" aria-labelledby="simulateur-title">
          <div className="container-page flex flex-col gap-10">
            <div className="flex max-w-[760px] flex-col gap-4">
              <span className="eyebrow text-brand">Simulateur</span>
              <h2 id="simulateur-title" className="h-display text-[clamp(32px,4vw,52px)] leading-[1.02]">Combien peut rapporter votre véhicule&nbsp;?</h2>
              <p className="text-lg text-muted">
                Une base selon la surface publicitaire, un bonus selon les kilomètres, ajusté à la demande des marques dans votre ville. Rien de caché.
              </p>
            </div>
            <EarningsSimulator cities={[...CITIES]} ctaHref={LEAD_HREF} ctaLabel={CTA_LABEL} />
            {/* Le simulateur ne connaît que les camionnettes et les camions : on le dit, sans inventer de montant pour les voitures. */}
            <p className="max-w-[760px] text-[15px] text-muted" data-testid="simulator-car-note">
              Vous inscrivez une voiture&nbsp;? Le simulateur ne couvre pas encore les voitures. Votre rémunération est indiquée dans chaque proposition de
              campagne, avant que vous n&apos;acceptiez.
            </p>
          </div>
        </section>

        {/* STEPS */}
        <section id="fonctionnement" className="scroll-mt-6 pb-28" aria-labelledby="steps-title">
          <div className="container-page flex flex-col gap-12">
            <div className="flex max-w-[760px] flex-col gap-4">
              <span className="eyebrow text-brand">Comment ça marche</span>
              <h2 id="steps-title" className="h-display text-[clamp(32px,4vw,52px)] leading-[1.02]">De l&apos;inscription au premier virement, en 4 étapes.</h2>
            </div>
            <ol className="grid grid-cols-[repeat(auto-fit,minmax(250px,1fr))] gap-5">
              {STEPS.map((s, i) => {
                const last = i === STEPS.length - 1;
                return (
                  <li key={s.title} className={`flex flex-col gap-3 rounded-lg p-6 ${last ? "bg-ink text-paper" : "card"}`}>
                    <span
                      className={`inline-flex size-11 items-center justify-center rounded-lg font-display text-xl font-extrabold ${last ? "bg-ok-bright text-paper" : "bg-brand"}`}
                    >
                      {i + 1}
                    </span>
                    <h3 className="font-display text-xl font-extrabold">{s.title}</h3>
                    <p className={`text-[15px] ${last ? "text-line" : "text-muted"}`}>{s.text}</p>
                    <span className={`mt-auto pt-2 text-[13px] font-semibold ${last ? "text-ok-bright" : "text-ok"}`}>{s.detail}</span>
                  </li>
                );
              })}
            </ol>
          </div>
        </section>

        {/* TRACKING */}
        <section className="bg-ink py-24 text-paper" aria-labelledby="tracking-title">
          <div className="container-page flex flex-col gap-10">
            <div className="flex max-w-[760px] flex-col gap-4">
              <span className="eyebrow text-paper">Suivi GPS</span>
              <h2 id="tracking-title" className="h-display text-[clamp(32px,4vw,52px)] leading-[1.02]">Vos kilomètres comptent. Le GPS les prouve.</h2>
              <p className="text-lg text-line">
                Les marques paient pour être vues&nbsp;: le suivi GPS prouve vos kilomètres et valide vos objectifs automatiquement. Il est actif pendant la
                campagne seulement.
              </p>
            </div>
            <div className="grid grid-cols-[repeat(auto-fit,minmax(280px,1fr))] gap-5">
              <div className="flex flex-col gap-3 rounded-lg bg-ink-2 p-7">
                <span className="eyebrow text-muted-dark">Formule {PLANS.essentiel.name}</span>
                <h3 className="font-display text-2xl font-extrabold">Sur votre téléphone</h3>
                <p className="text-line">
                  L&apos;application gratuite Traccar Client envoie la position pendant vos trajets. Nous vous aidons à la configurer en quelques minutes.
                </p>
              </div>
              <div className="flex flex-col gap-3 rounded-lg border border-dashed border-ink-line p-7">
                <span className="eyebrow text-muted-dark">Formule {PLANS.pro.name} · {PLAN_IN_DEVELOPMENT.toLowerCase()}</span>
                <h3 className="font-display text-2xl font-extrabold text-line">Avec un boîtier</h3>
                <p className="text-muted-dark">
                  Un boîtier GPS posé dans le véhicule, rien à penser. Pas encore disponible&nbsp;: aujourd&apos;hui, toutes les campagnes se suivent par
                  l&apos;application.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* REQUIREMENTS */}
        <section className="py-28" aria-labelledby="requirements-title">
          <div className="container-page flex flex-col gap-10">
            <div className="flex max-w-[760px] flex-col gap-4">
              <span className="eyebrow text-brand">Conditions</span>
              <h2 id="requirements-title" className="h-display text-[clamp(32px,4vw,52px)] leading-[1.02]">Votre véhicule peut-il rouler pour une marque&nbsp;?</h2>
            </div>
            <ul className="grid grid-cols-[repeat(auto-fit,minmax(240px,1fr))] gap-5">
              {REQUIREMENTS.map((r) => (
                <li key={r.title} className="card flex flex-col gap-3 p-6">
                  <span className="flex size-10 items-center justify-center rounded-full bg-ok-soft text-ok">
                    <CheckIcon size={20} />
                  </span>
                  <h3 className="font-display text-lg font-extrabold">{r.title}</h3>
                  <p className="text-[15px] text-muted">{r.text}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="scroll-mt-6 pb-28" aria-labelledby="faq-title">
          <div className="container-page grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]">
            <div className="flex flex-col gap-4 lg:sticky lg:top-8 lg:self-start">
              <span className="eyebrow text-brand">Questions fréquentes</span>
              <h2 id="faq-title" className="h-display text-[clamp(32px,4vw,48px)] leading-[1.02]">Vos questions, nos réponses.</h2>
              <p className="text-muted">
                Une autre question&nbsp;? Écrivez-nous à{" "}
                <a href={`mailto:${COMPANY.email}`} className="font-semibold text-brand underline underline-offset-2">{COMPANY.email}</a>.
              </p>
            </div>
            <div className="flex flex-col gap-3">
              {FAQ.map((f, i) => (
                <details key={f.q} className="group card overflow-hidden rounded-lg open:shadow-[0_12px_32px_rgba(21,23,28,0.08)]" data-testid={`owners-faq-${i}`}>
                  <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 font-display text-lg font-extrabold transition-colors hover:bg-concrete [&::-webkit-details-marker]:hidden">
                    {f.q}
                    <span
                      aria-hidden="true"
                      className="relative flex size-8 flex-none items-center justify-center rounded-full bg-brand-soft transition-[transform,background-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-open:rotate-45 group-open:bg-brand motion-reduce:transition-none"
                    >
                      <span className="absolute h-0.5 w-3.5 rounded-full bg-ink group-open:bg-paper" />
                      <span className="absolute h-3.5 w-0.5 rounded-full bg-ink group-open:bg-paper" />
                    </span>
                  </summary>
                  <p className="px-5 pb-5 text-[16px] leading-7 text-muted">{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="pb-28" aria-labelledby="cta-title">
          <div className="container-page">
            <div className="flex flex-col items-start gap-6 rounded-lg bg-ink p-[clamp(28px,5vw,64px)] text-paper sm:items-center sm:text-center">
              <h2 id="cta-title" className="h-display max-w-[820px] text-[clamp(32px,4.6vw,60px)] leading-none">Votre camionnette roule déjà. Faites-la payer.</h2>
              <p className="max-w-[560px] text-lg">Pré-inscription gratuite, en 3 étapes courtes. Nous vous contactons dès qu&apos;une campagne correspond à votre véhicule.</p>
              <div className="flex flex-wrap gap-3.5 sm:justify-center">
                <a href={LEAD_HREF} className="btn btn-lg btn-primary" data-testid="owners-bottom-cta">{CTA_LABEL}</a>
                <a href="#simulateur" className="btn btn-lg btn-outline-light">Refaire une estimation</a>
              </div>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
