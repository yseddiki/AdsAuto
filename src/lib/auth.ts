import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { auth0 } from "./auth0";
import { ADMIN_EMAILS, DEMO_LOGIN } from "./config";
import { getDb, schema as s } from "./db";
import { DEMO_SUBS } from "./db/seed";

export const DEMO_COOKIE = "adsmove_demo";
export type Role = "marque" | "prestataire" | "admin";

interface Identity {
  sub: string;
  email: string;
  name: string | null;
  emailVerified: boolean;
}

/** Qui est connecté : session Auth0, ou compte démo (cookie) quand Auth0 n'est pas configuré. */
export async function getIdentity(): Promise<Identity | null> {
  if (auth0) {
    const session = await auth0.getSession();
    if (!session?.user?.sub || !session.user.email) return null;
    return { sub: session.user.sub, email: session.user.email, name: session.user.name ?? null, emailVerified: session.user.email_verified === true };
  }
  if (DEMO_LOGIN) {
    const role = (await cookies()).get(DEMO_COOKIE)?.value;
    if (role === "marque" || role === "prestataire" || role === "admin") {
      return { sub: DEMO_SUBS[role], email: `demo-${role}@adsauto.be`, name: null, emailVerified: false };
    }
  }
  return null;
}

export interface CurrentUser {
  id: string;
  email: string;
  name: string | null;
  role: Role | null;
  brandId: string | null;
  providerId: string | null;
  isDemo: boolean;
  /** Adresse e-mail vérifiée par Auth0. Les comptes de démonstration comptent comme vérifiés. */
  emailVerified: boolean;
}

/** Utilisateur connecté, créé dans la base à sa première visite. */
export async function getCurrentUser(): Promise<CurrentUser | null> {
  const id = await getIdentity();
  if (!id) return null;
  const db = await getDb();

  let user = await db.query.users.findFirst({ where: eq(s.users.authSub, id.sub) });
  if (!user) {
    // Démo : les comptes existent déjà (données d'exemple), sauf l'admin démo sur une base plus ancienne.
    // Auth0 : premier passage → création.
    if (id.sub === DEMO_SUBS.admin) {
      await db.insert(s.users).values({ authSub: id.sub, email: id.email, name: "Admin démo", role: "admin" }).onConflictDoNothing();
      user = await db.query.users.findFirst({ where: eq(s.users.authSub, id.sub) });
      if (!user) return null;
    } else if (id.sub.startsWith("demo|")) {
      return null;
    } else {
      [user] = await db.insert(s.users).values({ authSub: id.sub, email: id.email, name: id.name }).onConflictDoNothing().returning();
      user ??= await db.query.users.findFirst({ where: eq(s.users.authSub, id.sub) });
      if (!user) return null;
    }
  }
  // Administrateurs : adresse listée dans ADMIN_EMAILS et vérifiée par Auth0.
  if (user.role !== "admin" && id.emailVerified && ADMIN_EMAILS.includes(id.email.toLowerCase())) {
    [user] = await db.update(s.users).set({ role: "admin" }).where(eq(s.users.id, user.id)).returning();
  }

  const brand = user.role === "marque" ? await db.query.brands.findFirst({ where: eq(s.brands.ownerUserId, user.id) }) : undefined;
  const provider = user.role === "prestataire" ? await db.query.providers.findFirst({ where: eq(s.providers.userId, user.id) }) : undefined;

  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    brandId: brand?.id ?? null,
    providerId: provider?.id ?? null,
    isDemo: id.sub.startsWith("demo|"),
    emailVerified: id.emailVerified || id.sub.startsWith("demo|"),
  };
}

/** À appeler en tête d'une page protégée : redirige si non connecté ou mauvais rôle. */
export async function requireRole(role: Role, next: string): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect(`/connexion?next=${encodeURIComponent(next)}`);
  if (!user.role) redirect("/inscription");
  if (user.role !== role) redirect("/espace");
  return user;
}

/** Seuls les chemins internes sont acceptés comme destination (pas de redirection ouverte). */
export function safeNext(next: unknown, fallback = "/espace") {
  return typeof next === "string" && next.startsWith("/") && !next.startsWith("//") && !next.includes("\\") ? next : fallback;
}

export function homeFor(role: Role | null) {
  return role === "marque" ? "/marque" : role === "prestataire" ? "/prestataire" : role === "admin" ? "/admin" : "/inscription";
}
