import type { Metadata } from "next";
import Link from "next/link";
import { desc, sql } from "drizzle-orm";
import { getDb, schema as s } from "@/lib/db";
import { todayBrussels } from "@/lib/format";
import { PROSPECT_STATUS, PROSPECT_STATUSES, type ProspectStatus } from "@/lib/sales";
import { createProspect, setProspectStatus } from "../actions";
import { Empty, Flash, PageHead, Pill, Section, dateFr, money } from "../ui";
import { ProspectFields } from "./prospect-fields";

export const metadata: Metadata = { title: "Prospects" };
export const dynamic = "force-dynamic";

export default async function ProspectsPage({ searchParams }: { searchParams: Promise<{ statut?: string; q?: string; ok?: string; err?: string }> }) {
  const { statut, q, ok, err } = await searchParams;
  const filter = PROSPECT_STATUSES.includes(statut as ProspectStatus) ? (statut as ProspectStatus) : statut === "relancer" ? "relancer" : null;
  const db = await getDb();
  const today = todayBrussels();
  const all = await db.select().from(s.prospects).orderBy(sql`${s.prospects.nextActionOn} asc nulls last`, desc(s.prospects.updatedAt));
  const query = (q ?? "").trim().toLowerCase();
  const rows = all
    .filter((p) => (filter === "relancer" ? p.nextActionOn && p.nextActionOn <= today && !["gagne", "perdu"].includes(p.status) : filter ? p.status === filter : p.status !== "perdu"))
    .filter((p) => !query || [p.company, p.contactName, p.city, p.sector, p.email].some((x) => x?.toLowerCase().includes(query)));
  const count = (st: ProspectStatus) => all.filter((p) => p.status === st).length;
  const dueCount = all.filter((p) => p.nextActionOn && p.nextActionOn <= today && !["gagne", "perdu"].includes(p.status)).length;

  const tabs: { key: string; label: string; n: number }[] = [
    { key: "", label: "En cours", n: all.filter((p) => p.status !== "perdu").length },
    { key: "relancer", label: "À relancer", n: dueCount },
    ...PROSPECT_STATUSES.map((st) => ({ key: st, label: PROSPECT_STATUS[st].label, n: count(st) })),
  ];

  return (
    <>
      <PageHead eyebrow="Vente" title="Prospects" actions={<a href="#nouveau" className="btn btn-signal font-bold">Ajouter un prospect</a>}>
        Les marques à démarcher : qui appeler aujourd&apos;hui, où en est chaque discussion, et la proposition à envoyer.
      </PageHead>
      <Flash ok={ok} err={err} />

      <div className="flex flex-col gap-3">
        <nav aria-label="Filtrer les prospects" className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
          {tabs.map((t) => {
            const active = (filter ?? "") === t.key;
            const href = `/admin/prospects${t.key ? `?statut=${t.key}` : ""}`;
            return (
              <Link key={t.key || "all"} href={href} aria-current={active ? "page" : undefined} className={`flex min-h-10 items-center gap-2 rounded-full border px-3.5 text-sm font-semibold whitespace-nowrap ${active ? "border-asphalt bg-asphalt text-surface" : "border-line bg-raised hover:border-asphalt"}`}>
                {t.label}
                <span className={`tabular-nums ${active ? "text-signal" : "text-muted"}`}>{t.n}</span>
              </Link>
            );
          })}
        </nav>
        <form className="flex gap-2" role="search">
          {filter && <input type="hidden" name="statut" value={filter} />}
          <label className="sr-only" htmlFor="prospect-search">Rechercher</label>
          <input id="prospect-search" name="q" defaultValue={q ?? ""} placeholder="Rechercher une entreprise, un contact, une ville…" className="field w-full max-w-md" data-testid="prospect-search" />
          <button className="btn btn-outline-dark">Rechercher</button>
        </form>
      </div>

      <Section title={`${rows.length} prospect${rows.length > 1 ? "s" : ""}`}>
        {rows.length === 0 ? (
          <Empty action={<a href="#nouveau" className="btn btn-dark">Ajouter un prospect</a>}>
            {all.length === 0 ? "Votre liste est vide. Commencez par les commerces et entreprises de votre quartier qui ont déjà une clientèle locale." : "Aucun prospect dans ce filtre."}
          </Empty>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-sm" data-testid="prospects-table">
              <thead>
                <tr className="text-left text-muted"><th className="py-2">Entreprise</th><th>Contact</th><th>Statut</th><th>Prochaine action</th><th>Budget</th><th className="sr-only">Changer le statut</th></tr>
              </thead>
              <tbody>
                {rows.map((p) => {
                  const late = p.nextActionOn && p.nextActionOn < today && !["gagne", "perdu"].includes(p.status);
                  const due = p.nextActionOn === today;
                  return (
                    <tr key={p.id} className="border-t border-line-soft align-top">
                      <td className="py-3">
                        <Link href={`/admin/prospects/${p.id}`} className="font-bold hover:underline">{p.company}</Link>
                        <div className="text-muted">{[p.sector, p.city].filter(Boolean).join(" · ") || "—"}</div>
                      </td>
                      <td className="py-3">
                        {p.contactName ?? "—"}
                        <div className="flex flex-wrap gap-x-2 text-muted">
                          {p.phone && <a href={`tel:${p.phone}`} className="underline">{p.phone}</a>}
                          {p.email && <a href={`mailto:${p.email}`} className="underline">{p.email}</a>}
                        </div>
                      </td>
                      <td className="py-3"><Pill cls={PROSPECT_STATUS[p.status].cls}>{PROSPECT_STATUS[p.status].label}</Pill></td>
                      <td className="py-3">
                        {p.nextAction ?? "—"}
                        {p.nextActionOn && <div className={late ? "font-semibold text-danger" : due ? "font-semibold text-signal-ink" : "text-muted"}>{late ? "En retard · " : due ? "Aujourd'hui · " : ""}{dateFr(p.nextActionOn, { day: "numeric", month: "short" })}</div>}
                      </td>
                      <td className="py-3 tabular-nums">{p.budgetCents ? `${money(p.budgetCents)}/mois` : "—"}</td>
                      <td className="py-3">
                        <form action={setProspectStatus} className="flex items-center gap-1.5">
                          <input type="hidden" name="prospectId" value={p.id} />
                          <label className="sr-only" htmlFor={`st-${p.id}`}>Statut de {p.company}</label>
                          <select id={`st-${p.id}`} name="status" defaultValue={p.status} className="field min-h-9 py-1 text-sm">
                            {PROSPECT_STATUSES.map((st) => (
                              <option key={st} value={st}>{PROSPECT_STATUS[st].label}</option>
                            ))}
                          </select>
                          <button className="btn btn-outline-dark min-h-9 px-2.5 text-xs">OK</button>
                        </form>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Section>

      <Section title="Ajouter un prospect" id="nouveau" description="Le minimum : le nom de l'entreprise. Le reste se complète au fil des échanges.">
        <form action={createProspect} className="flex flex-col gap-4" data-testid="prospect-create-form">
          <ProspectFields compact />
          <button className="btn btn-dark self-start" data-testid="prospect-create">Ajouter</button>
        </form>
      </Section>
    </>
  );
}
