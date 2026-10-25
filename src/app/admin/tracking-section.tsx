import { and, asc, eq, isNotNull, ne } from "drizzle-orm";
import { getDb, schema as s } from "@/lib/db";
import { SITE_URL } from "@/lib/config";
import { adminSetTracking } from "../actions";

/** Appareils de suivi des véhicules des prestataires inscrits. */
export async function TrackingSection() {
  const db = await getDb();
  const rows = await db
    .select({ v: s.vehicles, p: s.providers })
    .from(s.vehicles)
    .innerJoin(s.providers, eq(s.providers.id, s.vehicles.providerId))
    .where(and(isNotNull(s.providers.userId), ne(s.vehicles.status, "refuse")))
    .orderBy(asc(s.vehicles.code))
    .limit(200);

  return (
    <section className="card flex flex-col gap-3 p-6">
      <h2 className="font-display text-2xl font-extrabold">Suivi GPS des véhicules</h2>
      <p className="text-sm text-muted">
        <strong>Application</strong> : le prestataire installe Traccar Client, URL <code>{SITE_URL}/api/traccar/osmand</code>, identifiant ci-dessous (il peut aussi l&apos;activer seul depuis son espace).{" "}
        <strong>Boîtier</strong> : saisir l&apos;IMEI ; le boîtier est déclaré dans le serveur Traccar avec le même identifiant.
      </p>
      {rows.length === 0 && <p className="text-muted">Aucun véhicule de prestataire inscrit.</p>}
      <ul className="flex flex-col">
        {rows.map(({ v, p }) => (
          <li key={v.id} className="flex flex-wrap items-center justify-between gap-3 border-t border-line-soft py-3 text-sm">
            <span>
              <strong>{v.code}</strong> · {v.model} · {p.firstName} {p.lastName}{" "}
              {v.trackingDeviceId ? (
                <span className="text-muted">
                  · {v.trackingMode === "boitier" ? "boîtier" : "app"} <code className="font-semibold text-asphalt">{v.trackingDeviceId}</code>
                </span>
              ) : (
                <span className="text-muted">· pas de suivi</span>
              )}{" "}
              <span className={v.gpsOnline ? "text-route" : "text-muted"}>{v.lastSeenAt ? `· vu ${v.lastSeenAt.toLocaleString("fr-BE", { timeZone: "Europe/Brussels" })}` : ""}</span>
            </span>
            <form action={adminSetTracking} className="flex flex-wrap items-center gap-2">
              <input type="hidden" name="vehicleId" value={v.id} />
              <select name="mode" defaultValue={v.trackingMode ?? "app"} className="field min-h-9 py-0 text-sm">
                <option value="app">App</option>
                <option value="boitier">Boîtier</option>
              </select>
              <input name="deviceId" placeholder="IMEI (vide = générer pour l'app)" className="field min-h-9 w-56 text-sm" />
              <button className="btn btn-outline-dark min-h-9 px-3 text-sm">Enregistrer</button>
            </form>
          </li>
        ))}
      </ul>
    </section>
  );
}
