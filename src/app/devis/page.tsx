import type { Metadata } from "next";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { CITIES, vehicles } from "@/lib/mock";
import { QuoteForm } from "./quote-form";

export const metadata: Metadata = { title: "Demande de devis" };

export default async function DevisPage({ searchParams }: { searchParams: Promise<{ vehicule?: string }> }) {
  const { vehicule } = await searchParams;
  const vehicleId = vehicles.some((v) => v.id === vehicule) ? vehicule : undefined;

  return (
    <>
      <SiteHeader />
      <main className="container-page flex flex-col gap-8 pt-12 pb-24">
        <div className="flex max-w-[720px] flex-col gap-3">
          <span className="eyebrow text-signal-ink">Demande de devis · 2 minutes</span>
          <h1 className="h-display text-[clamp(34px,4vw,52px)] leading-[1.02]">Construisons votre campagne</h1>
          <p className="text-lg leading-7 text-muted">
            Choisissez vos zones et votre flotte. Nous revenons vers vous sous 24 h avec un prix, des objectifs et un contrat à signer en ligne.
          </p>
        </div>
        <QuoteForm cities={CITIES} vehicleId={vehicleId} />
      </main>
      <SiteFooter />
    </>
  );
}
