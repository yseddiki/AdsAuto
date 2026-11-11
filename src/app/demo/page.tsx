import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { CheckIcon, FlagIcon, MailIcon } from "@/components/icons";
import { LiveMap } from "@/components/live-map";
import { Odometer } from "@/components/odometer";
import { ProgressBar, StatusPill } from "@/components/objective-status";
import { PlateTag } from "@/components/vehicle-card";
import { weeklyReportEmail } from "@/lib/email/templates";
import { demoCampaign, demoKmWeek, demoVehicle, formatDuration } from "@/lib/demo-data";
import { addDays, formatObjectiveValue, frDay, isReached, nf, objectiveProgress } from "@/lib/format";
import { PLANS, PLAN_IN_DEVELOPMENT } from "@/lib/plans";

/**
 * Démo publique : tableau de bord marque, rapport du lundi et activité d'un véhicule,
 * sur la campagne fictive « Brasserie Nova » (src/lib/demo-data.ts). Aucune requête en base, aucune connexion.
 * Rendue à chaque visite : les dates d'exemple suivent le calendrier, et le pied de l'e-mail du lundi reprend
 * l'identité légale (COMPANY_*, lue à l'exécution sur DigitalOcean) au lieu de valeurs figées au build.
 */
export const dynamic = "force-dynamic";

const TITLE = "Démo : tableau de bord, rapport du lundi et suivi GPS";
const DESCRIPTION =
  "Voyez ce qu'une marque suit pendant une campagne Ads Auto : kilomètres prouvés par GPS, carte des véhicules, objectifs du contrat et rapport envoyé chaque lundi. Exemple sur une campagne fictive à Bruxelles.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/demo" },
  openGraph: { title: `${TITLE} · Ads Auto`, description: DESCRIPTION, url: "/demo", type: "website", locale: "fr_BE" },
  twitter: { card: "summary_large_image", title: `${TITLE} · Ads Auto`, description: DESCRIPTION },
};

const SECTIONS = [
  { href: "#tableau-de-bord", n: "01", title: "Tableau de bord", text: "Km, carte et objectifs, en direct" },
  { href: "#rapport", n: "02", title: "Rapport du lundi", text: "L'e-mail reçu chaque semaine" },
  { href: "#vehicule", n: "03", title: "Activité d'un véhicule", text: "Une semaine, jour par jour" },
];

/** Mention « Exemple » posée près de chaque bloc chiffré (team/brand.md : aucun chiffre inventé présenté comme réel). */
function ExampleTag({ onDark = false }: { onDark?: boolean }) {
  return <span className={`tag ${onDark ? "bg-paper text-brand" : "bg-brand text-paper"}`}>Exemple</span>;
}

function SectionHead({ n, title, text }: { n: string; title: string; text: string }) {
  return (
    <div className="flex max-w-[820px] flex-col gap-3">
      <span className="flex items-center gap-3">
        <span className="font-display text-2xl leading-none font-bold text-brand tabular-nums">{n}</span>
        <ExampleTag />
      </span>
      <h2 className="h-display text-[clamp(32px,4.2vw,52px)]">{title}</h2>
      <p className="max-w-[40em] text-lg text-muted">{text}</p>
    </div>
  );
}

export default function DemoPage() {
  const c = demoCampaign();
  const reached = c.objectives.filter(isReached).length;
  const pctReached = c.objectives.length ? Math.round((reached / c.objectives.length) * 100) : 0;
  const delta = c.kmLastWeek ? Math.round(((c.kmThisWeek - c.kmLastWeek) / c.kmLastWeek) * 100) : 0;
  const online = c.fleet.filter((f) => f.online);
  const maxKm = Math.max(1, ...c.kmPerDay.map((d) => d.km));
  const weekEnd = addDays(c.weekStart, 6);
  const reportDay = addDays(c.weekStart, 7);
  const vehicleLabel = (code: string) => c.fleet.find((f) => f.vehicleId === code)?.label ?? code;

  // Le vrai gabarit de l'e-mail du lundi, sur les données d'exemple. Le bouton mène au tableau de bord de la démo
  // (pas à /marque, réservé aux comptes) et ouvre la page entière plutôt que le cadre.
  const report = weeklyReportEmail(c);
  const reportHtml = report.html.replace(/href="[^"]*\/marque"/g, 'href="/demo#tableau-de-bord"').replace("<head>", '<head><base target="_top">');

  const v = demoVehicle;
  const plan = PLANS[v.planId];
  const vFleet = c.fleet.find((f) => f.vehicleId === v.vehicleId);
  const vObjectives = c.objectives.filter((o) => o.vehicleId === v.vehicleId);
  const vKm = v.days.reduce((s, d) => s + d.km, 0);
  const vMin = v.days.reduce((s, d) => s + d.driveMin, 0);
  const vMaxKm = Math.max(1, ...v.days.map((d) => d.km));
  const vActiveDays = v.days.filter((d) => d.km > 0).length;
  const vCommunes = [...new Set(v.days.flatMap((d) => d.communes))];
  const vTrajets = v.days.filter((d) => d.trajetAt).length;
  const trajetObjective = vObjectives.find((o) => o.type === "trajet");

  return (
    <>
      <SiteHeader active="/demo" />
      <main>
        <div role="note" className="bg-brand text-paper">
          <p className="container-page py-2.5 text-[15px] font-medium">
            <strong className="font-bold">Exemple.</strong> Campagne fictive « Brasserie Nova » : la marque, les véhicules, les conducteurs et tous les
            chiffres de cette page sont inventés pour la démonstration.
          </p>
        </div>

        {/* En-tête */}
        <section className="border-b border-line">
          <div className="container-page flex flex-col gap-8 pt-12 pb-14 lg:pt-16">
            <div className="flex max-w-[900px] flex-col gap-5">
              <span className="eyebrow text-brand">Démo Ads Auto</span>
              <h1 className="h-display text-[clamp(40px,6vw,80px)]">Voici ce que vous voyez pendant une campagne.</h1>
              <p className="max-w-[36em] text-lg leading-[1.55] text-muted">
                Chaque véhicule floqué envoie ses positions GPS. Vous suivez les kilomètres et les objectifs du contrat en direct, et vous recevez un
                rapport chaque lundi matin. Voici à quoi cela ressemble, sur une campagne d&apos;exemple à Bruxelles.
              </p>
            </div>
            <nav aria-label="Sections de la démo" className="grid gap-3 sm:grid-cols-3">
              {SECTIONS.map((s) => (
                <a key={s.href} href={s.href} className="group flex items-start gap-4 rounded-[8px] border border-line bg-paper p-4 hover:border-ink">
                  <span className="font-display text-3xl leading-none font-bold text-brand tabular-nums">{s.n}</span>
                  <span className="flex flex-col">
                    <strong className="font-display text-xl leading-tight font-bold group-hover:text-brand">{s.title}</strong>
                    <span className="text-[15px] text-muted">{s.text}</span>
                  </span>
                </a>
              ))}
            </nav>
          </div>
        </section>

        {/* 1. Tableau de bord marque */}
        <section id="tableau-de-bord" className="scroll-mt-6 bg-concrete py-14 lg:py-20">
          <div className="container-page flex flex-col gap-8">
            <SectionHead
              n="01"
              title="Le tableau de bord de la marque."
              text="Ouvert à tout moment depuis votre espace marque : les kilomètres de la semaine, les véhicules sur la carte, les objectifs du contrat et leur avancement."
            />

            <div className="flex flex-col overflow-hidden rounded-[8px] border border-line bg-paper text-[15px] leading-[22px]">
              <div className="flex flex-wrap items-center justify-between gap-3 bg-ink px-4 py-3 text-paper sm:px-6">
                <span className="flex items-center gap-2.5">
                  <span className="inline-flex size-8 items-center justify-center rounded-full bg-ok-bright text-sm font-extrabold text-ink">{c.brandInitials}</span>
                  <strong>Espace marque · {c.brand}</strong>
                </span>
                <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-ok-bright">
                  <span className="size-2 rounded-full bg-ok-bright" aria-hidden="true" />
                  {online.length} véhicules en circulation
                </span>
              </div>

              <div className="flex flex-col gap-5 bg-concrete p-4 sm:p-6">
                <div className="flex flex-col gap-1">
                  <span className="text-[13px] text-muted">
                    Campagne en cours · {frDay(c.start)} → {frDay(c.end)} · semaine {c.weekNumber}/{c.weekCount}
                  </span>
                  <h3 className="font-display text-[30px] leading-[34px] font-extrabold tracking-[-0.02em]">{c.name}</h3>
                </div>

                <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
                  <div className="flex flex-col gap-1 rounded-lg bg-brand p-4 text-paper">
                    <span className="text-[13px] font-semibold">Km cette semaine</span>
                    <span className="font-display text-[clamp(30px,4vw,40px)] leading-none font-extrabold tabular-nums">{nf.format(c.kmThisWeek)}</span>
                    <span className="text-[13px]">{delta >= 0 ? "+" : ""}{delta} % vs semaine précédente</span>
                  </div>
                  <div className="card flex flex-col gap-1 p-4">
                    <span className="text-[13px] font-semibold text-muted">Communes traversées</span>
                    <span className="font-display text-[clamp(30px,4vw,40px)] leading-none font-extrabold tabular-nums">{c.communesCovered}</span>
                    <span className="text-[13px] text-muted">{c.communesTargeted} communes ciblées au contrat</span>
                  </div>
                  <div className="card flex flex-col gap-1 p-4">
                    <span className="text-[13px] font-semibold text-muted">Heures de circulation</span>
                    <span className="font-display text-[clamp(30px,4vw,40px)] leading-none font-extrabold tabular-nums">{c.hoursThisWeek} h</span>
                    <span className="text-[13px] text-muted">dont {c.peakHours} h en heure de pointe</span>
                  </div>
                  <div className="card flex flex-col gap-1 p-4">
                    <span className="text-[13px] font-semibold text-muted">Objectifs atteints</span>
                    <span className="font-display text-[clamp(30px,4vw,40px)] leading-none font-extrabold tabular-nums">
                      {reached}
                      <span className="text-2xl text-muted"> / {c.objectives.length}</span>
                    </span>
                    <div className="mt-1 h-2 rounded-full bg-concrete" aria-hidden="true">
                      <div className="h-2 rounded-full bg-ok" style={{ width: `${pctReached}%` }} />
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-4">
                  <div className="flex min-w-0 flex-[999_1_520px] flex-col gap-3 rounded-lg bg-ink p-3 sm:p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-paper">
                      <strong className="text-base">Carte en direct</strong>
                      <div className="flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-line">
                        <span className="inline-flex items-center gap-1.5"><span className="h-1 w-[18px] rounded-full bg-brand" />Trajet du jour</span>
                        <span className="inline-flex items-center gap-1.5"><span className="size-3 rounded-full border-2 border-ink bg-paper" />Véhicule</span>
                        <span className="inline-flex items-center gap-1.5"><span className="size-3 rounded-full border border-band bg-band/30" />Zone ciblée</span>
                      </div>
                    </div>
                    <LiveMap fleet={online} zones={c.zones} height={400} animate />
                    <span className="text-[13px] text-muted-dark">Exemple : trajets fictifs. Les véhicules roulent pour la démonstration.</span>
                  </div>
                  <div className="card flex min-w-0 flex-[1_1_280px] flex-col gap-1 p-4">
                    <strong className="mb-1 text-base">Flotte · cette semaine</strong>
                    <ul className="flex flex-col">
                      {c.fleet.map((f) => (
                        <li key={f.vehicleId} className="flex items-center gap-2.5 border-b border-line-soft py-2.5 last:border-0">
                          <span className={`size-2.5 shrink-0 rounded-full ${f.online ? "bg-ok" : "bg-danger"}`} aria-hidden="true" />
                          <div className="flex min-w-0 flex-1 flex-col">
                            <strong className="text-sm">{f.label} · {f.driver}</strong>
                            <span className={`text-[13px] ${f.online ? "text-muted" : "text-danger"}`}>{f.online ? `En ligne · ${f.location}` : "Hors ligne · position masquée"}</span>
                          </div>
                          <span className="text-[13px] font-semibold whitespace-nowrap tabular-nums">{nf.format(demoKmWeek(f.vehicleId))} km</span>
                        </li>
                      ))}
                    </ul>
                    <span className="mt-1 text-[13px] text-muted">Un véhicule hors ligne n&apos;apparaît pas sur la carte : son lieu de stationnement reste privé.</span>
                  </div>
                </div>

                <div className="flex flex-wrap gap-4">
                  <div className="card flex min-w-0 flex-[999_1_520px] flex-col gap-3 p-4 sm:p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-base font-bold">Objectifs du contrat · cette semaine</h3>
                      <span className="text-[13px] text-muted">Validés par GPS</span>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[540px] border-collapse text-sm">
                        <thead>
                          <tr className="text-left text-muted">
                            <th scope="col" className="py-2 pr-2 font-semibold">Objectif</th>
                            <th scope="col" className="p-2 font-semibold">Véhicule</th>
                            <th scope="col" className="w-[32%] p-2 font-semibold">Avancement</th>
                            <th scope="col" className="py-2 pl-2 font-semibold">Statut</th>
                          </tr>
                        </thead>
                        <tbody>
                          {c.objectives.map((o) => (
                            <tr key={o.id} className="border-t border-line-soft">
                              <td className="py-3 pr-2">{o.label}</td>
                              <td className="p-2 whitespace-nowrap">{vehicleLabel(o.vehicleId)}</td>
                              <td className="p-2">
                                <ProgressBar o={o} />
                                <span className="text-xs text-muted">{formatObjectiveValue(o)} · {objectiveProgress(o)} %</span>
                              </td>
                              <td className="py-3 pl-2"><StatusPill o={o} /></td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <div className="card flex min-w-0 flex-[1_1_280px] flex-col gap-3 p-4 sm:p-5">
                    <h3 className="text-base font-bold">Km par jour</h3>
                    <svg
                      role="img"
                      aria-label={`Kilomètres par jour, exemple : ${c.kmPerDay.map((d) => `${d.day} ${nf.format(d.km)}`).join(", ")}`}
                      viewBox="0 0 315 170"
                      className="block h-auto w-full"
                    >
                      <line x1="0" y1="140" x2="315" y2="140" stroke="#CFD1CB" />
                      {c.kmPerDay.map((d, i) => {
                        const h = Math.round((d.km / maxKm) * 105);
                        const x = 6 + i * 44;
                        const top = d.km === maxKm;
                        return (
                          <g key={d.day}>
                            <rect x={x} y={140 - h} width="32" height={h} rx="4" fill={top ? "#A3192F" : "#16181D"} />
                            <text x={x + 16} y={134 - h} textAnchor="middle" fontSize="10" fontWeight={top ? 700 : 500} fill="#16181D">{nf.format(d.km)}</text>
                            <text x={x + 16} y="158" textAnchor="middle" fontSize="11" fill="#5A5E66">{d.day}</text>
                          </g>
                        );
                      })}
                    </svg>
                    <span className="text-[13px] text-muted">Semaine du {frDay(c.weekStart, { day: "numeric", month: "long" })} au {frDay(weekEnd, { day: "numeric", month: "long" })}</span>
                  </div>
                </div>
              </div>
            </div>
            <p className="text-[13px] text-muted">Exemple : tableau de bord d&apos;une campagne fictive, chiffres inventés pour la démonstration.</p>
          </div>
        </section>

        {/* 2. Rapport hebdomadaire */}
        <section id="rapport" className="scroll-mt-6 py-14 lg:py-20">
          <div className="container-page grid items-start gap-x-14 gap-y-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
            <div className="flex min-w-0 flex-col gap-6 lg:sticky lg:top-6">
              <SectionHead
                n="02"
                title="Le rapport du lundi, dans votre boîte mail."
                text="Chaque lundi à 8 h, les destinataires de la campagne reçoivent le bilan de la semaine écoulée. Pas de connexion nécessaire pour le lire."
              />
              <ul className="flex flex-col gap-3">
                {[
                  "Les kilomètres de la semaine et l'écart avec la semaine précédente",
                  "Les objectifs du contrat atteints, et l'avancement des autres",
                  "Les heures de route, dont les heures de pointe, et les communes traversées",
                  "Ce que nous faisons quand un véhicule a été hors ligne",
                ].map((t) => (
                  <li key={t} className="flex gap-3">
                    <CheckIcon size={20} className="mt-0.5 shrink-0 text-brand" />
                    {t}
                  </li>
                ))}
              </ul>
              <p className="text-[15px] text-muted">
                Ci-contre, le vrai modèle de l&apos;e-mail, rempli avec les chiffres de l&apos;exemple. Il arrive à l&apos;adresse e-mail de votre compte marque.
              </p>
            </div>

            <figure className="flex min-w-0 flex-col overflow-hidden rounded-[8px] border border-line bg-paper">
              <div className="flex flex-col gap-1 border-b border-line px-4 py-3 text-[14px] sm:px-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 font-semibold"><MailIcon className="text-brand" />Ads Auto</span>
                  <ExampleTag />
                </div>
                <span className="text-muted">À : {c.reportRecipients.join(", ")}</span>
                <span className="text-muted first-letter:uppercase">{frDay(reportDay, { weekday: "long", day: "numeric", month: "long" })} · 8 h 00</span>
                <strong className="text-[15px]">{report.subject}</strong>
              </div>
              <iframe
                title="Exemple de rapport hebdomadaire envoyé par e-mail"
                srcDoc={reportHtml}
                sandbox="allow-top-navigation-by-user-activation"
                loading="lazy"
                className="block h-[1180px] w-full border-0 bg-concrete sm:h-[1000px]"
              />
              <figcaption className="border-t border-line px-4 py-2.5 text-[13px] text-muted sm:px-5">Exemple : rapport d&apos;une campagne fictive.</figcaption>
            </figure>
          </div>
        </section>

        {/* 3. Activité hebdomadaire d'un véhicule */}
        <section id="vehicule" className="scroll-mt-6 border-t border-line bg-concrete py-14 lg:py-20">
          <div className="container-page flex flex-col gap-8">
            <SectionHead
              n="03"
              title="Une semaine d'un véhicule, jour par jour."
              text="Ce que le GPS enregistre pour un seul véhicule de la campagne : kilomètres, temps de conduite, communes traversées et objectifs validés."
            />

            <article className="flex flex-col gap-6 rounded-[8px] border border-line bg-paper p-4 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex flex-col gap-3">
                  <PlateTag code={v.code} />
                  <div className="flex flex-col gap-0.5">
                    <h3 className="font-display text-3xl leading-tight font-bold">{v.model}</h3>
                    <span className="text-muted">{v.label} · {v.trade} · conducteur {v.driver}</span>
                  </div>
                </div>
                <div className="flex flex-col items-start gap-2 sm:items-end">
                  <ExampleTag />
                  <span className="tag bg-band-soft text-band">Formule {plan.name}</span>
                  <span className="text-[14px] text-muted sm:text-right">{plan.trackingLabel}</span>
                </div>
              </div>

              <div className="grid gap-6 border-y border-line py-5 lg:grid-cols-[auto_minmax(0,1fr)] lg:items-end">
                <div className="flex flex-col gap-2">
                  <Odometer value={vKm} digits={4} label={`${nf.format(vKm)} kilomètres prouvés cette semaine (exemple)`} />
                  <span className="text-[14px] text-muted">km prouvés du {frDay(c.weekStart, { day: "numeric", month: "short" })} au {frDay(weekEnd, { day: "numeric", month: "short" })}</span>
                </div>
                <dl className="grid grid-cols-2 gap-x-4 gap-y-4 sm:grid-cols-4">
                  {[
                    { dt: "Temps de conduite", dd: formatDuration(vMin) },
                    { dt: "Jours de circulation", dd: `${vActiveDays} / 7` },
                    { dt: "Communes traversées", dd: String(vCommunes.length) },
                    { dt: "Trajets validés", dd: `${vTrajets} / ${trajetObjective?.target ?? vTrajets}` },
                  ].map((k) => (
                    <div key={k.dt} className="flex flex-col gap-0.5 border-l-2 border-line pl-3">
                      <dt className="text-[13px] text-muted">{k.dt}</dt>
                      <dd className="font-display text-[30px] leading-none font-bold tabular-nums">{k.dd}</dd>
                    </div>
                  ))}
                </dl>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] border-collapse text-[15px]">
                  <caption className="pb-3 text-left font-display text-xl font-bold">Activité jour par jour</caption>
                  <thead>
                    <tr className="text-left text-[13px] text-muted">
                      <th scope="col" className="border-b border-ink py-2 pr-3 font-semibold">Jour</th>
                      <th scope="col" className="w-[24%] border-b border-ink px-3 py-2 font-semibold">Km</th>
                      <th scope="col" className="border-b border-ink px-3 py-2 font-semibold">Conduite</th>
                      <th scope="col" className="border-b border-ink px-3 py-2 font-semibold">Communes traversées</th>
                      <th scope="col" className="border-b border-ink py-2 pl-3 font-semibold">{trajetObjective ? "Trajet A → B" : "Objectif"}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {v.days.map((d, i) => (
                      <tr key={d.label} className="border-b border-line align-top">
                        <th scope="row" className="py-3 pr-3 text-left font-semibold whitespace-nowrap">
                          {d.label} <span className="font-normal text-muted">{frDay(addDays(c.weekStart, i), { day: "numeric", month: "short" })}</span>
                        </th>
                        <td className="px-3 py-3">
                          <span className="font-semibold tabular-nums">{nf.format(d.km)} km</span>
                          <div className="mt-1.5 h-1.5 bg-concrete" aria-hidden="true">
                            <div className="h-1.5 bg-ink" style={{ width: `${Math.round((d.km / vMaxKm) * 100)}%` }} />
                          </div>
                        </td>
                        <td className="px-3 py-3 whitespace-nowrap tabular-nums">{formatDuration(d.driveMin)}</td>
                        <td className="px-3 py-3 text-muted">{d.communes.length ? d.communes.join(", ") : "Pas de circulation"}</td>
                        <td className="py-3 pl-3">
                          {d.trajetAt ? (
                            <span className="tag bg-ok-soft text-ok"><FlagIcon size={14} />Validé à {d.trajetAt}</span>
                          ) : (
                            <span className="text-muted">—</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="font-semibold">
                      <th scope="row" className="py-3 pr-3 text-left">Semaine</th>
                      <td className="px-3 py-3 tabular-nums">{nf.format(vKm)} km</td>
                      <td className="px-3 py-3 whitespace-nowrap tabular-nums">{formatDuration(vMin)}</td>
                      <td className="px-3 py-3">{vCommunes.length} communes</td>
                      <td className="py-3 pl-3">{vTrajets} trajets validés</td>
                    </tr>
                  </tfoot>
                </table>
              </div>

              <div className="flex flex-wrap gap-6">
                <div className="flex min-w-0 flex-[999_1_480px] flex-col gap-2">
                  <strong className="font-display text-xl font-bold">Trajet de la semaine</strong>
                  <div className="rounded-lg bg-ink p-3">
                    <LiveMap
                      fleet={[{ vehicleId: v.vehicleId, label: v.label, driver: v.driver, online: true, location: vFleet?.location ?? "", kmToday: v.days[v.days.length - 2]?.km ?? 0, route: v.route }]}
                      zones={c.zones}
                      height={340}
                      animate={false}
                    />
                  </div>
                  <span className="text-[13px] text-muted">Exemple : trajet fictif, positions enregistrées pendant le service. Cercles bleus : zones ciblées au contrat.</span>
                </div>

                <div className="flex min-w-0 flex-[1_1_280px] flex-col gap-5">
                  <div className="flex flex-col gap-2">
                    <strong className="font-display text-xl font-bold">Objectifs validés par le GPS</strong>
                    <ul className="flex flex-col border-b border-line">
                      {vObjectives.map((o) => (
                        <li key={o.id} className="flex flex-col gap-2 border-t border-line py-3">
                          <div className="flex items-start justify-between gap-3">
                            <span>{o.label}</span>
                            <StatusPill o={o} />
                          </div>
                          <ProgressBar o={o} />
                          <span className="text-[13px] text-muted">
                            {formatObjectiveValue(o)} · {o.type === "trajet" ? "validé automatiquement à l'arrivée en zone B" : "validé automatiquement par le GPS"}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="flex flex-col gap-2">
                    <strong className="font-display text-xl font-bold">Communes traversées</strong>
                    <ul className="flex flex-wrap gap-2">
                      {vCommunes.map((name) => (
                        <li key={name} className="tag bg-concrete text-ink">{name}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </article>

            <div className="flex flex-col gap-3 rounded-[8px] border border-line bg-paper p-5 sm:flex-row sm:items-center sm:justify-between">
              <p className="max-w-[44em]">
                <strong>Vous êtes propriétaire du véhicule ?</strong> Vous recevez vos objectifs du jour par e-mail chaque matin à 7 h. Le GPS les valide
                tout seul, vous n&apos;avez rien à cocher. Vos kilomètres du jour et vos paiements sont dans votre espace.
              </p>
              <Link href="/proprietaires" className="btn btn-outline-dark shrink-0">Mettre mon véhicule</Link>
            </div>
          </div>
        </section>

        {/* 4. Comment le GPS prouve les kilomètres */}
        <section id="gps" className="scroll-mt-6 bg-ink py-14 text-paper lg:py-20">
          <div className="container-page flex flex-col gap-10">
            <div className="flex max-w-[820px] flex-col gap-4">
              <h2 className="h-display text-[clamp(32px,4.2vw,52px)]">Comment le GPS prouve les kilomètres.</h2>
              <p className="max-w-[38em] text-lg text-line">
                Personne ne remplit de feuille de route. Les positions arrivent toutes seules et les objectifs se valident automatiquement.
              </p>
            </div>
            <ul className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,250px),1fr))] gap-5">
              {[
                { title: `Formule ${PLANS.essentiel.name}`, text: "Le chauffeur active l'application Traccar Client sur son téléphone pendant son service. Chaque position est enregistrée avec l'heure et la vitesse." },
                { title: `Formule ${PLANS.pro.name} · ${PLAN_IN_DEVELOPMENT.toLowerCase()}`, text: "Un boîtier GPS posé dans le véhicule, sans téléphone. Pas encore disponible : aujourd'hui, le suivi se fait par l'application du chauffeur." },
                { title: "Objectifs validés tout seuls", text: "Kilomètres, passages dans une zone, minutes de stationnement, trajet A → B : chaque position reçue met à jour l'avancement." },
                { title: "Positions protégées", text: "Collectées seulement pour les véhicules en campagne, pendant la campagne, et gardées 13 mois maximum. La marque ne voit pas où un véhicule hors ligne stationne." },
              ].map((b) => (
                <li key={b.title} className="flex flex-col gap-2 border-t-2 border-brand pt-4">
                  <strong className="font-display text-2xl leading-tight font-bold">{b.title}</strong>
                  <span className="text-line">{b.text}</span>
                </li>
              ))}
            </ul>
            <Link href="/confidentialite#gps" className="self-start font-semibold text-paper underline underline-offset-2 hover:text-line">
              Le suivi GPS en détail, dans notre politique de confidentialité
            </Link>
          </div>
        </section>

        {/* Appel final */}
        <section className="py-16 lg:py-24">
          <div className="container-page flex flex-col items-start gap-6">
            <h2 className="h-display max-w-[16em] text-[clamp(36px,5vw,64px)]">Les mêmes écrans, avec vos vrais kilomètres.</h2>
            <p className="max-w-[36em] text-lg text-muted">Dites-nous vos communes et le nombre de véhicules : vous recevez une flotte, des objectifs et un prix sous 24 h.</p>
            <div className="flex flex-wrap gap-3">
              <Link href="/devis" className="btn btn-lg btn-primary">Demander un devis</Link>
              <Link href="/#formules" className="btn btn-lg btn-outline-dark">Voir les formules</Link>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
