import type { Metadata } from "next";
import Link from "next/link";
import { desc, eq, inArray } from "drizzle-orm";
import { CITIES, VAT_REGIME } from "@/lib/config";
import { getDb, schema as s } from "@/lib/db";
import { AVAILABLE_PLANS, MONTH_OPTIONS } from "@/lib/plans";
import { MIXES, WRAPS } from "@/lib/quote";
import { CONTACTS_PER_KM } from "@/lib/sales";
import { PageHead } from "../../ui";
import { ProposalBuilder } from "./proposal-builder";
import { kindLabel, placementLabels, typeOfKind } from "@/lib/vehicle-options";

export const metadata: Metadata = { title: "Nouvelle proposition" };
export const dynamic = "force-dynamic";

export default async function NewProposalPage({ searchParams }: { searchParams: Promise<{ prospect?: string }> }) {
  const { prospect } = await searchParams;
  const db = await getDb();
  const [prospects, vehicles] = await Promise.all([
    db.select().from(s.prospects).where(inArray(s.prospects.status, ["a-contacter", "contacte", "rdv", "proposition", "gagne"])).orderBy(desc(s.prospects.updatedAt)).limit(500),
    db
      .select({ v: s.vehicles, p: s.providers })
      .from(s.vehicles)
      .leftJoin(s.providers, eq(s.providers.id, s.vehicles.providerId))
      .where(inArray(s.vehicles.status, ["disponible", "bientot"]))
      .orderBy(s.vehicles.code)
      .limit(1000),
  ]);

  return (
    <>
      <div className="flex flex-col gap-3">
        <Link href="/admin/propositions" className="text-sm font-semibold text-muted hover:text-ink">← Propositions</Link>
        <PageHead eyebrow="Vente" title="Nouvelle proposition">
          La marque reçoit un lien vers une page à ses couleurs : flotte, zones, visibilité estimée et prix. Elle accepte en ligne, signe le contrat et paie au mois.
        </PageHead>
      </div>
      <ProposalBuilder
        prospects={prospects.map((p) => ({ id: p.id, company: p.company, contactName: p.contactName, email: p.email, city: p.city }))}
        initialProspectId={prospect}
        // Formules vendues aujourd'hui seulement (Pro GPS / boîtier : en développement).
        plans={AVAILABLE_PLANS.map((p) => ({ id: p.id, name: p.name, tagline: p.tagline, priceCents: p.monthlyPriceCents }))}
        cities={CITIES}
        vehicles={vehicles.map(({ v, p }) => ({
          code: v.code,
          model: v.model,
          city: v.city,
          kind: v.kind,
          kindLabel: kindLabel(v.kind),
          placements: placementLabels(v.placements, typeOfKind(v.kind)),
          kmPerWeek: v.kmPerWeek,
          surfaceM2: v.surfaceM2,
          owner: p ? (p.company ?? `${p.firstName} ${p.lastName.slice(0, 1)}.`) : v.ownerLabel ?? "",
        }))}
        months={MONTH_OPTIONS}
        mixes={MIXES}
        wraps={WRAPS}
        contactsPerKm={CONTACTS_PER_KM}
        vatRegime={VAT_REGIME}
      />
    </>
  );
}
