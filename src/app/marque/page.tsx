import type { Metadata } from "next";
import Link from "next/link";
import { eq } from "drizzle-orm";
import { Logo, DemoBanner } from "@/components/site-chrome";
import { FileIcon, FlagIcon, GridIcon, MailIcon, MapIcon, TruckIcon } from "@/components/icons";
import { LiveMap } from "@/components/live-map";
import { LogoutButton } from "@/components/logout";
import { ProgressBar, StatusPill } from "@/components/objective-status";
import { requireRole } from "@/lib/auth";
import { getActiveCampaignIdForBrand, getCampaignView } from "@/lib/data";
import { getDb, schema as s } from "@/lib/db";
import { formatObjectiveValue, frDay, isReached, nf, objectiveProgress } from "@/lib/format";

export const metadata: Metadata = { title: "Tableau de bord marque" };
export const dynamic = "force-dynamic";

function nextMonday(from = new Date()) {
  const d = new Date(from);
  d.setDate(d.getDate() + ((8 - d.getDay()) % 7 || 7));
  return d.toLocaleDateString("fr-BE", { weekday: "long", day: "numeric", month: "short" });
}

const NAV = [
  { href: "#", label: "Vue d'ensemble", Icon: GridIcon, active: true },
  { href: "#carte", label: "Carte en direct", Icon: MapIcon },
  { href: "#objectifs", label: "Objectifs", Icon: () => <FlagIcon filled={false} /> },
  { href: "/vehicules", label: "Véhicules", Icon: TruckIcon },
  { href: "/marque/rapport", label: "Dernier rapport", Icon: MailIcon },
  { href: "#contrat", label: "Contrat", Icon: FileIcon },
];

function Shell({ brand, initials, children }: { brand: string; initials: string; children: React.ReactNode }) {
  return (
    <>
      <DemoBanner />
      <div className="flex min-h-screen flex-wrap bg-concrete text-[15px] leading-[22px]">
        <aside className="flex max-w-full flex-[1_1_240px] flex-col gap-7 bg-ink px-4 py-6 text-paper lg:max-w-[260px]">
          <div className="px-2"><Logo width={132} /></div>
          <nav aria-label="Espace marque" className="flex flex-col gap-1">
            {NAV.map(({ href, label, Icon, active }) => (
              <Link key={label} href={href} prefetch={false} aria-current={active ? "page" : undefined} className={`flex min-h-11 items-center gap-2.5 rounded-[4px] px-3 ${active ? "bg-paper font-semibold text-ink" : "text-paper hover:bg-ink-2"}`}>
                <Icon />
                {label}
              </Link>
            ))}
          </nav>
          <div className="mt-auto flex flex-col gap-2">
            <div className="flex items-center gap-2.5 rounded-[4px] bg-ink-2 p-3">
              <span className="inline-flex size-9 items-center justify-center rounded-[4px] bg-brand font-bold text-paper">{initials}</span>
              <div className="flex flex-col"><strong className="text-sm">{brand}</strong><span className="text-xs text-line">Compte marque</span></div>
            </div>
            <LogoutButton className="min-h-10 w-full rounded-[4px] px-3 text-left text-sm text-line hover:bg-ink-2" />
          </div>
        </aside>
        <main className="flex min-w-0 flex-[999_1_640px] flex-col gap-6 px-[clamp(16px,3vw,40px)] pt-7 pb-14">{children}</main>
      </div>
    </>
  );
}

export default async function BrandDashboard() {
  const user = await requireRole("marque", "/marque");
  const db = await getDb();
  const brand = user.brandId ? await db.query.brands.findFirst({ where: eq(s.brands.id, user.brandId) }) : undefined;
  const brandName = brand?.name ?? "Ma marque";
  const campaignId = user.brandId ? await getActiveCampaignIdForBrand(user.brandId) : null;
  const c = campaignId ? await getCampaignView(campaignId) : null;
  const initials = brandName.split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("");

  if (!c) {
    return (
      <Shell brand={brandName} initials={initials}>
        <div className="card flex max-w-2xl flex-col items-start gap-4 p-8">
          <h1 className="h-display text-4xl">Bienvenue, {brandName}.</h1>
          <p className="text-lg text-muted">
            Vous n&apos;avez pas encore de campagne en cours. Dès que votre contrat est signé, vous verrez ici vos véhicules sur la carte, vos objectifs et vos kilomètres en temps réel.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link href="/devis" className="btn btn-lg btn-primary">Demander un devis</Link>
            <Link href="/vehicules" className="btn btn-lg btn-outline-dark">Voir les véhicules</Link>
          </div>
        </div>
      </Shell>
    );
  }

  const reached = c.objectives.filter(isReached).length;
  const pctReached = c.objectives.length ? Math.round((reached / c.objectives.length) * 100) : 0;
  const delta = c.kmLastWeek ? Math.round(((c.kmThisWeek - c.kmLastWeek) / c.kmLastWeek) * 100) : null;
  const online = c.fleet.filter((f) => f.online).length;
  const maxKm = Math.max(1, ...c.kmPerDay.map((d) => d.km));
  const best = c.kmPerDay.reduce((a, d) => (d.km > a.km ? d : a), c.kmPerDay[0]!);
  const vehicleLabel = (code: string) => c.fleet.find((f) => f.vehicleId === code)?.label ?? code;

  return (
    <Shell brand={c.brand} initials={c.brandInitials}>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1.5">
          <span className="text-[14px] text-muted">Campagne en cours du {frDay(c.start)} au {frDay(c.end)}, semaine {c.weekNumber} sur {c.weekCount}</span>
          <h1 className="h-display text-[40px]">{c.name}</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="tag bg-ok-soft py-1.5 text-ok">
            <span className="size-2 rounded-full bg-ok" />
            {online} véhicule{online > 1 ? "s" : ""} en circulation
          </span>
          <Link href="/marque/rapport" prefetch={false} className="btn btn-dark">Voir le dernier rapport</Link>
        </div>
      </div>

      <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-4">
        <div className="flex flex-col gap-1 rounded-[8px] bg-ink p-5 text-paper">
          <span className="text-[13px] font-semibold text-line">Km cette semaine</span>
          <span className="font-display text-[40px] leading-[44px] font-bold tabular-nums">{nf.format(c.kmThisWeek)}</span>
          <span className="text-[13px] text-line">{delta === null ? "Première semaine" : `${delta >= 0 ? "+" : ""}${delta} % vs même jour semaine dernière`}</span>
        </div>
        <div className="card flex flex-col gap-1 p-5">
          <span className="text-[13px] font-semibold text-muted">Objectifs atteints</span>
          <span className="font-display text-[40px] leading-[44px] font-bold tabular-nums">{reached}<span className="text-2xl text-muted"> / {c.objectives.length}</span></span>
          <div className="h-2 bg-concrete"><div className="h-2 bg-ok" style={{ width: `${pctReached}%` }} /></div>
        </div>
        <div className="card flex flex-col gap-1 p-5">
          <span className="text-[13px] font-semibold text-muted">Heures de circulation</span>
          <span className="font-display text-[40px] leading-[44px] font-bold tabular-nums">{c.hoursThisWeek} h</span>
          <span className="text-[13px] text-muted">dont {c.peakHours} h en heure de pointe</span>
        </div>
        <div className="card flex flex-col gap-1 p-5">
          <span className="text-[13px] font-semibold text-muted">Communes traversées</span>
          <span className="font-display text-[40px] leading-[44px] font-bold tabular-nums">{c.communesCovered}</span>
          <span className="text-[13px] text-muted">{c.communesTargeted} communes ciblées au contrat</span>
        </div>
      </div>

      <div id="carte" className="flex scroll-mt-6 flex-wrap gap-4">
        <div className="flex min-w-0 flex-[999_1_520px] flex-col gap-3 rounded-[8px] bg-ink p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-paper">
            <strong className="text-base">Carte en direct</strong>
            <div className="flex flex-wrap gap-4 text-[13px] text-line">
              <span className="inline-flex items-center gap-1.5"><span className="h-1 w-[18px] bg-brand" />Trajet du jour</span>
              <span className="inline-flex items-center gap-1.5"><span className="size-3 rounded-full border-2 border-ink-line bg-paper" />Véhicule</span>
              <span className="inline-flex items-center gap-1.5"><span className="size-3 rounded-full border border-band-soft bg-band" />Zone ciblée</span>
              <span className="inline-flex items-center gap-1.5"><span className="size-3 rounded-full border-2 border-paper bg-muted" />Hors ligne</span>
            </div>
          </div>
          <LiveMap fleet={c.fleet.filter((f) => f.route.length > 0)} zones={c.zones} height={440} />
        </div>
        <div className="card flex min-w-0 flex-[1_1_300px] flex-col gap-1 p-[18px]">
          <strong className="mb-1 text-base">Flotte en temps réel</strong>
          <ul className="flex flex-col">
            {c.fleet.map((f) => (
              <li key={f.vehicleId} className="flex items-center gap-2.5 border-b border-line-soft py-2.5 last:border-0">
                <span className={`size-2.5 shrink-0 rounded-full ${f.online ? "bg-ok" : "bg-danger"}`} aria-label={f.online ? "En ligne" : "Hors ligne"} />
                <div className="flex flex-1 flex-col">
                  <strong className="text-sm">{f.label}, {f.driver}</strong>
                  <span className={`text-[13px] ${f.online ? "text-muted" : "text-danger"}`}>{f.location}</span>
                </div>
                <span className="text-[13px] font-semibold tabular-nums">{f.kmToday} km</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="flex flex-wrap gap-4">
        <div id="objectifs" className="card flex min-w-0 flex-[999_1_560px] scroll-mt-6 flex-col gap-3 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold">Objectifs du contrat cette semaine</h2>
            <span className="text-[13px] text-muted">Validés par GPS</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] border-collapse text-sm">
              <thead>
                <tr className="text-left text-muted">
                  <th scope="col" className="py-2 pr-2 font-semibold">Objectif</th>
                  <th scope="col" className="p-2 font-semibold">Véhicule</th>
                  <th scope="col" className="w-[34%] p-2 font-semibold">Progression</th>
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
                      <span className="text-xs text-muted tabular-nums">{formatObjectiveValue(o)}, {objectiveProgress(o)} %</span>
                    </td>
                    <td className="py-3 pl-2"><StatusPill o={o} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="flex min-w-0 flex-[1_1_320px] flex-col gap-4">
          <div className="card flex flex-col gap-3 p-5">
            <h2 className="text-base font-bold">Km par jour</h2>
            <svg role="img" aria-label={`Kilomètres par jour : ${c.kmPerDay.map((d) => `${d.day} ${d.km}`).join(", ")}`} viewBox="0 0 300 160" className="block h-auto w-full">
              <line x1="0" y1="130" x2="300" y2="130" stroke="#CFD1CB" />
              {c.kmPerDay.map((d, i) => {
                const h = Math.round((d.km / maxKm) * 100);
                const x = 8 + i * 42;
                const top = d === best && d.km > 0;
                return (
                  <g key={d.day}>
                    <rect x={x} y={130 - h} width="30" height={h} rx="2" fill={top ? "#A3192F" : "#16181D"} />
                    <text x={x + 15} y="148" textAnchor="middle" fontSize="11" fill="#5A5E66">{d.day[0]}</text>
                    {top && <text x={x + 15} y={124 - h} textAnchor="middle" fontSize="11" fontWeight="700" fill="#16181D">{nf.format(d.km)}</text>}
                  </g>
                );
              })}
            </svg>
          </div>
          <div className="flex flex-col gap-2.5 rounded-[8px] bg-ink p-5 text-paper">
            <span className="inline-flex items-center gap-2 font-bold"><MailIcon />Prochain rapport</span>
            <span className="font-display text-xl font-bold first-letter:uppercase">{nextMonday()}, 8 h 00</span>
            <span className="text-sm text-line">
              {c.reportRecipients.length ? `Envoyé à ${c.reportRecipients[0]}${c.reportRecipients.length > 1 ? ` et ${c.reportRecipients.length - 1} autre${c.reportRecipients.length > 2 ? "s" : ""}` : ""}` : "Aucun destinataire configuré"}
            </span>
            <Link href="/marque/rapport" prefetch={false} className="text-sm font-semibold text-paper underline underline-offset-2">Voir le dernier rapport</Link>
          </div>
          <div id="contrat" className="card flex scroll-mt-6 flex-col gap-2.5 p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold">Contrat {c.contractRef}</h2>
              <span className={`tag ${c.signedAt ? "bg-ok-soft text-ok" : "bg-brand-soft text-brand"}`}>{c.signedAt ? "Signé" : "À signer"}</span>
            </div>
            <span className="text-sm text-muted">
              {c.signedAt ? `Signé électroniquement le ${frDay(c.signedAt)}` : "En attente de signature"}. {c.fleet.length} véhicules, {c.objectives.length} objectifs par semaine.
            </span>
          </div>
        </div>
      </div>
      {user.isDemo && <span className="text-xs text-muted">Compte de démonstration : toutes les données affichées sont des exemples.</span>}
    </Shell>
  );
}
