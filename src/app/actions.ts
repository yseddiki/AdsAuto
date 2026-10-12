"use server";

import { randomBytes, createHash } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { and, eq, inArray } from "drizzle-orm";
import { DEMO_COOKIE, getCurrentUser, getIdentity, homeFor } from "@/lib/auth";
import { DEMO_LOGIN } from "@/lib/config";
import { getDb, schema as s } from "@/lib/db";

const str = (v: FormDataEntryValue | null, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

/* ---------- Connexion démo ---------- */

export async function demoLogin(formData: FormData) {
  if (!DEMO_LOGIN) redirect("/connexion");
  const role = formData.get("role") === "prestataire" ? "prestataire" : "marque";
  (await cookies()).set(DEMO_COOKIE, role, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 8 });
  redirect(homeFor(role));
}

export async function demoLogout() {
  (await cookies()).delete(DEMO_COOKIE);
  redirect("/");
}

/* ---------- Inscription (choix du rôle) ---------- */

export type SignupState = { errors?: Record<string, string> } | undefined;

export async function completeSignup(_prev: SignupState, formData: FormData): Promise<SignupState> {
  const id = await getIdentity();
  if (!id) redirect("/connexion");
  const user = await getCurrentUser();
  if (!user) redirect("/connexion");
  if (user.role) redirect(homeFor(user.role));

  const kind = formData.get("kind");
  const phone = str(formData.get("phone"), 40);
  const errors: Record<string, string> = {};
  const db = await getDb();

  if (kind === "marque") {
    const company = str(formData.get("company"), 120);
    if (!company) errors.company = "Indiquez le nom de votre entreprise.";
    if (Object.keys(errors).length) return { errors };
    await db.transaction(async (tx) => {
      await tx.update(s.users).set({ role: "marque" }).where(eq(s.users.id, user.id));
      await tx.insert(s.brands).values({ ownerUserId: user.id, name: company, phone: phone || null });
    });
    redirect("/marque");
  }

  if (kind === "prestataire") {
    const firstName = str(formData.get("firstName"), 80);
    const lastName = str(formData.get("lastName"), 80);
    const company = str(formData.get("company"), 120);
    if (!firstName) errors.firstName = "Indiquez votre prénom.";
    if (!lastName) errors.lastName = "Indiquez votre nom.";
    if (Object.keys(errors).length) return { errors };
    await db.transaction(async (tx) => {
      await tx.update(s.users).set({ role: "prestataire", name: `${firstName} ${lastName}` }).where(eq(s.users.id, user.id));
      await tx.insert(s.providers).values({ userId: user.id, firstName, lastName, email: user.email, phone: phone || null, company: company || null });
    });
    redirect("/prestataire#ajouter");
  }

  return { errors: { kind: "Choisissez un type de compte." } };
}

/* ---------- Prestataire : répondre à une campagne proposée ---------- */

export async function respondToOffer(formData: FormData) {
  const user = await getCurrentUser();
  if (!user?.providerId) redirect("/connexion");
  const offerId = str(formData.get("offerId"), 40);
  const accept = formData.get("decision") === "accept";
  const db = await getDb();
  const mine = await db.select({ id: s.vehicles.id }).from(s.vehicles).where(eq(s.vehicles.providerId, user.providerId));
  if (!mine.length) return;
  await db
    .update(s.offers)
    .set({ status: accept ? "acceptee" : "refusee", respondedAt: new Date() })
    .where(and(eq(s.offers.id, offerId), eq(s.offers.status, "proposee"), inArray(s.offers.vehicleId, mine.map((v) => v.id))));
  revalidatePath("/prestataire");
}

/* ---------- Admin ---------- */

async function requireAdmin() {
  const user = await getCurrentUser();
  if (user?.role !== "admin") redirect("/connexion");
  return user;
}

export async function setVehicleStatus(formData: FormData) {
  await requireAdmin();
  const id = str(formData.get("vehicleId"), 40);
  const status = formData.get("status");
  if (status !== "disponible" && status !== "refuse" && status !== "bientot") return;
  const db = await getDb();
  await db.update(s.vehicles).set({ status }).where(eq(s.vehicles.id, id));
  revalidatePath("/admin");
  revalidatePath("/vehicules");
}

export async function setQuoteStatus(formData: FormData) {
  await requireAdmin();
  const id = str(formData.get("quoteId"), 40);
  const status = formData.get("status");
  if (status !== "nouvelle" && status !== "en-cours" && status !== "gagnee" && status !== "perdue") return;
  const db = await getDb();
  await db.update(s.quoteRequests).set({ status }).where(eq(s.quoteRequests.id, id));
  revalidatePath("/admin");
}

export type GpsKeyState = { vehicleId?: string; key?: string; error?: string } | undefined;

/** Génère une nouvelle clé pour le boîtier GPS d'un véhicule. Elle n'est affichée qu'une fois. */
export async function generateGpsKey(_prev: GpsKeyState, formData: FormData): Promise<GpsKeyState> {
  await requireAdmin();
  const vehicleId = str(formData.get("vehicleId"), 40);
  const key = `gps_${randomBytes(24).toString("base64url")}`;
  const hash = createHash("sha256").update(key).digest("hex");
  const db = await getDb();
  const updated = await db.update(s.vehicles).set({ gpsDeviceKeyHash: hash }).where(eq(s.vehicles.id, vehicleId)).returning({ id: s.vehicles.id });
  if (!updated.length) return { error: "Véhicule introuvable." };
  return { vehicleId, key };
}
