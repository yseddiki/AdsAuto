import type { Metadata } from "next";
import { desc, eq, inArray, sql } from "drizzle-orm";
import { Logo } from "@/components/site-chrome";
import { LogoutButton } from "@/components/logout";
import { requireRole } from "@/lib/auth";
import { getDb, schema as s } from "@/lib/db";
import { setQuoteStatus, setVehicleStatus } from "../actions";
import { GpsKeyForm } from "./gps-key-form";
import { CampaignsSection } from "./campaigns-section";
import { TrackingSection } from "./tracking-section";

export const metadata: Metadata = { title: "Administration" };
export const dynamic = "force-dynamic";

const QUOTE_STATUS = { nouvelle: "Nouvelle", "en-cours": "En cours", gagnee: "Gagnée", perdue: "Perdue" } as const;

export default async function AdminPage() {
  await requireRole("admin", "/admin");
  const db = await getDb();

  const [counts] = await db
    .select({
      vehicles: sql<number>`count(*) filter (where ${s.vehicles.status} in ('disponible','en-campagne','bientot'))::int`,
      pending: sql<number>`count(*) filter (where ${s.vehicles.status} = 'en-verification')::int`,
      online: sql<number>`count(*) filter (where ${s.vehicles.gpsOnline})::int`,
    })
    .from(s.vehicles);
  const pending = await db
    .select({ v: s.vehicles, p: s.providers })
    .from(s.vehicles)
    .leftJoin(s.providers, eq(s.providers.id, s.vehicles.providerId))
    .where(eq(s.vehicles.status, "en-verification"))
    .orderBy(desc(s.vehicles.createdAt));
  const inCampaign = await db
    .select({ v: s.vehicles })
    .from(s.vehicles)
    .where(inArray(s.vehicles.status, ["en-campagne"]))
    .orderBy(s.vehicles.code);
  const quotes = await db.select().from(s.quoteRequests).orderBy(desc(s.quoteRequests.createdAt)).limit(100);

  return (
    <div className="min-h-screen bg-surface">
      <header className="bg-asphalt text-surface">
        <div className="container-page flex flex-wrap items-center justify-between gap-4 py-3.5">
          <Logo />
          <span className="font-semibold">Administration</span>
          <LogoutButton className="text-sm text-line underline" />
        </div>
      </header>
      <main className="container-page flex flex-col gap-8 py-8">
        <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-4">
          {[
            ["Véhicules en ligne", counts?.vehicles ?? 0],
            ["À vérifier", counts?.pending ?? 0],
            ["GPS connectés", counts?.online ?? 0],
            ["Demandes de devis", quotes.length],
          ].map(([l, n]) => (
            <div key={l} className="card flex flex-col p-5"><span className="text-sm text-muted">{l}</span><span className="font-display text-4xl font-black">{n}</span></div>
          ))}
        </div>

        <CampaignsSection />

        <section className="card flex flex-col gap-3 p-6">
          <h2 className="font-display text-2xl font-extrabold">Véhicules à vérifier</h2>
          {pending.length === 0 ? (
            <p className="text-muted">Rien à vérifier.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-sm">
                <thead><tr className="text-left text-muted"><th className="py-2">Véhicule</th><th>Prestataire</th><th>Zone</th><th>Km/sem.</th><th>Déposé le</th><th /></tr></thead>
                <tbody>
                  {pending.map(({ v, p }) => (
                    <tr key={v.id} className="border-t border-line-soft align-top">
                      <td className="py-3"><strong>{v.model}</strong><br /><span className="text-muted">{v.plate} · {v.code}</span></td>
                      <td className="py-3">{p ? `${p.firstName} ${p.lastName}` : "—"}<br /><span className="text-muted">{p?.email}{p?.phone ? ` · ${p.phone}` : ""}</span></td>
                      <td className="py-3">{v.city}</td>
                      <td className="py-3">~{v.kmPerWeek}</td>
                      <td className="py-3">{v.createdAt.toLocaleDateString("fr-BE")}</td>
                      <td className="py-3">
                        <form action={setVehicleStatus} className="flex gap-2">
                          <input type="hidden" name="vehicleId" value={v.id} />
                          <button name="status" value="disponible" className="btn btn-dark min-h-9 px-3 text-sm">Valider</button>
                          <button name="status" value="refuse" className="btn btn-outline-dark min-h-9 px-3 text-sm">Refuser</button>
                        </form>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <TrackingSection />

        <section className="card flex flex-col gap-3 p-6">
          <h2 className="font-display text-2xl font-extrabold">Clés API GPS (boîtiers connectés directement)</h2>
          <p className="text-sm text-muted">Chaque boîtier envoie ses positions à <code>/api/gps</code> avec sa clé. Régénérer une clé désactive l&apos;ancienne.</p>
          <ul className="flex flex-col">
            {inCampaign.map(({ v }) => (
              <li key={v.id} className="flex flex-wrap items-center justify-between gap-3 border-t border-line-soft py-3">
                <span><strong>{v.code}</strong> · {v.model} {v.plate ? `· ${v.plate}` : ""} <span className={v.gpsOnline ? "text-route" : "text-danger"}>{v.gpsOnline ? "● en ligne" : "● hors ligne"}</span></span>
                <GpsKeyForm vehicleId={v.id} hasKey={Boolean(v.gpsDeviceKeyHash)} />
              </li>
            ))}
          </ul>
        </section>

        <section className="card flex flex-col gap-3 p-6">
          <h2 className="font-display text-2xl font-extrabold">Demandes de devis</h2>
          {quotes.length === 0 ? (
            <p className="text-muted">Aucune demande pour l&apos;instant.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] text-sm">
                <thead><tr className="text-left text-muted"><th className="py-2">Reçue</th><th>Entreprise</th><th>Contact</th><th>Demande</th><th>Statut</th></tr></thead>
                <tbody>
                  {quotes.map((q) => (
                    <tr key={q.id} className="border-t border-line-soft align-top">
                      <td className="py-3 whitespace-nowrap">{q.createdAt.toLocaleDateString("fr-BE")}</td>
                      <td className="py-3"><strong>{q.company}</strong></td>
                      <td className="py-3">{q.contactName}<br /><a href={`mailto:${q.email}`} className="text-signal-ink underline">{q.email}</a>{q.phone ? <><br />{q.phone}</> : null}</td>
                      <td className="py-3">{q.vehicleCount} véh. · {q.mix} · {q.duration}<br /><span className="text-muted">{q.cities.join(", ")} · {q.wrap}{q.vehicleCode ? ` · ${q.vehicleCode}` : ""}</span>{q.notes ? <><br /><em className="text-muted">{q.notes}</em></> : null}</td>
                      <td className="py-3">
                        <form action={setQuoteStatus} className="flex flex-wrap gap-1">
                          <input type="hidden" name="quoteId" value={q.id} />
                          {Object.entries(QUOTE_STATUS).map(([k, l]) => (
                            <button key={k} name="status" value={k} className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${q.status === k ? "border-asphalt bg-asphalt text-surface" : "border-line"}`}>{l}</button>
                          ))}
                        </form>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
