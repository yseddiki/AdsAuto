import type { Metadata } from "next";
import Link from "next/link";
import { eq } from "drizzle-orm";
import { requireRole } from "@/lib/auth";
import { getActiveCampaignIdForBrand, getCampaignView } from "@/lib/data";
import { getDb, schema as s } from "@/lib/db";
import { CampaignDashboard, Orders, Shell } from "./dashboard";

export const metadata: Metadata = { title: "Tableau de bord marque" };
export const dynamic = "force-dynamic";

export default async function BrandDashboard() {
  const user = await requireRole("marque", "/marque");
  const db = await getDb();
  const brand = user.brandId ? await db.query.brands.findFirst({ where: eq(s.brands.id, user.brandId) }) : undefined;
  const brandName = brand?.name ?? "Ma marque";
  const campaignId = user.brandId ? await getActiveCampaignIdForBrand(user.brandId) : null;
  const c = campaignId ? await getCampaignView(campaignId) : null;
  const initials = brandName.split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("");

  if (!c) {
    return (
      <Shell brand={brandName} initials={initials}>
        <div className="card flex max-w-2xl flex-col items-start gap-4 rounded-lg p-8">
          <h1 className="h-display text-4xl">Bienvenue, {brandName}.</h1>
          <p className="text-lg text-muted">
            Pas encore de campagne en route. Dès la pose du flocage, vous verrez ici vos véhicules sur la carte, vos objectifs et vos kilomètres en temps réel.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link href="/commander" className="btn btn-lg btn-primary font-bold">Commander une campagne</Link>
            <Link href="/vehicules" className="btn btn-lg btn-outline-dark">Voir les véhicules</Link>
          </div>
        </div>
        {user.brandId && <Orders brandId={user.brandId} />}
      </Shell>
    );
  }

  return <CampaignDashboard c={c} isDemo={user.isDemo} orders={user.brandId ? <Orders brandId={user.brandId} /> : null} />;
}
