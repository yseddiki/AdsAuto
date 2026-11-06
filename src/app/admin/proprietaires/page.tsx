import type { Metadata } from "next";
import Link from "next/link";
import { DOC_STATE_ADMIN, listProvidersForAdmin } from "@/lib/documents";
import { Empty, PageHead, Pill, Section, Stat } from "../ui";

export const metadata: Metadata = { title: "Propriétaires" };
export const dynamic = "force-dynamic";

const FILTERS = [
  { id: "tous", label: "Tous" },
  { id: "a-verifier", label: "Documents à vérifier" },
  { id: "incomplets", label: "Dossiers incomplets" },
] as const;

export default async function AdminOwners({ searchParams }: { searchParams: Promise<{ filtre?: string; q?: string }> }) {
  const { filtre, q } = await searchParams;
  const filter = FILTERS.find((f) => f.id === filtre)?.id ?? "tous";
  const query = (q ?? "").trim().toLowerCase().slice(0, 80);
  const all = await listProvidersForAdmin();

  const rows = all
    .filter((r) => (filter === "a-verifier" ? r.summary.toReview > 0 : filter === "incomplets" ? r.summary.verified < r.summary.total : true))
    .filter((r) => {
      if (!query) return true;
      const p = r.provider;
      return [p.firstName, p.lastName, p.company, p.email, p.phone, ...r.vehicles.flatMap((v) => [v.code, v.plate])].some((x) => x?.toLowerCase().includes(query));
    })
    .sort((a, b) => b.summary.toReview - a.summary.toReview);

  const toReview = all.reduce((a, r) => a + r.summary.toReview, 0);
  const complete = all.filter((r) => r.vehicles.length > 0 && r.summary.verified === r.summary.total).length;

  return (
    <>
      <PageHead eyebrow="Offre" title="Propriétaires">
        Les propriétaires des véhicules : identité complète, coordonnées et contrôle de leurs documents (pièce d&apos;identité, certificat
        d&apos;immatriculation, assurance). Données réservées à Ads Auto : jamais montrées aux marques.
      </PageHead>
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Stat label="Propriétaires" value={all.length} />
        <Stat tone="signal" label="Documents à vérifier" value={toReview} href="/admin/proprietaires?filtre=a-verifier" />
        <Stat label="Dossiers complets" value={complete} hint="Identité et documents de chaque véhicule vérifiés" />
        <Stat tone="dark" label="Dossiers incomplets" value={all.length - complete} href="/admin/proprietaires?filtre=incomplets" />
      </div>

      <Section
        title="Liste des propriétaires"
        id="liste"
        actions={
          <form className="flex flex-wrap items-center gap-2" role="search">
            {filter !== "tous" && <input type="hidden" name="filtre" value={filter} />}
            <input name="q" defaultValue={query} placeholder="Nom, e-mail, plaque…" aria-label="Rechercher un propriétaire" className="field min-h-10 w-56 text-sm" />
            <button className="btn btn-outline-dark min-h-10 px-3 text-sm">Rechercher</button>
          </form>
        }
      >
        <nav aria-label="Filtres" className="flex flex-wrap gap-2">
          {FILTERS.map((f) => (
            <Link
              key={f.id}
              href={f.id === "tous" ? "/admin/proprietaires" : `/admin/proprietaires?filtre=${f.id}`}
              aria-current={filter === f.id ? "page" : undefined}
              className={`inline-flex min-h-10 items-center rounded-[4px] border px-3 text-sm font-semibold ${filter === f.id ? "border-ink bg-ink text-paper" : "border-line hover:border-ink"}`}
              data-testid={`owners-filter-${f.id}`}
            >
              {f.label}
            </Link>
          ))}
        </nav>

        {rows.length === 0 ? (
          <Empty>{filter === "a-verifier" ? "Aucun document en attente de vérification." : "Aucun propriétaire ne correspond."}</Empty>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[920px] text-sm">
              <thead>
                <tr className="text-left text-muted">
                  <th className="py-2">Propriétaire</th>
                  <th>Contact</th>
                  <th>Véhicules</th>
                  <th>Pièce d&apos;identité</th>
                  <th>Documents véhicules</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {rows.map(({ provider: p, hasAccount, vehicles, slots, summary }) => {
                  const id = slots[0]!;
                  const vSlots = slots.slice(1);
                  return (
                    <tr key={p.id} className="border-t border-line-soft align-top" data-testid={`owner-${p.id}`}>
                      <td className="py-3">
                        <Link href={`/admin/proprietaires/${p.id}`} className="font-bold hover:underline">{p.firstName} {p.lastName}</Link>
                        {p.company && <><br /><span className="text-muted">{p.company}</span></>}
                        <br />
                        <span className="text-xs text-muted">{hasAccount ? "Compte inscrit" : "Sans compte"}</span>
                      </td>
                      <td className="py-3">
                        <a href={`mailto:${p.email}`} className="hover:underline">{p.email}</a>
                        <br />
                        {p.phone ? <a href={`tel:${p.phone}`} className="hover:underline">{p.phone}</a> : <span className="text-muted">Pas de téléphone</span>}
                      </td>
                      <td className="py-3">
                        {vehicles.length === 0 ? (
                          <span className="text-muted">Aucun</span>
                        ) : (
                          <span className="flex flex-wrap gap-1">
                            {vehicles.map((v) => (
                              <Link key={v.id} href={`/admin/vehicules/${v.code}`} className="font-semibold hover:underline">{v.code}</Link>
                            ))}
                          </span>
                        )}
                      </td>
                      <td className="py-3"><Pill cls={DOC_STATE_ADMIN[id.state].cls}>{DOC_STATE_ADMIN[id.state].label}</Pill></td>
                      <td className="py-3">
                        {vSlots.length === 0 ? (
                          <span className="text-muted">—</span>
                        ) : (
                          <span className="tabular-nums">
                            {vSlots.filter((x) => x.state === "verifie").length} / {vSlots.length} vérifiés
                            {vSlots.some((x) => x.state === "a-verifier") && <span className="font-semibold text-danger"> · {vSlots.filter((x) => x.state === "a-verifier").length} à vérifier</span>}
                          </span>
                        )}
                      </td>
                      <td className="py-3 text-right">
                        <Link href={`/admin/proprietaires/${p.id}`} className={`btn min-h-9 px-3 text-sm ${summary.toReview ? "btn-primary" : "btn-outline-dark"}`}>
                          {summary.toReview ? `Vérifier (${summary.toReview})` : "Fiche"}
                        </Link>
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
