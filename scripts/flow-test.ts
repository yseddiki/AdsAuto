/**
 * Test d'intégration : proposition → acceptation → signature → paiement → convention propriétaire → flocage
 * → démarrage → versements → objectif GPS « passages ». Base Postgres en mémoire (PGlite) avec les données démo.
 *   npm run test:flow
 */
import { eq, and } from "drizzle-orm";
import { getDb, schema as s } from "@/lib/db";
import { acceptProposal, declineProposal, effectiveStatus, newToken, nextProposalRef } from "@/lib/sales";
import { completeWrap, scheduleWrap, startCampaign } from "@/lib/wrapping";
import { createProviderContract, markCampaignPaid, signSimple } from "@/lib/contracts";
import { computePayouts, generatePayouts, markPayoutPaid, previousMonth } from "@/lib/payouts";
import { ingestPositions } from "@/lib/gps";
import { addDays, todayBrussels } from "@/lib/format";

async function main() {
  process.env.PGLITE_DIR = "memory";
let fails = 0;
const ok = (name: string, cond: unknown, extra = "") => {
  if (!cond) fails++;
  console.log(`${cond ? "OK  " : "FAIL"} ${name}${extra ? ` — ${extra}` : ""}`);
};

const db = await getDb();
const brandUser = await db.query.users.findFirst({ where: eq(s.users.authSub, "demo|marque") });
const brand = await db.query.brands.findFirst({ where: eq(s.brands.ownerUserId, brandUser!.id) });
const user = { id: brandUser!.id, email: brandUser!.email, name: "Test", role: "marque" as const, brandId: brand!.id, providerId: null, isDemo: true };

// 1. Proposition → acceptation
const [prop] = await db.insert(s.proposals).values({
  token: newToken(), reference: await nextProposalRef(), company: "Test SA", title: "Test", plan: "essentiel", vehicleCount: 1, months: 3,
  monthlyPriceCents: 30000, cities: ["Bruxelles"], validUntil: addDays(todayBrussels(), 10), status: "envoyee",
}).returning();
const res = await acceptProposal(prop!, user, { company: "Test SA", vatNumber: "", address: "Rue Test 1, 1000 Bruxelles", signerName: "Jean Test" });
ok("proposition acceptée → campagne", "campaignId" in res);
const campaignId = (res as { campaignId: string }).campaignId;
const again = await acceptProposal({ ...prop!, status: "envoyee" }, user, { company: "x", vatNumber: "", address: "x", signerName: "x" });
ok("double acceptation refusée", "error" in again);
const camp = await db.query.campaigns.findFirst({ where: eq(s.campaigns.id, campaignId) });
ok("prix négocié repris", camp?.monthlyPriceCents === 30000 && camp.status === "a-signer");
const contract = await db.query.contracts.findFirst({ where: and(eq(s.contracts.campaignId, campaignId), eq(s.contracts.kind, "marque")) });
ok("contrat marque créé", !!contract);

// Expiration / refus
ok("expiration calculée", effectiveStatus({ status: "envoyee", validUntil: "2000-01-01" }) === "expiree");
const [prop2] = await db.insert(s.proposals).values({ token: newToken(), reference: await nextProposalRef(), company: "Refus SA", title: "R", plan: "essentiel", vehicleCount: 1, months: 1, monthlyPriceCents: 20000, validUntil: addDays(todayBrussels(), 5), status: "vue" }).returning();
ok("refus enregistré", await declineProposal(prop2!, "Budget trop élevé"));

// 2. Signature + paiement → en préparation
await signSimple(contract!, { name: "Jean Test", ip: "127.0.0.1", userAgent: "test" });
await markCampaignPaid(campaignId);
const c2 = await db.query.campaigns.findFirst({ where: eq(s.campaigns.id, campaignId) });
ok("signé + payé → en préparation", c2?.status === "en-preparation", c2?.status);

// 3. Offre au prestataire démo → convention signée → véhicule rejoint la campagne
const v = await db.query.vehicles.findFirst({ where: eq(s.vehicles.code, "V004") });
const prov = await db.query.providers.findFirst({ where: eq(s.providers.email, "demo-prestataire@adsauto.be") });
await db.update(s.vehicles).set({ providerId: prov!.id, status: "disponible" }).where(eq(s.vehicles.id, v!.id));
const [offer] = await db.insert(s.offers).values({ campaignId, vehicleId: v!.id, duration: "3 mois", area: "Bruxelles", objectivesSummary: "test", monthlyAmountCents: 12000 }).returning();
const pc = await createProviderContract(offer!.id);
await signSimple(pc, { name: "Karim D.", ip: "127.0.0.1", userAgent: "test" });
const link = await db.query.campaignVehicles.findFirst({ where: and(eq(s.campaignVehicles.campaignId, campaignId), eq(s.campaignVehicles.vehicleId, v!.id)) });
ok("véhicule placé, flocage à planifier", link?.wrapStatus === "a-planifier");

// 4. Flocage planifié → posé → démarrage
ok("démarrage refusé tant que non floqué", "error" in (await startCampaign(campaignId)));
const wrapper = (await db.select().from(s.wrappers))[0]!;
const sch = await scheduleWrap(campaignId, v!.id, { wrapperId: wrapper.id, scheduledAt: new Date(Date.now() + 86_400_000), address: "Atelier", costCents: 45000, notes: null });
ok("flocage planifié", "ok" in sch);
const done = await completeWrap(campaignId, v!.id, [], "Floqueur test");
ok("flocage posé, tout est floqué", "ok" in done && done.allDone === true);
const st = await startCampaign(campaignId);
ok("campagne démarrée", "ok" in st);
const c3 = await db.query.campaigns.findFirst({ where: eq(s.campaigns.id, campaignId) });
ok("statut actif", c3?.status === "active");

// 5. Versements (campagne démo Brasserie Nova, mois précédent)
const month = previousMonth();
const due = await computePayouts(month);
ok("versements calculés", due.length > 0, `${due.length} lignes, ${due.reduce((a, d) => a + d.amountCents, 0) / 100} €`);
ok("prorata ≤ montant mensuel", due.every((d) => d.amountCents <= d.monthlyCents && d.days >= 1));
const gen = await generatePayouts(month);
ok("versements enregistrés", "created" in gen && gen.created === due.length, JSON.stringify(gen));
const gen2 = await generatePayouts(month);
ok("pas de doublon", "created" in gen2 && gen2.created === 0);
const one = (await db.select().from(s.payouts))[0]!;
await markPayoutPaid(one.id, "REF-TEST");
ok("versement payé", (await db.query.payouts.findFirst({ where: eq(s.payouts.id, one.id) }))?.status === "paye");

// 6. Objectif GPS « passages » sur le véhicule de la nouvelle campagne
const zone = { name: "Magasin", center: [50.85, 4.35] as [number, number], radiusM: 150 };
const [obj] = await db.insert(s.objectives).values({ campaignId, vehicleId: v!.id, type: "passages", period: "jour", label: "2 passages devant le magasin", target: 2, unit: "passages", zone }).returning();
const t0 = Date.now() - 50 * 60_000;
const pts = [[50.86, 4.36], [50.85, 4.35], [50.86, 4.36], [50.8501, 4.3501], [50.86, 4.36]].map(([lat, lng], i) => ({ lat: lat!, lng: lng!, speedKmh: 30, recordedAt: new Date(t0 + i * 5 * 60_000) }));
const ing = await ingestPositions(v!.id, pts);
const prog = await db.query.objectiveProgress.findFirst({ where: and(eq(s.objectiveProgress.objectiveId, obj!.id), eq(s.objectiveProgress.periodStart, todayBrussels())) });
ok("passages détectés par GPS", prog?.done === 2, `done=${prog?.done}`);
ok("objectif atteint signalé", ing.reached.includes("2 passages devant le magasin"), JSON.stringify(ing.reached));

console.log(fails ? `\n${fails} échec(s)` : "\nTout est vert.");
process.exit(fails ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
