/**
 * Test d'intégration : proposition → acceptation → signature → paiement → convention propriétaire → flocage
 * → démarrage → versements → objectif GPS « passages ». Base Postgres en mémoire (PGlite) avec les données démo.
 *   npm run test:flow
 */
import { eq, and } from "drizzle-orm";
import { getDb, schema as s } from "@/lib/db";
import { acceptProposal, declineProposal, effectiveStatus, newToken, nextProposalRef } from "@/lib/sales";
import { completeWrap, loadWrapJob, scheduleWrap, startCampaign, wrapWork } from "@/lib/wrapping";
import { wrapAppointmentEmail, wrapJobEmail } from "@/lib/email/sales-templates";
import { listPublicVehicles } from "@/lib/data";
import { createProviderContract, markCampaignPaid, signSimple } from "@/lib/contracts";
import { computePayouts, generatePayouts, markPayoutPaid, previousMonth } from "@/lib/payouts";
import { ingestPositions } from "@/lib/gps";
import { addDays, todayBrussels } from "@/lib/format";
import { OWNER_LEAD_MAX_EVENTS, linkOwnerLeadToProvider, saveOwnerLead } from "@/lib/owner-leads-db";
import { parseOwnerLead, type OwnerLeadInput } from "@/lib/owner-leads";
import { SHOW_CARS_PUBLICLY, vehicleTypeInput, vehicleTypeLabel, wrapPlacementInstruction } from "@/lib/vehicle-options";
import { csvCell } from "@/lib/csv";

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
const user = { id: brandUser!.id, email: brandUser!.email, name: "Test", role: "marque" as const, brandId: brand!.id, providerId: null, isDemo: true, emailVerified: true };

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
// Le floqueur et le propriétaire voient les emplacements acceptés (jamais « Flocage complet » seul).
await db.update(s.vehicles).set({ placements: ["flanc-gauche", "arriere"], color: "gris" }).where(eq(s.vehicles.id, v!.id));
const job = await loadWrapJob(campaignId, v!.id);
const jobMail = job ? wrapJobEmail(job) : null;
ok(
  "e-mail floqueur : type, couleur lisible et emplacements autorisés",
  Boolean(jobMail?.text.includes("Emplacements : Ne poser que sur : Flanc gauche, Portes arrière.") && jobMail.text.includes("limité aux emplacements") && /Véhicule : (Camionnette|Camion|Voiture) · .* · Gris/.test(jobMail.text)),
  jobMail?.text.split("\n").filter((l) => /Véhicule|Travail|Emplacements/.test(l)).join(" | "),
);
ok("e-mail propriétaire : emplacements rappelés", Boolean(job && wrapAppointmentEmail(job).html.includes("Ne poser que sur")));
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

// 7. Candidats propriétaires : note admin protégée des renvois (B2), liaison au compte seulement si l'e-mail est vérifié (B1)
const leadOf = (body: Record<string, unknown>) => {
  const r = parseOwnerLead(body);
  if (!r.ok) throw new Error(`pré-inscription invalide : ${JSON.stringify(r.errors)}`);
  return r.data as OwnerLeadInput;
};
const lead = await saveOwnerLead(
  leadOf({ fullName: "Zoé Candidate", phone: "+32 470 12 34 56", email: "Zoe.Candidate@example.be", locality: "Anderlecht", vehicleType: "camionnette", vehicleMake: "Renault", vehicleModel: "Master", vehicleColor: "blanc", placements: ["arriere", "flanc-gauche", "inconnu", "arriere"], vehicleCount: 1, kmPerDay: "50-100", sector: "livraison", consent: true, utmSource: "email", utmCampaign: "vague1" }),
);
ok("candidat créé", lead.isNew);
const savedLead = await db.query.ownerLeads.findFirst({ where: eq(s.ownerLeads.id, lead.id) });
ok("candidat : véhicule et emplacements enregistrés (ordre du schéma, sans doublon ni valeur inconnue)", savedLead?.vehicleMake === "Renault" && savedLead.vehicleColor === "blanc" && JSON.stringify(savedLead.placements) === '["flanc-gauche","arriere"]', JSON.stringify(savedLead?.placements));
const carLead = { fullName: "Ali Voiture", phone: "0470 11 22 33", email: "ali.voiture@example.be", locality: "1000", vehicleType: "voiture", vehicleMake: "Dacia", vehicleModel: "Sandero", vehicleColor: "bleu", vehicleCount: 1, kmPerDay: "moins-50", sector: "autre", consent: true };
const onePlacement = parseOwnerLead({ ...carLead, placements: ["capot"] });
ok("emplacements : 1 seul refusé", !onePlacement.ok && Boolean(onePlacement.errors.placements));
ok("emplacements : 2 acceptés pour une voiture", parseOwnerLead({ ...carLead, placements: ["capot", "vitre-arriere"] }).ok);
const truckWindow = parseOwnerLead({ ...carLead, vehicleType: "camion", placements: ["capot", "vitre-arriere"] });
ok("emplacements : vitre arrière refusée pour un camion", !truckWindow.ok && Boolean(truckWindow.errors.placements));
ok("ancien type « utilitaire » lu comme une voiture", vehicleTypeLabel("utilitaire") === "Voiture" && !parseOwnerLead({ ...carLead, vehicleType: "utilitaire", placements: ["capot", "arriere"] }).ok);
ok("saisie véhicule : « utilitaire » refusé, « voiture » accepté", vehicleTypeInput("utilitaire") === null && vehicleTypeInput("voiture") === "voiture");
const onlySides = wrapPlacementInstruction(["flanc-gauche", "flanc-droit"], "car");
ok("floqueur : ne poser que sur les emplacements acceptés", onlySides.restricted && onlySides.text === "Ne poser que sur : Portières gauche, Portières droite.", onlySides.text);
ok("floqueur : véhicule sans emplacements → à confirmer", !wrapPlacementInstruction(null, "van").restricted);
ok("floqueur : « Flocage complet » jamais seul quand c'est restreint", wrapWork("Flocage complet", true).includes("limité aux emplacements") && wrapWork(null, false) === "Flocage complet");
const publicCars = (await listPublicVehicles()).filter((v) => v.kind === "car").length;
ok("voitures masquées du site public tant que leur prix n'est pas fixé", SHOW_CARS_PUBLICLY || publicCars === 0, `${publicCars} voiture(s) publique(s)`);
const noVehicle = parseOwnerLead({ ...carLead, vehicleMake: "", vehicleModel: "", vehicleColor: "rose", placements: ["capot", "arriere"] });
ok("marque, modèle et couleur exigés", !noVehicle.ok && Boolean(noVehicle.errors.vehicleMake && noVehicle.errors.vehicleModel && noVehicle.errors.vehicleColor));
await db.update(s.ownerLeads).set({ note: "NOTE ADMIN : rappeler après 17 h", status: "contacte" }).where(eq(s.ownerLeads.id, lead.id));
const longResend = leadOf({
  fullName: "X".repeat(120), phone: "+32 470 99 99 99", email: "zoe.candidate@example.be", locality: "L".repeat(80), vehicleType: "camion", vehicleMake: "M".repeat(40), vehicleModel: "D".repeat(60), vehicleColor: "autre", placements: ["capot", "flanc-gauche", "flanc-droit", "arriere"], vehicleCount: 200,
  kmPerDay: "plus-200", sector: "autre", consent: true, utmSource: "s".repeat(100), utmCampaign: "c".repeat(100), utmContent: "u".repeat(100), ref: "r".repeat(100),
});
for (let i = 0; i < 15; i++) await saveOwnerLead(longResend);
const afterResend = await db.query.ownerLeads.findFirst({ where: eq(s.ownerLeads.id, lead.id) });
ok("renvois : note admin intacte", afterResend?.note === "NOTE ADMIN : rappeler après 17 h", afterResend?.note ?? "");
ok("renvois : journal séparé et plafonné", afterResend?.events.length === OWNER_LEAD_MAX_EVENTS, `${afterResend?.events.length} événements`);
const sameEmail = await db.select().from(s.ownerLeads).where(eq(s.ownerLeads.email, "zoe.candidate@example.be"));
ok("renvois : pas de doublon, statut gardé", sameEmail.length === 1 && afterResend?.status === "contacte");
const [otherProv] = await db.insert(s.providers).values({ firstName: "Tiers", lastName: "Inconnu", email: "zoe.candidate@example.be" }).returning();
const linkedUnverified = await linkOwnerLeadToProvider({ email: "ZOE.candidate@example.be", providerId: otherProv!.id, emailVerified: false });
const afterUnverified = await db.query.ownerLeads.findFirst({ where: eq(s.ownerLeads.id, lead.id) });
ok("e-mail non vérifié : candidat non relié", linkedUnverified === 0 && afterUnverified?.status === "contacte" && afterUnverified.providerId === null);
ok("e-mail non vérifié : noté au journal, pas dans la note", (afterUnverified?.events.at(-1)?.text.includes("non vérifiée") ?? false) && afterUnverified?.note === "NOTE ADMIN : rappeler après 17 h");
const linkedVerified = await linkOwnerLeadToProvider({ email: "zoe.candidate@example.be", providerId: otherProv!.id, emailVerified: true });
const afterVerified = await db.query.ownerLeads.findFirst({ where: eq(s.ownerLeads.id, lead.id) });
ok("e-mail vérifié : compte créé et relié", linkedVerified === 1 && afterVerified?.status === "compte-cree" && afterVerified.providerId === otherProv!.id);
ok("CSV : téléphone +32 sans apostrophe", csvCell("+32 470 12 34 56") === '"+32 470 12 34 56"', csvCell("+32 470 12 34 56"));
ok("CSV : formules neutralisées", ["=1+2", "+cmd|' /C calc'!A0", "@SUM(A1)", "-2+3", "+1+1", '=HYPERLINK("x")'].every((f) => csvCell(f).startsWith(`"'`)));

console.log(fails ? `\n${fails} échec(s)` : "\nTout est vert.");
process.exit(fails ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
