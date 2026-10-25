import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getContractFor, syncDocusign } from "@/lib/contracts";

export const dynamic = "force-dynamic";

/** Retour de la signature DocuSign : on relit le statut auprès de DocuSign (source de vérité), puis on renvoie vers la suite. */
export default async function RetourPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ event?: string }> }) {
  const { id } = await params;
  const { event } = await searchParams;
  const user = await getCurrentUser();
  if (!user) redirect(`/connexion?next=/contrats/${id}/signer`);
  const c = await getContractFor(user, id);
  if (!c) notFound();
  try {
    await syncDocusign(c);
  } catch (e) {
    console.error("[docusign] sync", e);
  }
  const base = c.kind === "marque" ? `/commandes/${c.campaignId}` : "/prestataire";
  redirect(event === "signing_complete" ? base : `${base}${base.includes("?") ? "&" : "?"}signature=${encodeURIComponent(event ?? "inconnue")}`);
}
