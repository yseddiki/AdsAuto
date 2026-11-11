import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { getCampaignView } from "@/lib/data";
import { CampaignDashboard } from "../../dashboard";

export const metadata: Metadata = { title: "Vue de la marque", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

/** « Voir comme la marque » : l'admin ouvre le tableau de bord d'une campagne, en lecture seule. */
export default async function BrandPreview({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireRole("admin", `/marque/apercu/${id}`);
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const c = await getCampaignView(id);
  if (!c) notFound();
  const banner = (
    <div className="flex flex-wrap items-center justify-between gap-3 bg-band px-4 py-2.5 text-sm text-paper" role="note" data-testid="brand-preview-banner">
      <span><strong>Vue de la marque, lecture seule.</strong> Exactement ce que {c.brand} voit (km mesurés uniquement).</span>
      <Link href={`/admin/campagnes/${c.id}`} className="font-semibold text-paper underline underline-offset-4">← Retour au back-office</Link>
    </div>
  );
  return <CampaignDashboard c={c} isDemo={user.isDemo} readOnly reportHref={`/marque/apercu/${c.id}/rapport${c.isTest ? "?semaine=en-cours" : ""}`} banner={banner} />;
}
