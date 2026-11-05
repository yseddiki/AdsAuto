import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { getDb, schema as s } from "@/lib/db";
import { addDays, todayBrussels } from "@/lib/format";
import { ACTIVITY_KINDS, PROPOSAL_STATUS, PROSPECT_STATUS, PROSPECT_STATUSES, SOURCES, effectiveStatus } from "@/lib/sales";
import { addProspectActivity, setProspectStatus, updateProspect } from "../../actions";
import { Empty, Flash, PageHead, Pill, Section, dateFr, money } from "../../ui";
import { ProspectFields } from "../prospect-fields";

export const metadata: Metadata = { title: "Prospect" };
export const dynamic = "force-dynamic";

export default async function ProspectPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string; err?: string }> }) {
  const { id } = await params;
  const { ok, err } = await searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const db = await getDb();
  const p = await db.query.prospects.findFirst({ where: eq(s.prospects.id, id), with: { brand: true } });
  if (!p) notFound();
  const [activities, proposals] = await Promise.all([
    db.select().from(s.prospectActivities).where(eq(s.prospectActivities.prospectId, id)).orderBy(desc(s.prospectActivities.createdAt)).limit(100),
    db.select().from(s.proposals).where(eq(s.proposals.prospectId, id)).orderBy(desc(s.proposals.createdAt)),
  ]);
  const today = todayBrussels();

  return (
    <>
      <div className="flex flex-col gap-3">
        <Link href="/admin/prospects" className="text-sm font-semibold text-muted hover:text-asphalt">← Prospects</Link>
        <PageHead
          eyebrow={[p.sector, p.city, SOURCES[p.source as keyof typeof SOURCES]].filter(Boolean).join(" · ") || "Prospect"}
          title={p.company}
          actions={<Link href={`/admin/propositions/nouvelle?prospect=${p.id}`} className="btn btn-signal font-bold" data-testid="prospect-new-proposal">Créer une proposition</Link>}
        />
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <Pill cls={PROSPECT_STATUS[p.status].cls} testId="prospect-status">{PROSPECT_STATUS[p.status].label}</Pill>
          {p.contactName && <span><strong>{p.contactName}</strong>{p.contactRole ? ` · ${p.contactRole}` : ""}</span>}
          {p.phone && <a href={`tel:${p.phone}`} className="btn btn-dark min-h-9 px-3">Appeler {p.phone}</a>}
          {p.email && <a href={`mailto:${p.email}`} className="btn btn-outline-dark min-h-9 px-3">Écrire</a>}
          {p.website && <a href={p.website.startsWith("http") ? p.website : `https://${p.website}`} target="_blank" rel="noopener noreferrer" className="underline">Site web</a>}
          {p.brand && <span className="text-route">Client : {p.brand.name}</span>}
        </div>
      </div>
      <Flash ok={ok} err={err} />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-6">
          <Section title="Noter un échange" description="Chaque appel, e-mail ou rendez-vous. Fixez la relance suivante pour qu'elle remonte dans « Aujourd'hui ».">
            <form action={addProspectActivity} className="flex flex-col gap-3" data-testid="activity-form">
              <input type="hidden" name="prospectId" value={p.id} />
              <fieldset className="flex flex-wrap gap-2">
                <legend className="sr-only">Type d&apos;échange</legend>
                {(["appel", "email", "rdv", "note"] as const).map((k, i) => (
                  <label key={k} className="flex min-h-10 cursor-pointer items-center gap-2 rounded-full border border-line px-3.5 text-sm font-semibold has-[:checked]:border-asphalt has-[:checked]:bg-asphalt has-[:checked]:text-surface">
                    <input type="radio" name="kind" value={k} defaultChecked={i === 0} className="sr-only" />
                    {ACTIVITY_KINDS[k]}
                  </label>
                ))}
              </fieldset>
              <label className="label">
                Ce qui s&apos;est dit
                <textarea name="body" required rows={3} className="field resize-y py-2.5" placeholder="ex. Intéressé pour l'ouverture du 2e magasin en mars ; décision avec l'associé." />
              </label>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_180px]">
                <label className="label">Prochaine action<input name="nextAction" className="field" placeholder="ex. Envoyer la proposition" /></label>
                <label className="label">Le<input name="nextActionOn" type="date" className="field" defaultValue={addDays(today, 3)} /></label>
              </div>
              <button className="btn btn-dark self-start">Enregistrer</button>
            </form>
          </Section>

          <Section title="Historique">
            {activities.length === 0 ? (
              <p className="text-sm text-muted">Aucun échange noté.</p>
            ) : (
              <ol className="relative flex flex-col gap-4 border-l-2 border-line-soft pl-5">
                {activities.map((a) => (
                  <li key={a.id} className="relative">
                    <span aria-hidden className={`absolute top-1.5 -left-[27px] size-3 rounded-full border-2 border-raised ${a.kind === "proposition" ? "bg-signal" : a.kind === "statut" ? "bg-line" : "bg-asphalt"}`} />
                    <div className="flex flex-wrap items-baseline gap-x-2 text-xs text-muted">
                      <strong className="text-asphalt">{ACTIVITY_KINDS[a.kind as keyof typeof ACTIVITY_KINDS] ?? a.kind}</strong>
                      {a.createdAt.toLocaleString("fr-BE", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Brussels" })}
                    </div>
                    <p className="text-sm whitespace-pre-line">{a.body}</p>
                  </li>
                ))}
              </ol>
            )}
          </Section>
        </div>

        <div className="flex flex-col gap-6">
          <Section title="Statut">
            <form action={setProspectStatus} className="flex flex-wrap gap-1.5">
              <input type="hidden" name="prospectId" value={p.id} />
              {PROSPECT_STATUSES.map((st) => (
                <button key={st} name="status" value={st} aria-pressed={p.status === st} className={`rounded-full border px-3 py-1.5 text-xs font-bold ${p.status === st ? "border-asphalt bg-asphalt text-surface" : "border-line hover:border-asphalt"}`}>
                  {PROSPECT_STATUS[st].label}
                </button>
              ))}
            </form>
            {p.nextAction && (
              <p className="rounded-xl bg-surface p-3 text-sm">
                <span className="text-muted">Prochaine action :</span> <strong>{p.nextAction}</strong>
                {p.nextActionOn && <span className={p.nextActionOn < today ? "font-semibold text-danger" : "text-muted"}> · {dateFr(p.nextActionOn, { weekday: "short", day: "numeric", month: "short" })}</span>}
              </p>
            )}
          </Section>

          <Section title="Propositions" actions={<Link href={`/admin/propositions/nouvelle?prospect=${p.id}`} className="text-sm font-semibold underline">Nouvelle</Link>}>
            {proposals.length === 0 ? (
              <Empty>Pas encore de proposition. Après le premier échange, préparez-en une : la marque peut l&apos;accepter en ligne.</Empty>
            ) : (
              <ul className="flex flex-col divide-y divide-line-soft">
                {proposals.map((pr) => {
                  const st = PROPOSAL_STATUS[effectiveStatus(pr, today)];
                  return (
                    <li key={pr.id}>
                      <Link href={`/admin/propositions/${pr.id}`} className="flex items-center justify-between gap-3 py-2.5 hover:underline">
                        <span className="flex flex-col">
                          <strong className="text-sm">{pr.reference}</strong>
                          <span className="text-xs text-muted">{pr.vehicleCount} véh. · {pr.months} mois · {money(pr.monthlyPriceCents * pr.vehicleCount)}/mois</span>
                        </span>
                        <Pill cls={st.cls}>{st.label}</Pill>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </Section>

          <Section title="Fiche">
            <details>
              <summary className="cursor-pointer text-sm font-semibold">Modifier les informations</summary>
              <form action={updateProspect} className="mt-4 flex flex-col gap-4">
                <input type="hidden" name="prospectId" value={p.id} />
                <ProspectFields p={p} />
                <button className="btn btn-dark self-start">Enregistrer</button>
              </form>
            </details>
            {p.notes && <p className="text-sm whitespace-pre-line text-muted">{p.notes}</p>}
            <dl className="grid grid-cols-2 gap-2 text-sm">
              <dt className="text-muted">Budget estimé</dt><dd>{p.budgetCents ? `${money(p.budgetCents)}/mois` : "—"}</dd>
              <dt className="text-muted">Ajouté le</dt><dd>{dateFr(p.createdAt)}</dd>
            </dl>
          </Section>
        </div>
      </div>
    </>
  );
}
