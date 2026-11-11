import "server-only";
import { and, desc, eq, isNull } from "drizzle-orm";
import { getDb, schema as s } from "./db";
import { sendEmail } from "./email/send";
import { optOutAckEmail } from "./email/lifecycle-templates";

/**
 * Liste d'opposition aux communications commerciales (art. XII.13 CDE, AR du 4 avril 2003).
 * Toute adresse de cette liste est exclue des envois commerciaux : appeler isOptedOut() avant chaque envoi.
 */

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const normalizeEmail = (v: unknown) => (typeof v === "string" ? v.trim().toLowerCase().slice(0, 200) : "");
export const isEmail = (v: string) => EMAIL_RE.test(v);

export async function isOptedOut(email: string | null | undefined): Promise<boolean> {
  const e = normalizeEmail(email);
  if (!e) return false;
  const db = await getDb();
  const row = await db.query.emailOptouts.findFirst({ where: eq(s.emailOptouts.email, e), columns: { email: true } });
  return Boolean(row);
}

/** Adresses de la liste parmi celles données (pour marquer une liste de contacts en une requête). */
export async function optedOutAmong(emails: (string | null | undefined)[]): Promise<Set<string>> {
  const wanted = new Set(emails.map(normalizeEmail).filter(Boolean));
  if (!wanted.size) return new Set();
  const all = await listOptOuts();
  return new Set(all.map((o) => o.email).filter((e) => wanted.has(e)));
}

/**
 * Inscrit une adresse sur la liste. L'accusé de réception part une seule fois : à la première inscription
 * (ou plus tard si le premier envoi a échoué). Renvoie isNew = false si l'adresse y était déjà.
 */
export async function registerOptOut(email: string, source: "lien" | "formulaire"): Promise<{ isNew: boolean }> {
  const e = normalizeEmail(email);
  const db = await getDb();
  const [inserted] = await db.insert(s.emailOptouts).values({ email: e, source }).onConflictDoNothing().returning();
  // On « réserve » l'accusé avant de l'envoyer (mise à jour conditionnelle) : deux clics simultanés n'en envoient qu'un.
  const [claimed] = await db
    .update(s.emailOptouts)
    .set({ ackSentAt: new Date() })
    .where(and(eq(s.emailOptouts.email, e), isNull(s.emailOptouts.ackSentAt)))
    .returning();
  if (claimed) {
    const res = await sendEmail(optOutAckEmail({ to: e, at: claimed.createdAt }));
    // Échec SendGrid : on libère la réservation pour réessayer à la prochaine demande.
    if (!res.sent && !res.dryRun) await db.update(s.emailOptouts).set({ ackSentAt: null }).where(eq(s.emailOptouts.email, e));
  }
  return { isNew: Boolean(inserted) };
}

export async function listOptOuts() {
  const db = await getDb();
  return db.select().from(s.emailOptouts).orderBy(desc(s.emailOptouts.createdAt));
}
