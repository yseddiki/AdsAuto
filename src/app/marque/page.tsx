import type { Metadata } from "next";
import Link from "next/link";
import { Logo, DemoBanner } from "@/components/site-chrome";
import { FileIcon, FlagIcon, GridIcon, MailIcon, MapIcon, TruckIcon } from "@/components/icons";
import { LiveMap } from "@/components/live-map";
import { ProgressBar, StatusPill } from "@/components/objective-status";
import { campaign as c, formatObjectiveValue, isReached, nf, objectiveProgress } from "@/lib/mock";

export const metadata: Metadata = { title: "Tableau de bord marque" };
export const dynamic = "force-dynamic";

const fmtDate = (iso: string) => new Date(iso).toLocaleDateString("fr-BE", { day: "numeric", month: "short", year: "numeric" });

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
  { href: "/apercu-emails/marque", label: "Rapports", Icon: MailIcon },
  { href: "#contrat", label: "Contrat", Icon: FileIcon },
];

export default function BrandDashboard() {
  const reached = c.objectives.filter(isReached).length;
  const pctReached = Math.round((reached / c.objectives.length) * 100);
  const delta = Math.round(((c.kmThisWeek - c.kmLastWeek) / c.kmLastWeek) * 100);
  const online = c.fleet.filter((f) => f.online).length;
  const maxKm = Math.max(...c.kmPerDay.map((d) => d.km));
  const best = c.kmPerDay.find((d) => d.km === maxKm)!;
  const vehicleLabel = (id: string) => c.fleet.find((f) => f.vehicleId === id)?.label ?? id;

  return (
    <>
      <DemoBanner />
      <div className="flex min-h-screen flex-wrap bg-surface text-[15px] leading-[22px]">
        <aside className="flex max-w-full flex-[1_1_240px] flex-col gap-7 bg-asphalt px-4 py-6 text-surface lg:max-w-[260px]">
          <div className="px-2"><Logo size={24} /></div>
          <nav aria-label="Espace marque" className="flex flex-col gap-1">
            {NAV.map(({ href, label, Icon, active }) => (
              <Link key={label} href={href} aria-current={active ? "page" : undefined} className={`flex min-h-11 items-center gap-2.5 rounded-[10px] px-3 ${active ? "bg-signal font-bold text-asphalt" : "text-surface hover:bg-asphalt-2"}`}>
                <Icon />
                {label}
              </Link>
            ))}
          </nav>
          <div className="mt-auto flex items-center gap-2.5 rounded-xl bg-asphalt-2 p-3">
            <span className="inline-flex size-9 items-center justify-center rounded-full bg-route-bright font-extrabold text-asphalt">{c.brandInitials}</span>
            <div className="flex flex-col"><strong className="text-sm">{c.brand}</strong><span className="text-xs text-line">Compte marque</span></div>
          </div>
        </aside>

        <main className="flex min-w-0 flex-[999_1_640px] flex-col gap-6 px-[clamp(16px,3vw,40px)] pt-7 pb-14">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="flex flex-col gap-1.5">
              <span className="text-[13px] text-muted">Campagne en cours · {fmtDate(c.start)} → {fmtDate(c.end)} · semaine {c.weekNumber}/{c.weekCount}</span>
              <h1 className="font-display text-[34px] leading-[38px] font-black tracking-[-0.02em]">{c.name}</h1>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-route-soft px-3 py-1.5 text-[13px] font-bold text-route">
                <span className="size-2 animate-pulse rounded-full bg-route" />
                {online} véhicules en circulation
              </span>
              <Link href="/apercu-emails/marque" className="btn btn-dark">Voir le dernier rapport</Link>
            </div>
          </div>

          {/* KPIs */}
          <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-4">
            <div className="flex flex-col gap-1 rounded-2xl bg-signal p-5">
              <span className="text-[13px] font-semibold">Km cette semaine</span>
              <span className="font-display text-[40px] leading-[44px] font-black">{nf.format(c.kmThisWeek)}</span>
              <span className="text-[13px]">{delta >= 0 ? "+" : ""}{delta} % vs semaine dernière</span>
            </div>
            <div className="card flex flex-col gap-1 p-5">
              <span className="text-[13px] font-semibold text-muted">Objectifs atteints</span>
              <span className="font-display text-[40px] leading-[44px] font-black">{reached}<span className="text-2xl text-muted"> / {c.objectives.length}</span></span>
              <div className="h-2 rounded-full bg-line-soft"><div className="h-2 rounded-full bg-route" style={{ width: `${pctReached}%` }} /></div>
            </div>
            <div className="card flex flex-col gap-1 p-5">
              <span className="text-[13px] font-semibold text-muted">Heures de circulation</span>
              <span className="font-display text-[40px] leading-[44px] font-black">{c.hoursThisWeek} h</span>
              <span className="text-[13px] text-muted">dont {c.peakHours} h en heure de pointe</span>
            </div>
            <div className="card flex flex-col gap-1 p-5">
              <span className="text-[13px] font-semibold text-muted">Communes couvertes</span>
              <span className="font-display text-[40px] leading-[44px] font-black">{c.communesCovered}</span>
              <span className="text-[13px] text-muted">dont les {c.communesTargeted} communes ciblées</span>
            </div>
          </div>

          {/* MAP + FLEET */}
          <div id="carte" className="flex scroll-mt-6 flex-wrap gap-4">
            <div className="flex min-w-0 flex-[999_1_520px] flex-col gap-3 rounded-[20px] bg-asphalt p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-surface">
                <strong className="text-base">Carte en direct</strong>
                <div className="flex flex-wrap gap-4 text-[13px] text-line">
                  <span className="inline-flex items-center gap-1.5"><span className="h-1 w-[18px] rounded-full bg-route-bright" />Trajet du jour</span>
                  <span className="inline-flex items-center gap-1.5"><span className="size-3 rounded-full border-2 border-surface bg-signal" />Véhicule</span>
                  <span className="inline-flex items-center gap-1.5"><span className="size-3 rounded-full bg-signal/40" />Zone ciblée</span>
                  <span className="inline-flex items-center gap-1.5"><span className="size-3 rounded-full border-2 border-surface bg-danger" />Hors ligne</span>
                </div>
              </div>
              <LiveMap fleet={c.fleet} zones={c.zones} height={440} />
            </div>
            <div className="card flex min-w-0 flex-[1_1_300px] flex-col gap-1 rounded-[20px] p-[18px]">
              <strong className="mb-1 text-base">Flotte · temps réel</strong>
              <ul className="flex flex-col">
                {c.fleet.map((f) => (
                  <li key={f.vehicleId} className="flex items-center gap-2.5 border-b border-line-soft py-2.5 last:border-0">
                    <span className={`size-2.5 shrink-0 rounded-full ${f.online ? "bg-route" : "bg-danger"}`} aria-label={f.online ? "En ligne" : "Hors ligne"} />
                    <div className="flex flex-1 flex-col">
                      <strong className="text-sm">{f.label} · {f.driver}</strong>
                      <span className={`text-[13px] ${f.online ? "text-muted" : "text-danger"}`}>{f.location}</span>
                    </div>
                    <span className="text-[13px] font-semibold">{f.kmToday} km</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* OBJECTIVES + SIDE */}
          <div className="flex flex-wrap gap-4">
            <div id="objectifs" className="card flex min-w-0 flex-[999_1_560px] scroll-mt-6 flex-col gap-3 rounded-[20px] p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-bold">Objectifs du contrat · cette semaine</h2>
                <span className="text-[13px] text-muted">Validés automatiquement par GPS</span>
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
                          <span className="text-xs text-muted">{formatObjectiveValue(o)} · {objectiveProgress(o)} %</span>
                        </td>
                        <td className="py-3 pl-2"><StatusPill o={o} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="flex min-w-0 flex-[1_1_320px] flex-col gap-4">
              <div className="card flex flex-col gap-3 rounded-[20px] p-5">
                <h2 className="text-base font-bold">Km par jour</h2>
                <svg role="img" aria-label={`Kilomètres par jour : ${c.kmPerDay.map((d) => `${d.day} ${d.km}`).join(", ")}`} viewBox="0 0 300 160" className="block h-auto w-full">
                  <line x1="0" y1="130" x2="300" y2="130" stroke="#DAD8D0" />
                  {c.kmPerDay.map((d, i) => {
                    const h = Math.round((d.km / maxKm) * 100);
                    const x = 8 + i * 42;
                    return (
                      <g key={d.day}>
                        <rect x={x} y={130 - h} width="30" height={h} rx="4" fill={d === best ? "#FFB81C" : "#15171C"} />
                        <text x={x + 15} y="148" textAnchor="middle" fontSize="11" fill="#5B5F67">{d.day[0]}</text>
                        {d === best && <text x={x + 15} y={124 - h} textAnchor="middle" fontSize="11" fontWeight="700" fill="#15171C">{nf.format(d.km)}</text>}
                      </g>
                    );
                  })}
                </svg>
              </div>
              <div className="flex flex-col gap-2.5 rounded-[20px] bg-asphalt p-5 text-surface">
                <span className="inline-flex items-center gap-2 font-bold"><MailIcon className="text-signal" />Prochain rapport</span>
                <span className="font-display text-xl font-extrabold first-letter:uppercase">{nextMonday()} · 8 h 00</span>
                <span className="text-sm text-line">Envoyé à {c.reportRecipients[0]}{c.reportRecipients.length > 1 ? ` et ${c.reportRecipients.length - 1} autre${c.reportRecipients.length > 2 ? "s" : ""}` : ""}</span>
                <Link href="/apercu-emails/marque" className="text-sm font-semibold text-signal hover:underline">Voir l&apos;aperçu du rapport</Link>
              </div>
              <div id="contrat" className="card flex scroll-mt-6 flex-col gap-2.5 rounded-[20px] p-5">
                <div className="flex items-center justify-between gap-2"><h2 className="text-base font-bold">Contrat {c.contractRef}</h2><span className="rounded-full bg-route-soft px-2.5 py-0.5 text-[13px] font-bold text-route">Signé</span></div>
                <span className="text-sm text-muted">Signé électroniquement (DocuSign) le {fmtDate(c.signedAt)} · {c.fleet.length} véhicules · {c.objectives.length} objectifs / semaine</span>
              </div>
            </div>
          </div>
          <span className="text-xs text-muted">Toutes les données affichées sont des exemples.</span>
        </main>
      </div>
    </>
  );
}
