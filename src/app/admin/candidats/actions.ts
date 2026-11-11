"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { getCurrentUser } from "@/lib/auth";
import { getDb, schema as s } from "@/lib/db";
import { LEAD_STATUSES, type LeadStatus } from "@/lib/owner-leads";
import { filtersQuery, readFilters } from "./filters";

const str = (v: FormDataEntryValue | null, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

async function requireAdmin() {
  const user = await getCurrentUser();
  if (user?.role !== "admin") redirect("/connexion?next=/admin/candidats");
  return user;
}

/** Suivi d'un candidat : statut, note libre, date du prochain contact. */
export async function updateOwnerLead(fd: FormData) {
  await requireAdmin();
  // Retour sur la même liste filtrée (paramètres relus et validés : pas de redirection ouverte).
  const filters = readFilters(new URLSearchParams(str(fd.get("filters"), 400)));
  const back = (msg: { ok?: string; err?: string }, anchor = ""): never =>
    redirect(`/admin/candidats${filtersQuery(filters, msg.ok ? { ok: msg.ok } : { err: msg.err ?? "Erreur." })}${anchor}`);

  const id = str(fd.get("leadId"), 40);
  if (!/^[0-9a-f-]{36}$/i.test(id)) back({ err: "Candidat introuvable." });
  const status = str(fd.get("status"), 20);
  if (!LEAD_STATUSES.includes(status as LeadStatus)) back({ err: "Statut inconnu." });
  const next = str(fd.get("nextContactOn"), 10);
  if (next && !DATE_RE.test(next)) back({ err: "Date de prochain contact invalide." });

  const db = await getDb();
  const [row] = await db
    .update(s.ownerLeads)
    .set({ status: status as LeadStatus, note: str(fd.get("note"), 4000) || null, nextContactOn: next || null, updatedAt: new Date() })
    .where(eq(s.ownerLeads.id, id))
    .returning({ name: s.ownerLeads.fullName });
  if (!row) back({ err: "Candidat introuvable." });
  revalidatePath("/admin", "layout");
  back({ ok: `${row!.name} : suivi enregistré.` }, `#c-${id}`);
}
