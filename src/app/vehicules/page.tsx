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
  const trucks = vehicles.length - vans;
  const cities = new Set(vehicles.map((v) => v.city)).size;

  return (
    <>
      <SiteHeader active="/vehicules" />
      <main>
        <section className="bg-asphalt pt-10 pb-16 text-surface">
          <div className="container-page flex flex-wrap items-end justify-between gap-6">
            <div className="flex max-w-[700px] flex-col gap-3.5">
              <span className="inline-flex items-center gap-2 self-start rounded-full bg-asphalt-2 px-3 py-1.5 text-[13px] font-semibold text-signal">
                <span className="size-2 rounded-full bg-route-bright" />
                {vehicles.length} véhicules en ligne
              </span>
              <h1 className="h-display text-[clamp(36px,4.6vw,60px)] leading-none">Choisissez les véhicules qui porteront votre marque</h1>
              <p className="text-lg leading-7 text-line">Chaque véhicule indique sa zone de travail et ses kilomètres moyens. Tous sont équipables d&apos;un GPS Adsmove.</p>
            </div>
            <div className="grid min-w-0 flex-[0_1_460px] grid-cols-3 gap-3">
              {(
                [
                  [vans, "camionnettes"],
                  [trucks, "camions déménag."],
                  [cities, "villes"],
                ] as const
              ).map(([n, l]) => (
                <div key={l} className="flex flex-col rounded-[14px] bg-asphalt-2 px-4 py-3.5">
                  <span className="font-display text-[28px] leading-8 font-black text-signal">{n}</span>
                  <span className="text-[13px] text-line">{l}</span>
                </div>
              ))}
            </div>
          </div>
        </section>
        <section className="container-page -mt-8 pb-24">
          <Gallery vehicles={vehicles} cities={CITIES} />
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
