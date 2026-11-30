"use server";

import { redirect } from "next/navigation";
import { and, eq, inArray, ne } from "drizzle-orm";
import { getCurrentUser } from "@/lib/auth";
import { CITIES } from "@/lib/config";
import { createBrandContract, insertCampaignWithRef } from "@/lib/contracts";
import { getDb, schema as s } from "@/lib/db";
import { addDays, todayBrussels } from "@/lib/format";
import { MONTH_OPTIONS, PLANS, WRAP_DELAY_DAYS, isPlanAvailable, orderTotals, type PlanId } from "@/lib/plans";
import { orderReceivedEmail, sendQuietly } from "@/lib/email/lifecycle-templates";
import { MIXES, WRAPS } from "@/lib/quote";

export type OrderState = { errors?: Record<string, string> } | undefined;

const str = (v: FormDataEntryValue | null, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

/** Crée la commande (campagne « à signer ») et son contrat, puis ouvre la page de suivi de commande. */
export async function createOrder(_prev: OrderState, fd: FormData): Promise<OrderState> {
  const user = await getCurrentUser();
  if (!user) redirect("/connexion?next=/commander");
  if (user.role !== "marque" || !user.brandId) redirect(user.role ? "/espace" : "/inscription");

  const errors: Record<string, string> = {};
  const plan = fd.get("plan") as PlanId;
  // Seules les formules vendues aujourd'hui (Pro GPS / boîtier : en développement) sont acceptées.
  if (!isPlanAvailable(plan)) errors.plan = "Choisissez une formule disponible.";
  const vehicleCount = Number(fd.get("vehicleCount"));
  if (!Number.isInteger(vehicleCount) || vehicleCount < 1 || vehicleCount > 200) errors.vehicleCount = "Entre 1 et 200 véhicules.";
  const months = Number(fd.get("months"));
  if (!(MONTH_OPTIONS as readonly number[]).includes(months)) errors.months = "Choisissez une durée.";
  const cities = fd.getAll("cities").filter((c): c is string => typeof c === "string" && (CITIES as readonly string[]).includes(c));
  if (!cities.length) errors.cities = "Choisissez au moins une zone.";
  const mix = MIXES.find((m) => m === fd.get("mix")) ?? "Mixte";
  const wrap = WRAPS.find((w) => w === fd.get("wrap")) ?? "Flocage complet";
  const company = str(fd.get("company"), 120);
  const vatNumber = str(fd.get("vatNumber"), 40);
  const address = str(fd.get("address"), 200);
  const signerName = str(fd.get("signerName"), 120);
  if (!company) errors.company = "Indiquez la raison sociale.";
  if (!address) errors.address = "Indiquez l'adresse du siège.";
  if (!signerName) errors.signerName = "Indiquez le nom du signataire.";
  if (Object.keys(errors).length) return { errors };

  const db = await getDb();
  // Véhicules souhaités : seulement des codes existants et disponibles. Pas de voiture : leur prix n'est pas encore fixé.
  const wanted = fd.getAll("preferred").filter((c): c is string => typeof c === "string" && /^V\d{3,5}$/.test(c)).slice(0, 50);
  const preferred = wanted.length
    ? (await db.select({ code: s.vehicles.code }).from(s.vehicles).where(and(inArray(s.vehicles.code, wanted), ne(s.vehicles.kind, "car")))).map((v) => v.code)
    : [];

  await db.update(s.brands).set({ name: company, vatNumber: vatNumber || null, address }).where(eq(s.brands.id, user.brandId));

  const start = addDays(todayBrussels(), WRAP_DELAY_DAYS);
  const campaignId = await insertCampaignWithRef({
    brandId: user.brandId,
    name: `Campagne ${company} · ${cities.slice(0, 2).join(", ")}${cities.length > 2 ? "…" : ""}`,
    status: "a-signer",
    startDate: start,
    endDate: addDays(start, months * 30 - 1),
    reportRecipients: [user.email],
    plan,
    vehicleCount,
    months,
    monthlyPriceCents: PLANS[plan].monthlyPriceCents,
    cities,
    vehicleMix: mix,
    wrap,
    preferredVehicleCodes: preferred,
  });
  if (!campaignId) return { errors: { form: "Réessayez dans un instant." } };

  const contract = await createBrandContract(campaignId, { name: signerName, email: user.email });
  // Récapitulatif + lien de signature : envoyé une fois, à la création de la commande.
  await sendQuietly("commande reçue", () => {
    const t = orderTotals(PLANS[plan], vehicleCount, months);
    return orderReceivedEmail({
      to: user.email,
      company,
      signerName,
      contractRef: contract.reference,
      planName: PLANS[plan].name,
      vehicleCount,
      months,
      cities,
      unitPriceCents: PLANS[plan].monthlyPriceCents,
      monthlyHtCents: t.monthlyHt,
      monthlyTtcCents: t.monthlyTtc,
      totalHtCents: t.totalHt,
      contractId: contract.id,
      campaignId,
    });
  });
  redirect(`/commandes/${campaignId}`);
}
