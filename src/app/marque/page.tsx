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
  { href: "/commander", label: "Nouvelle campagne", Icon: GridIcon },
];

const ORDER_STATUS: Record<string, string> = {
  "a-signer": "Contrat à signer",
  "a-payer": "Paiement à effectuer",
  "en-preparation": "Flocage en préparation",
  active: "Active",
  terminee: "Terminée",
  annulee: "Annulée",
  brouillon: "Brouillon",
};

async function Orders({ brandId }: { brandId: string }) {
  const db = await getDb();
  const rows = await db.query.campaigns.findMany({
    where: (c, { and, eq, inArray }) => and(eq(c.brandId, brandId), inArray(c.status, ["a-signer", "a-payer", "en-preparation"])),
    orderBy: (c, { desc }) => [desc(c.createdAt)],
  });
  if (!rows.length) return null;
  return (
    <section className="card flex flex-col gap-2 rounded-[20px] p-5">
      <h2 className="text-base font-bold">Mes commandes en cours</h2>
      <ul className="flex flex-col">
        {rows.map((c) => (
          <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-line-soft py-2.5 last:border-0">
            <span><strong>{c.contractRef}</strong> · {c.vehicleCount} véhicule{c.vehicleCount > 1 ? "s" : ""} · {c.cities.join(", ")}</span>
            <span className="flex items-center gap-3">
              <span className="rounded-full bg-signal-soft px-2.5 py-0.5 text-[13px] font-bold text-signal-ink">{ORDER_STATUS[c.status]}</span>
              <Link href={`/commandes/${c.id}`} className="text-sm font-semibold text-signal-ink underline">Suivre</Link>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Shell({ brand, initials, children }: { brand: string; initials: string; children: React.ReactNode }) {
  return (
    <>
      <DemoBanner />
      <div className="flex min-h-screen flex-wrap bg-surface text-[15px] leading-[22px]">
        <aside className="flex max-w-full flex-[1_1_240px] flex-col gap-7 bg-asphalt px-4 py-6 text-surface lg:max-w-[260px]">
          <div className="px-2"><Logo size={24} /></div>
          <nav aria-label="Espace marque" className="flex flex-col gap-1">
            {NAV.map(({ href, label, Icon, active }) => (
              <Link key={label} href={href} prefetch={false} aria-current={active ? "page" : undefined} className={`flex min-h-11 items-center gap-2.5 rounded-[10px] px-3 ${active ? "bg-signal font-bold text-asphalt" : "text-surface hover:bg-asphalt-2"}`}>
                <Icon />
                {label}
              </Link>
            ))}
          </nav>
          <div className="mt-auto flex flex-col gap-2">
            <div className="flex items-center gap-2.5 rounded-xl bg-asphalt-2 p-3">
              <span className="inline-flex size-9 items-center justify-center rounded-full bg-route-bright font-extrabold text-asphalt">{initials}</span>
              <div className="flex flex-col"><strong className="text-sm">{brand}</strong><span className="text-xs text-line">Compte marque</span></div>
            </div>
            <LogoutButton className="min-h-10 w-full rounded-[10px] px-3 text-left text-sm text-line hover:bg-asphalt-2" />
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
        <div className="card flex max-w-2xl flex-col items-start gap-4 rounded-[20px] p-8">
          <h1 className="h-display text-4xl">Bienvenue, {brandName}.</h1>
          <p className="text-lg text-muted">
            Pas encore de campagne en route. Dès la pose du flocage, vous verrez ici vos véhicules sur la carte, vos objectifs et vos kilomètres en temps réel.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link href="/commander" className="btn btn-lg btn-signal font-bold">Commander une campagne</Link>
            <Link href="/vehicules" className="btn btn-lg btn-outline-dark">Voir les véhicules</Link>
          </div>
        </div>
        {user.brandId && <Orders brandId={user.brandId} />}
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
          <span className="text-[13px] text-muted">Campagne en cours · {frDay(c.start)} → {frDay(c.end)} · semaine {c.weekNumber}/{c.weekCount}</span>
          <h1 className="font-display text-[34px] leading-[38px] font-black tracking-[-0.02em]">{c.name}</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-route-soft px-3 py-1.5 text-[13px] font-bold text-route">
            <span className="size-2 animate-pulse rounded-full bg-route" />
            {online} véhicule{online > 1 ? "s" : ""} en circulation
          </span>
          <Link href="/marque/rapport" prefetch={false} className="btn btn-dark">Voir le dernier rapport</Link>
        </div>
      </div>

      {user.brandId && <Orders brandId={user.brandId} />}

      <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-4">
        <div className="flex flex-col gap-1 rounded-2xl bg-signal p-5">
          <span className="text-[13px] font-semibold">Km cette semaine</span>
          <span className="font-display text-[40px] leading-[44px] font-black">{nf.format(c.kmThisWeek)}</span>
          <span className="text-[13px]">{delta === null ? "Première semaine" : `${delta >= 0 ? "+" : ""}${delta} % vs même jour semaine dernière`}</span>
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
          <span className="text-[13px] font-semibold text-muted">Communes traversées</span>
          <span className="font-display text-[40px] leading-[44px] font-black">{c.communesCovered}</span>
          <span className="text-[13px] text-muted">{c.communesTargeted} communes ciblées au contrat</span>
        </div>
      </div>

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
          <LiveMap fleet={c.fleet.filter((f) => f.route.length > 0)} zones={c.zones} height={440} animate={user.isDemo} />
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

      <div className="flex flex-wrap gap-4">
        <div id="objectifs" className="card flex min-w-0 flex-[999_1_560px] scroll-mt-6 flex-col gap-3 rounded-[20px] p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold">Objectifs du contrat · cette semaine</h2>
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
                const top = d === best && d.km > 0;
                return (
                  <g key={d.day}>
                    <rect x={x} y={130 - h} width="30" height={h} rx="4" fill={top ? "#FFB81C" : "#15171C"} />
                    <text x={x + 15} y="148" textAnchor="middle" fontSize="11" fill="#5B5F67">{d.day[0]}</text>
                    {top && <text x={x + 15} y={124 - h} textAnchor="middle" fontSize="11" fontWeight="700" fill="#15171C">{nf.format(d.km)}</text>}
                  </g>
                );
              })}
            </svg>
          </div>
          <div className="flex flex-col gap-2.5 rounded-[20px] bg-asphalt p-5 text-surface">
            <span className="inline-flex items-center gap-2 font-bold"><MailIcon className="text-signal" />Prochain rapport</span>
            <span className="font-display text-xl font-extrabold first-letter:uppercase">{nextMonday()} · 8 h 00</span>
            <span className="text-sm text-line">
              {c.reportRecipients.length ? `Envoyé à ${c.reportRecipients[0]}${c.reportRecipients.length > 1 ? ` et ${c.reportRecipients.length - 1} autre${c.reportRecipients.length > 2 ? "s" : ""}` : ""}` : "Aucun destinataire configuré"}
            </span>
            <Link href="/marque/rapport" prefetch={false} className="text-sm font-semibold text-signal hover:underline">Voir le dernier rapport</Link>
          </div>
          <div id="contrat" className="card flex scroll-mt-6 flex-col gap-2.5 rounded-[20px] p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold">Contrat {c.contractRef}</h2>
              <span className={`rounded-full px-2.5 py-0.5 text-[13px] font-bold ${c.signedAt ? "bg-route-soft text-route" : "bg-signal-soft text-signal-ink"}`}>{c.signedAt ? "Signé" : "À signer"}</span>
            </div>
            <span className="text-sm text-muted">
              {c.signedAt ? `Signé électroniquement le ${frDay(c.signedAt)}` : "En attente de signature"} · {c.fleet.length} véhicules · {c.objectives.length} objectifs / semaine
            </span>
          </div>
        </div>
      </div>
      {user.isDemo && <span className="text-xs text-muted">Compte de démonstration : toutes les données affichées sont des exemples.</span>}
    </Shell>
  );
}
