import type { Metadata, Viewport } from "next";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { getCurrentUser } from "@/lib/auth";
import { SITE_URL } from "@/lib/config";
import { getDb, schema as s } from "@/lib/db";
import { brusselsMidnight, mondayOf, todayBrussels } from "@/lib/format";
import { closeStaleTrips, driverVehicles, ownTripsOnly, recentTrips } from "@/lib/trips";
import { DriverApp } from "./driver-app";

export const metadata: Metadata = { title: "Conduite", robots: { index: false, follow: false } };
export const viewport: Viewport = { themeColor: "#16181D", viewportFit: "cover", width: "device-width", initialScale: 1 };
export const dynamic = "force-dynamic";

/** Écran chauffeur : Démarrer / Arrêt / Reprendre / Terminer, GPS du téléphone pendant le trajet seulement. */
export default async function ConduitePage() {
  const user = await getCurrentUser();
  if (!user) redirect("/connexion?next=/conduite");
  if (!user.role) redirect("/inscription");
  if (user.role === "marque") redirect("/marque");

  await closeStaleTrips();
  const vehicles = await driverVehicles(user);
  const trips = await recentTrips(vehicles.map((v) => v.id), brusselsMidnight(mondayOf(todayBrussels())), ownTripsOnly(user));
  let firstName = user.name?.split(/\s+/)[0] ?? "";
  if (user.providerId) {
    const db = await getDb();
    const p = await db.query.providers.findFirst({ where: eq(s.providers.id, user.providerId), columns: { firstName: true } });
    firstName = p?.firstName ?? firstName;
  }

  return <DriverApp vehicles={vehicles} trips={trips} firstName={firstName || "chauffeur"} role={user.role} siteUrl={SITE_URL} />;
}
