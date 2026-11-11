import type { Metadata } from "next";
import Link from "next/link";
import { desc, isNotNull } from "drizzle-orm";
import { getDb, schema as s } from "@/lib/db";
import { sourceLabel } from "@/lib/utm";
import { setQuoteStatus } from "../../actions";
import { quoteToProspect } from "../actions";
import { Empty, Flash, PageHead, Section } from "../ui";

export const metadata: Metadata = { title: "Demandes de devis" };
export const dynamic = "force-dynamic";

const QUOTE_STATUS = { nouvelle: "Nouvelle", "en-cours": "En cours", gagnee: "Gagnée", perdue: "Perdue" } as const;

export default async function AdminQuotes({ searchParams }: { searchParams: Promise<{ ok?: string; err?: string }> }) {
  const { ok, err } = await searchParams;
  const db = await getDb();
  const [quotes, linked] = await Promise.all([
    db.select().from(s.quoteRequests).orderBy(desc(s.quoteRequests.createdAt)).limit(200),
    db.select({ q: s.prospects.quoteRequestId, id: s.prospects.id }).from(s.prospects).where(isNotNull(s.prospects.quoteRequestId)),
  ]);
  const prospectOf = new Map(linked.map((l) => [l.q, l.id]));

  return (
    <>
      <PageHead eyebrow="Entrant" title="Demandes de devis">
        Les marques qui ont rempli le formulaire du site. Transformez chaque demande en prospect pour la suivre et lui envoyer une proposition sous 24 h.
      </PageHead>
      <Flash ok={ok} err={err} />
      <Section title={`${quotes.length} demande${quotes.length > 1 ? "s" : ""}`}>
        {quotes.length === 0 ? (
          <Empty>Aucune demande pour l&apos;instant.</Empty>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-sm">
              <thead><tr className="text-left text-muted"><th className="py-2">Reçue</th><th>Entreprise</th><th>Contact</th><th>Demande</th><th>Provenance</th><th>Statut</th><th /></tr></thead>
              <tbody>
                {quotes.map((q) => {
                  const pid = prospectOf.get(q.id);
                  return (
                    <tr key={q.id} className="border-t border-line-soft align-top">
                      <td className="py-3 whitespace-nowrap">{q.createdAt.toLocaleDateString("fr-BE")}</td>
                      <td className="py-3"><strong>{q.company}</strong></td>
                      <td className="py-3">{q.contactName}<br /><a href={`mailto:${q.email}`} className="text-brand underline">{q.email}</a>{q.phone ? <><br /><a href={`tel:${q.phone}`} className="underline">{q.phone}</a></> : null}</td>
                      <td className="py-3">{q.vehicleCount} véh. · {q.mix} · {q.duration}<br /><span className="text-muted">{q.cities.join(", ")} · {q.wrap}{q.vehicleCode ? ` · ${q.vehicleCode}` : ""}</span>{q.notes ? <><br /><em className="text-muted">{q.notes}</em></> : null}</td>
                      <td className="py-3" data-testid="quote-source">{sourceLabel(q)}</td>
                      <td className="py-3">
                        <form action={setQuoteStatus} className="flex flex-wrap gap-1">
                          <input type="hidden" name="quoteId" value={q.id} />
                          {Object.entries(QUOTE_STATUS).map(([k, l]) => (
                            <button key={k} name="status" value={k} aria-pressed={q.status === k} className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${q.status === k ? "border-ink bg-ink text-paper" : "border-line hover:border-ink"}`}>{l}</button>
                          ))}
                        </form>
                      </td>
                      <td className="py-3">
                        {pid ? (
                          <Link href={`/admin/prospects/${pid}`} className="btn btn-outline-dark min-h-9 px-3 text-sm whitespace-nowrap">Voir le prospect</Link>
                        ) : (
                          <form action={quoteToProspect}>
                            <input type="hidden" name="quoteId" value={q.id} />
                            <button className="btn btn-primary min-h-9 px-3 text-sm font-bold whitespace-nowrap" data-testid="quote-to-prospect">Suivre comme prospect</button>
                          </form>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Section>
    </>
  );
}
