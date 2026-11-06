import type { Metadata } from "next";
import Link from "next/link";
import { desc } from "drizzle-orm";
import { getDb, schema as s } from "@/lib/db";
import { todayBrussels } from "@/lib/format";
import { PLANS } from "@/lib/plans";
import { PROPOSAL_STATUS, effectiveStatus } from "@/lib/sales";
import { Empty, PageHead, Pill, Section, Stat, dateFr, money } from "../ui";

export const metadata: Metadata = { title: "Propositions" };
export const dynamic = "force-dynamic";

export default async function ProposalsPage() {
  const db = await getDb();
  const today = todayBrussels();
  const rows = (await db.select().from(s.proposals).orderBy(desc(s.proposals.createdAt)).limit(300)).map((p) => ({ ...p, st: effectiveStatus(p, today) }));
  const open = rows.filter((p) => p.st === "envoyee" || p.st === "vue");
  const won = rows.filter((p) => p.st === "acceptee");
  const answered = rows.filter((p) => p.st === "acceptee" || p.st === "refusee");

  return (
    <>
      <PageHead eyebrow="Vente" title="Propositions" actions={<Link href="/admin/propositions/nouvelle" className="btn btn-primary font-bold" data-testid="proposals-new">Créer une proposition</Link>}>
        Chaque proposition est une page privée que la marque ouvre, accepte et signe en ligne. Vous voyez quand elle la consulte.
      </PageHead>
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Stat tone="signal" label="En attente de réponse" value={open.length} hint={`${money(open.reduce((a, p) => a + p.monthlyPriceCents * p.vehicleCount, 0))} / mois`} />
        <Stat label="Consultées" value={rows.filter((p) => p.st === "vue").length} hint="À relancer par téléphone" />
        <Stat tone="dark" label="Signées" value={won.length} hint={`${money(won.reduce((a, p) => a + p.monthlyPriceCents * p.vehicleCount * p.months, 0))} de contrats`} />
        <Stat label="Taux de signature" value={answered.length ? `${Math.round((won.length / answered.length) * 100)} %` : "—"} hint={`${answered.length} réponse(s)`} />
      </div>
      <Section title="Toutes les propositions">
        {rows.length === 0 ? (
          <Empty action={<Link href="/admin/propositions/nouvelle" className="btn btn-dark">Créer la première</Link>}>Aucune proposition pour l&apos;instant.</Empty>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-sm" data-testid="proposals-table">
              <thead><tr className="text-left text-muted"><th className="py-2">Référence</th><th>Marque</th><th>Offre</th><th>Montant</th><th>Statut</th><th>Validité</th></tr></thead>
              <tbody>
                {rows.map((p) => (
                  <tr key={p.id} className="border-t border-line-soft align-top">
                    <td className="py-3"><Link href={`/admin/propositions/${p.id}`} className="font-bold hover:underline">{p.reference}</Link><div className="text-muted">{dateFr(p.createdAt, { day: "numeric", month: "short" })}</div></td>
                    <td className="py-3"><strong>{p.company}</strong><div className="text-muted">{p.contactName ?? "—"}</div></td>
                    <td className="py-3">{PLANS[p.plan].name} · {p.vehicleCount} véh. · {p.months} mois<div className="text-muted">{p.cities.join(", ")}</div></td>
                    <td className="py-3 tabular-nums"><strong>{money(p.monthlyPriceCents * p.vehicleCount)}</strong>/mois<div className="text-muted">{money(p.monthlyPriceCents)} / véh.</div></td>
                    <td className="py-3"><Pill cls={PROPOSAL_STATUS[p.st].cls}>{PROPOSAL_STATUS[p.st].label}</Pill>{p.viewCount > 0 && <div className="mt-1 text-xs text-muted">vue {p.viewCount}×</div>}</td>
                    <td className="py-3 whitespace-nowrap">{dateFr(p.validUntil, { day: "numeric", month: "short" })}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Section>
    </>
  );
}
