import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { getCurrentUser } from "@/lib/auth";
import { CITIES, VAT_REGIME } from "@/lib/config";
import { listPublicVehicles } from "@/lib/data";
import { getDb, schema as s } from "@/lib/db";
import { DEFAULT_PLAN, PLAN_LIST, isPlanAvailable } from "@/lib/plans";
import { OrderForm } from "./order-form";

export const metadata: Metadata = { title: "Commander une campagne" };
export const dynamic = "force-dynamic";

export default async function CommanderPage({ searchParams }: { searchParams: Promise<{ vehicule?: string; formule?: string }> }) {
  const { vehicule, formule } = await searchParams;
  const next = `/commander${vehicule ? `?vehicule=${encodeURIComponent(vehicule)}` : formule ? `?formule=${encodeURIComponent(formule)}` : ""}`;
  const user = await getCurrentUser();
  if (!user) redirect(`/connexion?next=${encodeURIComponent(next)}`);
  if (!user.role) redirect("/inscription");
  if (user.role !== "marque" || !user.brandId) redirect("/espace");

  const db = await getDb();
  const brand = await db.query.brands.findFirst({ where: eq(s.brands.id, user.brandId) });
  // Les voitures ne sont pas commandables en ligne tant que la finance n'a pas fixé leur prix (elles passent par un devis).
  const vehicles = (await listPublicVehicles()).filter((v) => v.status === "disponible" && v.kind !== "car");

  return (
    <>
      <SiteHeader />
      <main className="container-page flex flex-col gap-8 pt-12 pb-24">
        <div className="flex max-w-[760px] flex-col gap-3">
          <span className="eyebrow text-brand">Commande en ligne</span>
          <h1 className="h-display text-[clamp(34px,4vw,52px)] leading-[1.02]">Lancez votre campagne</h1>
          <p className="text-lg leading-7 text-muted">
            Choisissez votre formule et vos zones. Vous signez le contrat en ligne, vous payez au mois, et nous floquons vos véhicules.
          </p>
        </div>
        <OrderForm
          plans={PLAN_LIST}
          cities={CITIES}
          vehicles={vehicles.map((v) => ({ code: v.code, label: `${v.model} · ${v.city}`, city: v.city, kind: v.kind }))}
          initialVehicle={vehicles.some((v) => v.code === vehicule) ? vehicule : undefined}
          initialPlan={isPlanAvailable(formule) ? formule : DEFAULT_PLAN}
          vatRegime={VAT_REGIME}
          brand={{ name: brand?.name ?? "", vatNumber: brand?.vatNumber ?? "", address: brand?.address ?? "", signer: user.name ?? "" }}
        />
      </main>
      <SiteFooter />
    </>
  );
}
