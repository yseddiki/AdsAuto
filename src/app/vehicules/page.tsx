import type { Metadata } from "next";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { CITIES } from "@/lib/config";
import { listPublicVehicles } from "@/lib/data";
import { Gallery } from "./gallery";

export const metadata: Metadata = { title: "Véhicules en ligne" };
export const dynamic = "force-dynamic";

export default async function VehiculesPage() {
  const vehicles = await listPublicVehicles();
  const vans = vehicles.filter((v) => v.kind === "van").length;
  const cities = new Set(vehicles.map((v) => v.city)).size;
  const trucks = vehicles.filter((v) => v.kind === "truck").length;
  const cars = vehicles.filter((v) => v.kind === "car").length;
  // La colonne « voitures » n'apparaît que s'il y en a en ligne.
  const stats = [[vans, "camionnettes"], [trucks, "camions de déménagement"], ...(cars > 0 ? [[cars, "voitures"] as const] : []), [cities, "villes"]] as const;

  return (
    <>
      <SiteHeader active="/vehicules" />
      <main>
        <section className="border-b border-line">
          <div className="container-page flex flex-wrap items-end justify-between gap-x-12 gap-y-8 pt-12 pb-12">
            <div className="flex max-w-[720px] flex-col gap-4">
              <h1 className="h-display text-[clamp(40px,5.2vw,72px)]">Choisissez les véhicules qui porteront votre marque.</h1>
              <p className="text-lg text-muted">Chaque véhicule indique sa zone de travail et ses kilomètres moyens. Tous sont équipables d&apos;un GPS Ads Auto.</p>
            </div>
            <dl className={`grid min-w-0 flex-[0_1_440px] border-t border-ink ${stats.length === 4 ? "grid-cols-2 gap-x-5 sm:grid-cols-4" : "grid-cols-3"}`}>
              {stats.map(([n, l], i) => (
                <div key={l} className={`flex flex-col-reverse gap-0.5 pt-3 ${stats.length === 4 ? "pr-2" : i > 0 ? "border-l border-line pl-4" : "pr-4"}`}>
                  <dt className="text-[14px] leading-tight text-muted">{l}</dt>
                  <dd className="font-display text-4xl font-bold tabular-nums">{n}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>
        <section className="container-page pt-8 pb-24">
          <Gallery vehicles={vehicles} cities={CITIES} />
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
