"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
import { reviewDocument } from "@/lib/documents";

const str = (v: FormDataEntryValue | null, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

async function requireAdmin() {
  const user = await getCurrentUser();
  if (user?.role !== "admin") redirect("/connexion?next=/admin/proprietaires");
  return user;
}

/** Page de retour autorisée : fiche propriétaire ou fiche véhicule du back-office (pas de redirection ouverte). */
function safeBack(v: FormDataEntryValue | null) {
  const p = str(v, 80);
  return /^\/admin\/proprietaires\/[0-9a-f-]{36}$/i.test(p) || /^\/admin\/vehicules\/V\d{3,5}$/.test(p) ? p : "/admin/proprietaires";
}

function back(path: string, msg: { ok?: string; err?: string }): never {
  const q = new URLSearchParams(msg.ok ? { ok: msg.ok } : { err: msg.err ?? "Erreur." });
  redirect(`${path}?${q}#documents`);
}

/** « Vérifier » / « Refuser » un document. Pièce d'identité ou document refusé : fichier supprimé aussitôt. */
export async function reviewDocumentAction(fd: FormData) {
  const admin = await requireAdmin();
  const path = safeBack(fd.get("back"));
  const decision = str(fd.get("decision"), 10);
  if (decision !== "verifie" && decision !== "refuse") back(path, { err: "Décision inconnue." });
  const res = await reviewDocument({ docId: str(fd.get("docId"), 40), reviewerId: admin.id, decision, reason: str(fd.get("reason"), 500) });
  if ("error" in res) back(path, { err: res.error });
  revalidatePath("/admin", "layout");
  const mail = res.emailed ? "e-mail envoyé au propriétaire" : res.dryRun ? "e-mail journalisé (SendGrid non configuré)" : "e-mail non envoyé";
  back(path, {
    ok: `${decision === "verifie" ? "Document vérifié" : "Document refusé"}${res.fileDeleted ? ", fichier supprimé du stockage" : ""} · ${mail}.`,
  });
}

