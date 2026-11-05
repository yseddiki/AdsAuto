import type { Metadata } from "next";
import Link from "next/link";
import { desc, inArray } from "drizzle-orm";
import { getDb, schema as s } from "@/lib/db";
import { PLANS } from "@/lib/plans";
import { Empty, PageHead, Pill, Section, dateFr, money } from "../ui";
import { CAMPAIGN_STATUS, PAY } from "./status";

export const metadata: Metadata = { title: "Campagnes" };
export const dynamic = "force-dynamic";

export default async function CampaignsPage({ searchParams }: { searchParams: Promise<{ tout?: string }> }) {
  const { tout } = await searchParams;
  const db = await getDb();
  const camps = await db.query.campaigns.findMany({
    where: tout ? undefined : (c, { inArray }) => inArray(c.status, ["a-signer", "a-payer", "en-preparation", "active"]),
    with: { brand: true },
    orderBy: (c) => [desc(c.createdAt)],
    limit: 200,
  });
  const links = camps.length ? await db.select().from(s.campaignVehicles).where(inArray(s.campaignVehicles.campaignId, camps.map((c) => c.id))) : [];

  return (
    <>
      <PageHead eyebrow="Exploitation" title="Campagnes" actions={<Link href={tout ? "/admin/campagnes" : "/admin/campagnes?tout=1"} className="btn btn-outline-dark">{tout ? "Campagnes en cours" : "Afficher aussi les terminées"}</Link>}>
        Du contrat signé à la campagne qui roule : paiement, véhicules placés, floqueur envoyé, démarrage.
      </PageHead>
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
                  <Link href={`/admin/campagnes/${c.id}`} className="flex flex-col gap-3 rounded-2xl border border-line p-4 transition-colors hover:border-asphalt sm:flex-row sm:items-center" data-testid={`campaign-${c.contractRef}`}>
                    <div className="flex min-w-0 flex-1 flex-col gap-1">
                      <span className="flex flex-wrap items-center gap-2"><strong className="text-lg">{c.brand.name}</strong><Pill cls={st.cls}>{st.label}</Pill></span>
                      <span className="text-sm text-muted">{c.contractRef} · {c.plan ? PLANS[c.plan].name : "—"} · {c.cities.join(", ") || "—"} · {c.months} mois</span>
                    </div>
                    <div className="grid grid-cols-3 gap-4 text-sm sm:w-[420px]">
                      <span className="flex flex-col"><span className="text-muted">Véhicules</span><strong className="tabular-nums">{vs.length}/{c.vehicleCount}</strong></span>
                      <span className="flex flex-col"><span className="text-muted">Floqués</span><strong className="tabular-nums">{posed}/{c.vehicleCount}</strong></span>
                      <span className="flex flex-col"><span className="text-muted">{c.status === "active" ? `Jusqu'au` : PAY[c.paymentStatus]}</span><strong>{c.status === "active" ? dateFr(c.endDate, { day: "numeric", month: "short" }) : c.monthlyPriceCents ? `${money(c.monthlyPriceCents * c.vehicleCount)}/m` : "—"}</strong></span>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </Section>
    </>
  );
}
