import type { Metadata } from "next";
import Link from "next/link";
import { and, asc, desc, eq, inArray, isNotNull, ne } from "drizzle-orm";
import { getDb, schema as s } from "@/lib/db";
import { PLANS } from "@/lib/plans";
import { createTestCampaignAction } from "../actions";
import { Empty, Flash, PageHead, Pill, Section, dateFr, money } from "../ui";
import { CAMPAIGN_STATUS, PAY } from "./status";

export const metadata: Metadata = { title: "Campagnes" };
export const dynamic = "force-dynamic";

export default async function CampaignsPage({ searchParams }: { searchParams: Promise<{ tout?: string; ok?: string; err?: string }> }) {
  const { tout, ok, err } = await searchParams;
  const db = await getDb();
  const camps = await db.query.campaigns.findMany({
    where: tout ? undefined : (c, { inArray }) => inArray(c.status, ["a-signer", "a-payer", "en-preparation", "active"]),
    with: { brand: true },
    orderBy: (c) => [desc(c.createdAt)],
    limit: 200,
  });
  const links = camps.length ? await db.select().from(s.campaignVehicles).where(inArray(s.campaignVehicles.campaignId, camps.map((c) => c.id))) : [];
  // Véhicules proposables pour une campagne de test : ceux des propriétaires inscrits.
  const testable = await db
    .select({ id: s.vehicles.id, code: s.vehicles.code, model: s.vehicles.model, first: s.providers.firstName, last: s.providers.lastName })
    .from(s.vehicles)
    .innerJoin(s.providers, eq(s.providers.id, s.vehicles.providerId))
    .where(and(isNotNull(s.providers.userId), ne(s.vehicles.status, "refuse")))
    .orderBy(asc(s.vehicles.code))
    .limit(200);

  return (
    <>
      <PageHead eyebrow="Exploitation" title="Campagnes" actions={<Link href={tout ? "/admin/campagnes" : "/admin/campagnes?tout=1"} className="btn btn-outline-dark">{tout ? "Campagnes en cours" : "Afficher aussi les terminées"}</Link>}>
        Du contrat signé à la campagne qui roule : paiement, véhicules placés, floqueur envoyé, démarrage.
      </PageHead>
      <Flash ok={ok?.slice(0, 200)} err={err?.slice(0, 300)} />
      <Section title={`${camps.length} campagne${camps.length > 1 ? "s" : ""}`}>
        {camps.length === 0 ? (
          <Empty action={<Link href="/admin/propositions/nouvelle" className="btn btn-dark">Créer une proposition</Link>}>Aucune campagne en cours. Elles apparaissent ici dès qu&apos;une marque accepte une proposition ou commande en ligne.</Empty>
        ) : (
          <ul className="flex flex-col gap-3">
            {camps.map((c) => {
              const vs = links.filter((l) => l.campaignId === c.id);
              const posed = vs.filter((v) => v.wrapStatus === "pose").length;
              const st = CAMPAIGN_STATUS[c.status]!;
              return (
                <li key={c.id}>
                  <Link href={`/admin/campagnes/${c.id}`} className="flex flex-col gap-3 rounded-lg border border-line p-4 transition-colors hover:border-ink sm:flex-row sm:items-center" data-testid={`campaign-${c.contractRef}`}>
                    <div className="flex min-w-0 flex-1 flex-col gap-1">
                      <span className="flex flex-wrap items-center gap-2"><strong className="text-lg">{c.brand.name}</strong><Pill cls={st.cls}>{st.label}</Pill>{c.isTest && <Pill cls="bg-brand-soft text-brand" testId="campaign-test-pill">Test · non facturée</Pill>}</span>
                      <span className="text-sm text-muted">{c.contractRef} · {c.plan ? PLANS[c.plan].name : "—"} · {c.cities.join(", ") || "—"} · {c.months} mois</span>
                    </div>
                    <div className="grid grid-cols-3 gap-4 text-sm sm:w-[420px]">
                      <span className="flex flex-col"><span className="text-muted">Véhicules</span><strong className="tabular-nums">{vs.length}/{c.vehicleCount}</strong></span>
                      <span className="flex flex-col"><span className="text-muted">Floqués</span><strong className="tabular-nums">{posed}/{c.vehicleCount}</strong></span>
                      <span className="flex flex-col"><span className="text-muted">{c.status === "active" ? `Jusqu'au` : PAY[c.paymentStatus]}</span><strong>{c.status === "active" ? dateFr(c.endDate, { day: "numeric", month: "short" }) : c.monthlyPriceCents && !c.isTest ? `${money(c.monthlyPriceCents * c.vehicleCount)}/m` : "—"}</strong></span>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </Section>

      <Section id="test" title="Campagne de test" description="Pour essayer tout le parcours sans vraie marque : « Marque test », campagne active dès aujourd'hui, objectif km bas. Marquée test partout, exclue des revenus et des versements ; les e-mails partent à votre adresse avec « [Test] » dans l'objet.">
        <form action={createTestCampaignAction} className="grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_160px_auto]" data-testid="test-campaign-form">
          <input type="hidden" name="back" value="/admin/campagnes" />
          <label className="label">Véhicule
            <select name="vehicleId" className="field" defaultValue="nouveau">
              <option value="nouveau">Nouveau véhicule de test, à mon nom (je conduis moi-même)</option>
              {testable.map((v) => (
                <option key={v.id} value={v.id}>{v.code} · {v.model} · {v.first} {v.last}</option>
              ))}
            </select>
          </label>
          <label className="label">Objectif (km / jour)<input name="kmTarget" inputMode="numeric" defaultValue="5" className="field" /></label>
          <button className="btn btn-primary self-end font-bold">Créer la campagne de test</button>
        </form>
        <p className="text-sm text-muted">Avec un véhicule de test à votre nom, ouvrez <Link href="/conduite" className="link">/conduite</Link> sur votre téléphone avec ce compte. Avec le véhicule d&apos;un propriétaire, c&apos;est lui qui conduit depuis son compte.</p>
      </Section>
    </>
  );
}
