"use server";

import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { acceptProposal, declineProposal, getProposalByToken } from "@/lib/sales";

const str = (v: FormDataEntryValue | null, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

export type AcceptState = { errors?: Record<string, string> } | undefined;

/** La marque connectée accepte la proposition → campagne + contrat → page de commande (signer, payer). */
export async function acceptProposalAction(_prev: AcceptState, fd: FormData): Promise<AcceptState> {
  const token = str(fd.get("token"), 60);
  const p = await getProposalByToken(token);
  if (!p) return { errors: { form: "Proposition introuvable." } };
  const next = `/proposition/${token}/accepter`;
  const user = await getCurrentUser();
  if (!user) redirect(`/connexion?next=${encodeURIComponent(next)}`);
  if (!user.role) redirect(`/inscription?next=${encodeURIComponent(next)}`);
  if (user.role !== "marque") return { errors: { form: "Connectez-vous avec un compte marque pour accepter." } };

  const input = { company: str(fd.get("company"), 120), vatNumber: str(fd.get("vatNumber"), 40), address: str(fd.get("address"), 200), signerName: str(fd.get("signerName"), 120) };
  const errors: Record<string, string> = {};
  if (!input.company) errors.company = "Indiquez la raison sociale.";
  if (!input.address) errors.address = "Indiquez l'adresse du siège (elle figure au contrat).";
  if (!input.signerName) errors.signerName = "Indiquez le nom de la personne qui signe.";
  if (input.vatNumber && !/^(BE)?\s?0?[0-9]{3}[.\s]?[0-9]{3}[.\s]?[0-9]{3}$/i.test(input.vatNumber) && !/^[A-Z]{2}[0-9A-Z.\s]{6,14}$/i.test(input.vatNumber)) errors.vatNumber = "Numéro de TVA invalide (ex. BE0123.456.789).";
  if (fd.get("terms") !== "on") errors.terms = "Acceptez les conditions générales pour continuer.";
  if (Object.keys(errors).length) return { errors };

  const res = await acceptProposal(p, user, input);
  if ("error" in res) return { errors: { form: res.error } };
  redirect(`/commandes/${res.campaignId}`);
}

export async function declineProposalAction(fd: FormData) {
  const token = str(fd.get("token"), 60);
  const p = await getProposalByToken(token);
  if (!p) redirect("/");
  await declineProposal(p, str(fd.get("reason"), 500));
  redirect(`/proposition/${token}?reponse=refusee`);
}
