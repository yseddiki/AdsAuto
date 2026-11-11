import type { Metadata } from "next";
import Link from "next/link";
import { and, desc, eq, inArray, lte, sql } from "drizzle-orm";
import { getDb, schema as s } from "@/lib/db";
import { vatTerms } from "@/lib/config";
import { LEAD_FOLLOW_UP_STATUSES } from "@/lib/owner-leads";
import { frDay, todayBrussels } from "@/lib/format";
import { PROSPECT_STATUS, PROSPECT_STATUSES, effectiveStatus } from "@/lib/sales";
import { computePayouts, previousMonth } from "@/lib/payouts";
import { SILENT_WORKING_DAYS, listSilentVehicles } from "@/lib/inactivity";
import { Empty, PageHead, Pill, Section, Stat, money } from "./ui";

export const metadata: Metadata = { title: "Aujourd'hui" };
export const dynamic = "force-dynamic";

type Todo = { href: string; title: string; detail: string; tone: "danger" | "signal" | "default"; testId: string };

export default async function AdminHome() {
  const db = await getDb();
  const today = todayBrussels();

  const [active, prospects, proposals, prepCampaigns, unpaid, pendingVehicles, newQuotes, toPay, available, activity, leads] = await Promise.all([
    // Campagnes de test exclues des revenus et des marges.
    db.select().from(s.campaigns).where(and(eq(s.campaigns.status, "active"), eq(s.campaigns.isTest, false))),
    db.select().from(s.prospects).orderBy(s.prospects.nextActionOn),
    db.select().from(s.proposals).orderBy(desc(s.proposals.createdAt)),
    db.query.campaigns.findMany({ where: eq(s.campaigns.status, "en-preparation"), with: { brand: true, vehicles: true } }),
    db.query.campaigns.findMany({ where: eq(s.campaigns.status, "a-payer"), with: { brand: true } }),
    db.select({ n: sql<number>`count(*)::int` }).from(s.vehicles).where(eq(s.vehicles.status, "en-verification")),
    db.select({ n: sql<number>`count(*)::int` }).from(s.quoteRequests).where(eq(s.quoteRequests.status, "nouvelle")),
    db.select({ n: sql<number>`count(*)::int`, cents: sql<number>`coalesce(sum(${s.payouts.amountCents}),0)::int` }).from(s.payouts).where(eq(s.payouts.status, "a-payer")),
    db.select({ n: sql<number>`count(*)::int` }).from(s.vehicles).where(eq(s.vehicles.status, "disponible")),
    db
      .select({ a: s.prospectActivities, company: s.prospects.company, pid: s.prospects.id })
      .from(s.prospectActivities)
      .innerJoin(s.prospects, eq(s.prospects.id, s.prospectActivities.prospectId))
      .orderBy(desc(s.prospectActivities.createdAt))
      .limit(8),
    db
      .select({
        fresh: sql<number>`count(*) filter (where ${s.ownerLeads.status} = 'nouveau')::int`,
        // Même règle que /admin/candidats (isLeadDue) : statuts LEAD_FOLLOW_UP_STATUSES, date de prochain contact atteinte.
        due: sql<number>`count(*) filter (where ${s.ownerLeads.nextContactOn} <= ${today} and ${inArray(s.ownerLeads.status, LEAD_FOLLOW_UP_STATUSES)})::int`,
      })
      .from(s.ownerLeads),
  ]);

  // Revenus et coûts mensuels des campagnes actives
  const activeIds = active.map((c) => c.id);
  const offerCosts = activeIds.length
    ? await db
        .select({ cents: sql<number>`coalesce(sum(${s.offers.monthlyAmountCents}),0)::int` })
        .from(s.offers)
        .where(and(inArray(s.offers.campaignId, activeIds), eq(s.offers.status, "acceptee")))
    : [{ cents: 0 }];
  const mrr = active.reduce((a, c) => a + (c.monthlyPriceCents ?? 0) * c.vehicleCount, 0);
  const ownerCost = offerCosts[0]?.cents ?? 0;
  const openProposals = proposals.filter((p) => ["envoyee", "vue"].includes(effectiveStatus(p, today)));
  const pipeline = openProposals.reduce((a, p) => a + p.monthlyPriceCents * p.vehicleCount, 0);
  const answered = proposals.filter((p) => p.status === "acceptee" || p.status === "refusee");
  const winRate = answered.length ? Math.round((answered.filter((p) => p.status === "acceptee").length / answered.length) * 100) : null;

  // Liste des choses à faire, de la plus urgente à la moins urgente
  const todos: Todo[] = [];
  for (const c of prepCampaigns) {
    const linked = c.vehicles.length;
    const toPlan = c.vehicles.filter((v) => v.wrapStatus === "a-planifier").length;
    const late = c.wrapDeadline && c.wrapDeadline < today;
    if (linked < c.vehicleCount)
      todos.push({ href: `/admin/campagnes/${c.id}`, title: `${c.brand.name} : trouver ${c.vehicleCount - linked} véhicule(s)`, detail: `Signé et payé · ${linked}/${c.vehicleCount} véhicules${c.wrapDeadline ? ` · pose avant le ${frDay(c.wrapDeadline, { day: "numeric", month: "short" })}` : ""}`, tone: late ? "danger" : "signal", testId: "todo-vehicles" });
    if (toPlan)
      todos.push({ href: `/admin/campagnes/${c.id}#flocage`, title: `${c.brand.name} : planifier ${toPlan} flocage(s)`, detail: "Choisir le floqueur, la date et le lieu", tone: late ? "danger" : "signal", testId: "todo-wrap" });
    if (linked >= c.vehicleCount && c.vehicles.every((v) => v.wrapStatus === "pose"))
      todos.push({ href: `/admin/campagnes/${c.id}`, title: `${c.brand.name} : démarrer la campagne`, detail: "Tous les flocages sont posés", tone: "signal", testId: "todo-start" });
  }
  for (const p of prospects.filter((p) => p.nextActionOn && p.nextActionOn <= today && !["gagne", "perdu"].includes(p.status)).slice(0, 8)) {
    todos.push({ href: `/admin/prospects/${p.id}`, title: `${p.company} : ${p.nextAction ?? "relancer"}`, detail: `${PROSPECT_STATUS[p.status].label}${p.nextActionOn! < today ? ` · en retard depuis le ${frDay(p.nextActionOn!, { day: "numeric", month: "short" })}` : " · aujourd'hui"}${p.phone ? ` · ${p.phone}` : ""}`, tone: p.nextActionOn! < today ? "danger" : "default", testId: "todo-prospect" });
  }
  for (const p of openProposals.filter((p) => p.status === "vue").slice(0, 5)) {
    todos.push({ href: `/admin/propositions/${p.id}`, title: `${p.company} a consulté ${p.reference}`, detail: `Vue ${p.viewCount} fois · appeler pour conclure`, tone: "signal", testId: "todo-viewed" });
  }
  for (const c of unpaid) todos.push({ href: `/admin/campagnes/${c.id}`, title: `${c.brand.name} : paiement en attente`, detail: `Contrat signé ${c.signedAt ? `le ${c.signedAt.toLocaleDateString("fr-BE")}` : ""} · relancer ou noter le virement`, tone: "default", testId: "todo-unpaid" });
  for (const v of (await listSilentVehicles()).slice(0, 8)) {
    todos.push({
      href: `/admin/vehicules/${v.code}`,
      title: `${v.code} en campagne sans trajet depuis ${v.workingDays} jours ouvrés`,
      detail: `${v.brand}${v.isTest ? " (test)" : ""} · ${v.model}${v.lastSeenAt ? ` · dernière position le ${frDay(v.lastActivityDay, { day: "numeric", month: "short" })}` : " · aucune position reçue"}${v.reminderAt ? " · rappel envoyé au propriétaire" : ""}`,
      tone: v.workingDays >= SILENT_WORKING_DAYS + 2 ? "danger" : "signal",
      testId: "todo-silent-vehicle",
    });
  }
  if (newQuotes[0]?.n) todos.push({ href: "/admin/devis", title: `${newQuotes[0].n} demande(s) de devis à traiter`, detail: "Les transformer en prospects et répondre sous 24 h", tone: "signal", testId: "todo-quotes" });
  if (leads[0]?.fresh) todos.push({ href: "/admin/candidats?statut=nouveau", title: `${leads[0].fresh} nouveau(x) candidat(s) propriétaire(s)`, detail: "Pré-inscrits sur /proprietaires : appeler, puis noter la suite", tone: "signal", testId: "todo-leads" });
  if (leads[0]?.due) todos.push({ href: "/admin/candidats", title: `${leads[0].due} candidat(s) propriétaire(s) à recontacter`, detail: "Date du prochain contact atteinte", tone: "default", testId: "todo-leads-due" });
  if (pendingVehicles[0]?.n) todos.push({ href: "/admin/vehicules", title: `${pendingVehicles[0].n} véhicule(s) à vérifier`, detail: "Photos, plaque, zone : valider ou refuser", tone: "default", testId: "todo-check" });
  const lastMonth = previousMonth();
  const due = await computePayouts(lastMonth);
  const recorded = await db.select({ n: sql<number>`count(*)::int` }).from(s.payouts).where(eq(s.payouts.month, lastMonth));
  if (due.length && !recorded[0]?.n) todos.push({ href: `/admin/versements?mois=${lastMonth}`, title: `Préparer les versements de ${frDay(lastMonth, { month: "long" })}`, detail: `${due.length} véhicule(s) · ${money(due.reduce((a, d) => a + d.amountCents, 0))}`, tone: "signal", testId: "todo-payouts" });
  if (toPay[0]?.n) todos.push({ href: "/admin/versements", title: `${toPay[0].n} versement(s) à effectuer`, detail: `${money(toPay[0].cents)} à virer aux propriétaires`, tone: "default", testId: "todo-pay" });

  const funnel = PROSPECT_STATUSES.map((st) => ({ st, n: prospects.filter((p) => p.status === st).length }));
  const funnelMax = Math.max(1, ...funnel.map((f) => f.n));

  return (
    <>
      <PageHead eyebrow={frDay(today, { weekday: "long", day: "numeric", month: "long" })} title="Aujourd'hui" actions={
        <>
          <Link href="/admin/prospects#nouveau" className="btn btn-outline-dark" data-testid="cta-new-prospect">Nouveau prospect</Link>
          <Link href="/admin/propositions/nouvelle" className="btn btn-primary font-bold" data-testid="cta-new-proposal">Créer une proposition</Link>
        </>
      }>
        Prospecter les marques, leur envoyer une proposition, placer les véhicules, envoyer le floqueur, payer les propriétaires.
      </PageHead>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat tone="dark" label="Revenu mensuel (campagnes actives)" value={money(mrr)} hint={`${active.length} campagne(s)${vatTerms().excl ? ` · ${vatTerms().excl}` : ""}`} href="/admin/campagnes" />
        <Stat label="Marge mensuelle estimée" value={money(mrr - ownerCost)} hint={mrr ? `${Math.round(((mrr - ownerCost) / mrr) * 100)} % après rémunération des propriétaires` : "Hors coûts de flocage"} />
        <Stat tone="signal" label="Propositions en cours" value={money(pipeline)} hint={`${openProposals.length} ouverte(s) · par mois${winRate !== null ? ` · ${winRate} % signées` : ""}`} href="/admin/propositions" />
        <Stat label="Véhicules disponibles" value={available[0]?.n ?? 0} hint="Prêts à être proposés" href="/admin/vehicules" />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Section title="À faire" description="Trié par urgence. Chaque ligne mène à l'endroit où agir.">
          {todos.length === 0 ? (
            <Empty action={<Link href="/admin/prospects#nouveau" className="btn btn-dark">Ajouter des prospects</Link>}>Rien d&apos;urgent. Bon moment pour prospecter de nouvelles marques.</Empty>
          ) : (
            <ul className="flex flex-col divide-y divide-line-soft" data-testid="todo-list">
              {todos.map((t, i) => (
                <li key={i}>
                  <Link href={t.href} data-testid={t.testId} className="group flex items-center gap-3 py-3">
                    <span aria-hidden className={`size-2.5 shrink-0 rounded-full ${t.tone === "danger" ? "bg-danger" : t.tone === "signal" ? "bg-brand" : "bg-line"}`} />
                    <span className="flex min-w-0 flex-1 flex-col">
                      <strong className="truncate group-hover:underline">{t.title}</strong>
                      <span className="truncate text-sm text-muted">{t.detail}</span>
                    </span>
                    <span aria-hidden className="text-muted transition-transform group-hover:translate-x-0.5">→</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Section>

        <div className="flex flex-col gap-6">
          <Section title="Prospection" actions={<Link href="/admin/prospects" className="text-sm font-semibold underline">Tout voir</Link>}>
            <ul className="flex flex-col gap-2.5">
              {funnel.map(({ st, n }) => (
                <li key={st} className="grid grid-cols-[130px_1fr_32px] items-center gap-3 text-sm">
                  <span className="truncate">{PROSPECT_STATUS[st].label}</span>
                  <span className="h-2.5 overflow-hidden rounded-full bg-line-soft">
                    <span className={`block h-full rounded-full ${st === "gagne" ? "bg-ok" : st === "perdu" ? "bg-danger" : "bg-ink"}`} style={{ width: `${(n / funnelMax) * 100}%` }} />
                  </span>
                  <span className="text-right font-bold tabular-nums">{n}</span>
                </li>
              ))}
            </ul>
          </Section>

          <Section title="Derniers échanges">
            {activity.length === 0 ? (
              <p className="text-sm text-muted">Aucun échange noté pour l&apos;instant.</p>
            ) : (
              <ul className="flex flex-col gap-3 text-sm">
                {activity.map(({ a, company, pid }) => (
                  <li key={a.id} className="flex flex-col">
                    <Link href={`/admin/prospects/${pid}`} className="font-semibold hover:underline">{company}</Link>
                    <span className="text-muted">{a.body}</span>
                    <span className="text-xs text-muted">{a.createdAt.toLocaleString("fr-BE", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Brussels" })}</span>
                  </li>
                ))}
              </ul>
            )}
          </Section>
        </div>
      </div>
      <p className="text-xs text-muted">
        <Pill cls="bg-line-soft text-muted">Info</Pill> La marge ne compte que la rémunération des propriétaires ; le coût de flocage est affiché par campagne.
      </p>
    </>
  );
}
