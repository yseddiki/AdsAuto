import { desc, eq, inArray } from "drizzle-orm";
import { getDb, schema as s } from "@/lib/db";
import { PLANS, euro } from "@/lib/plans";
import { adminAddObjective, adminMarkPaid, adminProposeVehicle, adminStartCampaign } from "../actions";

const STATUS: Record<string, { label: string; cls: string }> = {
  "a-signer": { label: "Contrat à signer", cls: "bg-line-soft text-muted" },
  "a-payer": { label: "À payer", cls: "bg-signal-soft text-signal-ink" },
  "en-preparation": { label: "Flocage à poser", cls: "bg-signal text-asphalt" },
  active: { label: "Active", cls: "bg-route-soft text-route" },
  terminee: { label: "Terminée", cls: "bg-line-soft text-muted" },
  annulee: { label: "Annulée", cls: "bg-danger-soft text-danger" },
  brouillon: { label: "Brouillon", cls: "bg-line-soft text-muted" },
};
const PAY: Record<string, string> = { "en-attente": "En attente", paye: "Payé", impaye: "Impayé", annule: "Abonnement arrêté" };

/** Commandes et campagnes : paiement par virement, démarrage, véhicules proposés, objectifs. */
export async function CampaignsSection() {
  const db = await getDb();
  const camps = await db.query.campaigns.findMany({
    where: (c, { inArray }) => inArray(c.status, ["a-signer", "a-payer", "en-preparation", "active"]),
    with: { brand: true },
    orderBy: (c) => [desc(c.createdAt)],
    limit: 50,
  });
  if (!camps.length) return null;
  const ids = camps.map((c) => c.id);
  const [contracts, links, offers, objectives] = await Promise.all([
    db.select().from(s.contracts).where(inArray(s.contracts.campaignId, ids)),
    db.select({ campaignId: s.campaignVehicles.campaignId, code: s.vehicles.code }).from(s.campaignVehicles).innerJoin(s.vehicles, eq(s.vehicles.id, s.campaignVehicles.vehicleId)).where(inArray(s.campaignVehicles.campaignId, ids)),
    db.select({ o: s.offers, code: s.vehicles.code }).from(s.offers).innerJoin(s.vehicles, eq(s.vehicles.id, s.offers.vehicleId)).where(inArray(s.offers.campaignId, ids)),
    db.select({ campaignId: s.objectives.campaignId }).from(s.objectives).where(inArray(s.objectives.campaignId, ids)),
  ]);

  return (
    <section className="card flex flex-col gap-4 p-6">
      <h2 className="font-display text-2xl font-extrabold">Commandes et campagnes</h2>
      {camps.map((c) => {
        const contract = contracts.find((x) => x.campaignId === c.id && x.kind === "marque");
        const vehicles = links.filter((l) => l.campaignId === c.id).map((l) => l.code);
        const pending = offers.filter((o) => o.o.campaignId === c.id && o.o.status === "proposee").map((o) => o.code);
        const nObj = objectives.filter((o) => o.campaignId === c.id).length;
        const st = STATUS[c.status]!;
        return (
          <details key={c.id} className="rounded-2xl border border-line p-4" open={c.status === "en-preparation"}>
            <summary className="flex cursor-pointer flex-wrap items-center gap-3">
              <strong>{c.contractRef}</strong>
              <span>{c.brand.name}</span>
              <span className="text-sm text-muted">
                {c.plan ? PLANS[c.plan].name : "—"} · {vehicles.length}/{c.vehicleCount || vehicles.length} véh. · {c.cities.join(", ") || "—"}
              </span>
              <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${st.cls}`}>{st.label}</span>
              <span className="text-xs text-muted">{PAY[c.paymentStatus]}{c.monthlyPriceCents ? ` · ${euro(c.monthlyPriceCents)}/véh./mois` : ""}</span>
            </summary>
            <div className="mt-4 flex flex-col gap-4 text-sm">
              <div className="flex flex-wrap items-center gap-3">
                {contract && <a href={`/contrats/${contract.id}/pdf`} className="font-semibold text-signal-ink underline">Contrat {contract.status === "signe" ? "signé" : "(non signé)"}</a>}
                <a href={`/commandes/${c.id}`} className="font-semibold text-signal-ink underline">Page de commande</a>
                {c.status === "a-payer" && c.paymentStatus !== "paye" && (
                  <form action={adminMarkPaid}><input type="hidden" name="campaignId" value={c.id} /><button className="btn btn-outline-dark min-h-9 px-3 text-sm">Marquer payé (virement)</button></form>
                )}
                {c.status === "en-preparation" && (
                  <form action={adminStartCampaign}><input type="hidden" name="campaignId" value={c.id} /><button className="btn btn-dark min-h-9 px-3 text-sm">Flocage posé : démarrer la campagne</button></form>
                )}
              </div>
              <p>
                <strong>Véhicules :</strong> {vehicles.join(", ") || "aucun"}
                {pending.length > 0 && <span className="text-muted"> · proposés en attente : {pending.join(", ")}</span>}
                {c.preferredVehicleCodes.length > 0 && <span className="text-muted"> · souhaités par le client : {c.preferredVehicleCodes.join(", ")}</span>}
                {" · "}<strong>{nObj}</strong> objectif{nObj > 1 ? "s" : ""}
              </p>
              <form action={adminProposeVehicle} className="flex flex-wrap items-end gap-2">
                <input type="hidden" name="campaignId" value={c.id} />
                <label className="label">Véhicule<input name="vehicleCode" placeholder="V012" className="field w-24 uppercase" required /></label>
                <label className="label">€/mois prestataire<input name="monthlyAmount" inputMode="decimal" placeholder="ex. 120" className="field w-28" /></label>
                <label className="label flex-1">Objectifs (résumé pour le prestataire)<input name="objectives" className="field" placeholder="ex. 500 km / semaine dans Bruxelles" /></label>
                <button className="btn btn-dark min-h-11 px-4 text-sm">Proposer au prestataire</button>
              </form>
              <form action={adminAddObjective} className="flex flex-wrap items-end gap-2">
                <input type="hidden" name="campaignId" value={c.id} />
                <label className="label">Véhicule<input name="vehicleCode" placeholder="V001" className="field w-24 uppercase" required /></label>
                <label className="label">Type
                  <select name="type" className="field"><option value="km">Kilomètres</option><option value="trajet">Trajet A → B</option><option value="stationnement">Stationnement (min)</option><option value="passages">Passages</option></select>
                </label>
                <label className="label">Période<select name="period" className="field"><option value="semaine">Semaine</option><option value="jour">Jour</option></select></label>
                <label className="label flex-1">Libellé<input name="label" className="field" placeholder="ex. 600 km / semaine dans Bruxelles" required /></label>
                <label className="label">Cible<input name="target" type="number" min={1} className="field w-24" required /></label>
                <button className="btn btn-outline-dark min-h-11 px-4 text-sm">Ajouter l&apos;objectif</button>
              </form>
            </div>
          </details>
        );
      })}
    </section>
  );
}
