import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { getCurrentUser } from "@/lib/auth";
import { getDb, schema as s } from "@/lib/db";
import { PLANS, euro } from "@/lib/plans";
import { withExcl } from "@/lib/config";
import { effectiveStatus, getProposalByToken, proposalTotals } from "@/lib/sales";
import { AcceptForm } from "./accept-form";

export const metadata: Metadata = { title: "Accepter la proposition", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function AcceptPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const p = await getProposalByToken(token);
  if (!p) notFound();
  const here = `/proposition/${token}/accepter`;
  const user = await getCurrentUser();
  if (!user) redirect(`/connexion?next=${encodeURIComponent(here)}`);
  if (!user.role) redirect(`/inscription?next=${encodeURIComponent(here)}`);

  const st = effectiveStatus(p);
  if (st === "acceptee" && p.campaignId && user.role === "marque") redirect(`/commandes/${p.campaignId}`);
  if (st !== "envoyee" && st !== "vue") redirect(`/proposition/${token}`);

  const db = await getDb();
  const brand = user.brandId ? await db.query.brands.findFirst({ where: eq(s.brands.id, user.brandId) }) : null;
  const t = proposalTotals(p);

  return (
    <>
      <SiteHeader />
      <main className="container-page grid grid-cols-1 items-start gap-8 pt-12 pb-24 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="card flex min-w-0 flex-col gap-6 rounded-lg p-6 sm:p-8">
          <div className="flex flex-col gap-2">
            <Link href={`/proposition/${token}`} className="text-sm font-semibold text-muted hover:text-ink">← Revoir la proposition</Link>
            <h1 className="h-display text-[clamp(30px,3.6vw,44px)] leading-[1.05]">Encore une minute.</h1>
            <p className="text-muted">Ces informations figurent sur votre contrat. Vous le relisez avant de signer.</p>
          </div>
          {user.role !== "marque" ? (
            <p role="alert" className="rounded-lg bg-danger-soft p-4 text-sm font-semibold text-danger">
              Vous êtes connecté avec un compte {user.role}. Déconnectez-vous puis reconnectez-vous avec le compte de la marque pour accepter.
            </p>
          ) : (
            <AcceptForm token={token} initial={{ company: brand?.name && brand.name !== "" ? brand.name : p.company, vatNumber: brand?.vatNumber ?? "", address: brand?.address ?? "", signerName: p.contactName ?? user.name ?? "" }} />
          )}
        </div>
        <aside className="flex flex-col gap-3 rounded-lg bg-ink p-6 text-paper">
          <span className="eyebrow text-paper">{p.reference}</span>
          <h2 className="font-display text-xl font-extrabold">{p.title}</h2>
          {[
            ["Formule", PLANS[p.plan].name],
            ["Véhicules", String(p.vehicleCount)],
            ["Zones", p.cities.join(", ")],
            ["Durée", `${p.months} mois`],
            ["Par mois", withExcl(euro(t.monthlyHt))],
          ].map(([k, v]) => (
            <div key={k} className="flex justify-between gap-3 border-b border-ink-2 pb-2.5 text-sm">
              <span className="text-line">{k}</span>
              <span className="text-right font-bold">{v}</span>
            </div>
          ))}
        </aside>
      </main>
      <SiteFooter />
    </>
  );
}
