import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { CopyButton } from "@/components/copy-button";
import { SITE_URL, exclAndIncl, withExcl } from "@/lib/config";
import { getDb, schema as s } from "@/lib/db";
import { emailEnabled } from "@/lib/email/send";
import { todayBrussels } from "@/lib/format";
import { PLANS } from "@/lib/plans";
import { PROPOSAL_STATUS, effectiveStatus, estimateReach, proposalTotals, proposalVehicles } from "@/lib/sales";
import { markProposalShared, sendProposal, withdrawProposal } from "../../actions";
import { Flash, PageHead, Pill, Section, dateFr, dateTimeFr, money } from "../../ui";

export const metadata: Metadata = { title: "Proposition" };
export const dynamic = "force-dynamic";

export default async function ProposalAdminPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string; err?: string }> }) {
  const { id } = await params;
  const { ok, err } = await searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const db = await getDb();
  const p = await db.query.proposals.findFirst({ where: eq(s.proposals.id, id), with: { prospect: true, campaign: true } });
  if (!p) notFound();
  const st = effectiveStatus(p, todayBrussels());
  const t = proposalTotals(p);
  const vehicles = await proposalVehicles(p.vehicleCodes);
  const reach = estimateReach(p.vehicleCount, vehicles.map((v) => v.kmPerWeek), p.months);
  const link = `${SITE_URL}/proposition/${p.token}`;
  const open = st === "brouillon" || st === "envoyee" || st === "vue";

  return (
    <>
      <div className="flex flex-col gap-3">
        <Link href="/admin/propositions" className="text-sm font-semibold text-muted hover:text-ink">← Propositions</Link>
        <PageHead eyebrow={p.reference} title={p.title} actions={<Link href={`/proposition/${p.token}`} target="_blank" className="btn btn-outline-dark" data-testid="proposal-preview">Voir la page client ↗</Link>}>
          {p.company}{p.contactName ? ` · ${p.contactName}` : ""}{p.email ? ` · ${p.email}` : ""}
        </PageHead>
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <Pill cls={PROPOSAL_STATUS[st].cls} testId="proposal-status">{PROPOSAL_STATUS[st].label}</Pill>
          {p.sentAt && <span className="text-muted">Envoyée {dateTimeFr(p.sentAt)}</span>}
          {p.viewedAt && <span className="text-muted">· Ouverte {dateTimeFr(p.viewedAt)} ({p.viewCount}×)</span>}
          <span className="text-muted">· Valable jusqu&apos;au {dateFr(p.validUntil, { day: "numeric", month: "long" })}</span>
        </div>
      </div>
      <Flash ok={ok} err={err} />

      {open && (
        <Section title="Envoyer" description="Par e-mail depuis le site, ou copiez le lien pour WhatsApp, LinkedIn ou votre propre messagerie.">
          <div className="flex flex-col gap-3 rounded-lg bg-concrete p-3 sm:flex-row sm:items-center">
            <code className="min-w-0 flex-1 truncate text-sm" data-testid="proposal-link">{link}</code>
            <CopyButton text={link} testId="proposal-copy" />
          </div>
          <div className="flex flex-wrap gap-2">
            <form action={sendProposal}>
              <input type="hidden" name="proposalId" value={p.id} />
              <button className="btn btn-primary font-bold" disabled={!p.email} data-testid="proposal-send">
                {p.sentAt ? "Renvoyer par e-mail" : "Envoyer par e-mail"}{p.email ? ` à ${p.email}` : ""}
              </button>
            </form>
            {st === "brouillon" && (
              <form action={markProposalShared}>
                <input type="hidden" name="proposalId" value={p.id} />
                <button className="btn btn-outline-dark">J&apos;ai partagé le lien moi-même</button>
              </form>
            )}
            <form action={withdrawProposal}>
              <input type="hidden" name="proposalId" value={p.id} />
              <button className="btn border border-danger text-danger hover:bg-danger-soft">Retirer la proposition</button>
            </form>
          </div>
          {!p.email && <p className="text-sm text-muted">Ajoutez l&apos;e-mail du contact sur la fiche prospect pour l&apos;envoi automatique.</p>}
          {!emailEnabled && <p className="text-sm text-brand">SendGrid n&apos;est pas configuré : l&apos;e-mail ne part pas réellement. Copiez le lien pour l&apos;envoyer vous-même.</p>}
        </Section>
      )}

      {st === "acceptee" && p.campaign && (
        <Section title="Acceptée 🎉">
          <p className="text-sm">La marque a accepté le {dateTimeFr(p.respondedAt)}. Campagne <strong>{p.campaign.contractRef}</strong> créée : contrat à signer, puis paiement.</p>
          <Link href={`/admin/campagnes/${p.campaign.id}`} className="btn btn-dark self-start">Suivre la campagne</Link>
        </Section>
      )}
      {st === "refusee" && (
        <Section title="Déclinée">
          <p className="text-sm">Raison : <strong>{p.declineReason ?? "non précisée"}</strong></p>
          <Link href={`/admin/propositions/nouvelle${p.prospectId ? `?prospect=${p.prospectId}` : ""}`} className="btn btn-outline-dark self-start">Faire une nouvelle offre</Link>
        </Section>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Section title="L'offre">
          <dl className="grid grid-cols-[140px_1fr] gap-y-2 text-sm">
            <dt className="text-muted">Formule</dt><dd className="font-semibold">{PLANS[p.plan].name}</dd>
            <dt className="text-muted">Véhicules</dt><dd className="font-semibold">{p.vehicleCount} · {p.vehicleMix.toLowerCase()}</dd>
            <dt className="text-muted">Zones</dt><dd className="font-semibold">{p.cities.join(", ")}</dd>
            <dt className="text-muted">Durée</dt><dd className="font-semibold">{p.months} mois</dd>
            <dt className="text-muted">Flocage</dt><dd className="font-semibold">{p.wrap}</dd>
            <dt className="text-muted">Prix / véhicule</dt><dd className="font-semibold">{withExcl(money(p.monthlyPriceCents))}{t.discountPct > 0 ? ` (−${t.discountPct} %)` : ""}</dd>
            <dt className="text-muted">Par mois</dt><dd className="font-semibold">{exclAndIncl(money(t.monthlyHt), money(t.monthlyTtc))}</dd>
            <dt className="text-muted">Total contrat</dt><dd className="font-semibold">{withExcl(money(t.totalHt))}</dd>
          </dl>
        </Section>
        <Section title="Visibilité estimée">
          <dl className="grid grid-cols-2 gap-4">
            <div><dt className="text-sm text-muted">Km / mois</dt><dd className="font-display text-3xl font-extrabold">~{reach.kmPerMonth.toLocaleString("fr-BE")}</dd></div>
            <div><dt className="text-sm text-muted">Contacts / mois</dt><dd className="font-display text-3xl font-extrabold">~{reach.contactsPerMonth.toLocaleString("fr-BE")}</dd></div>
          </dl>
          <p className="text-sm text-muted">Véhicules montrés : {vehicles.length ? vehicles.map((v) => v.code).join(", ") : "aucun (choisis après signature)"}</p>
          {p.message && <blockquote className="border-l-4 border-brand pl-3 text-sm whitespace-pre-line">{p.message}</blockquote>}
          {p.prospect && <Link href={`/admin/prospects/${p.prospect.id}`} className="text-sm font-semibold underline">Fiche prospect : {p.prospect.company}</Link>}
        </Section>
      </div>
    </>
  );
}
