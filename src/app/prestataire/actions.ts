"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
import { deleteDocumentByOwner, uploadDocument } from "@/lib/documents";

const str = (v: FormDataEntryValue | null, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

async function requireProvider() {
  const user = await getCurrentUser();
  if (user?.role !== "prestataire" || !user.providerId) redirect("/connexion?next=/prestataire");
  return { ...user, providerId: user.providerId };
}

/** Retour à la section « Mes documents » avec un message. */
function back(msg: { doc?: string; docErr?: string }): never {
  redirect(`/prestataire?${new URLSearchParams(msg as Record<string, string>)}#documents`);
}

/** Envoi (ou remplacement) d'un document par le propriétaire. */
export async function uploadProviderDocument(fd: FormData) {
  const user = await requireProvider();
  const kind = str(fd.get("kind"), 40);
  if (kind === "piece-identite" && fd.get("masked") !== "on") back({ docErr: "Confirmez d'abord que le numéro de registre national est masqué." });
  const res = await uploadDocument({ providerId: user.providerId, kind, vehicleId: str(fd.get("vehicleId"), 40) || null, file: fd.get("file") });
  if ("error" in res) back({ docErr: res.error });
  revalidatePath("/prestataire");
  back({ doc: "envoye" });
}

/** Suppression d'un document par le propriétaire (fichier effacé du stockage). */
export async function deleteProviderDocument(fd: FormData) {
  const user = await requireProvider();
  const res = await deleteDocumentByOwner(user.providerId, str(fd.get("docId"), 40));
  if ("error" in res) back({ docErr: res.error });
  revalidatePath("/prestataire");
  back({ doc: "supprime" });
}
