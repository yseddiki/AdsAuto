"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getContractFor, signSimple } from "@/lib/contracts";

export type SignState = { error?: string } | undefined;

/** Signature électronique simple : nom saisi identique au signataire + case « j'accepte ». */
export async function signContract(_prev: SignState, fd: FormData): Promise<SignState> {
  const user = await getCurrentUser();
  if (!user) redirect("/connexion");
  const c = await getContractFor(user, String(fd.get("contractId") ?? ""));
  if (!c) return { error: "Contrat introuvable." };
  if (c.status !== "a-signer") redirect(afterSign(c));

  const name = String(fd.get("name") ?? "").trim().slice(0, 120);
  if (fd.get("accept") !== "on") return { error: "Cochez la case pour accepter le contrat." };
  if (name.toLowerCase().replace(/\s+/g, " ") !== c.signerName.toLowerCase().replace(/\s+/g, " ")) {
    return { error: `Saisissez exactement le nom du signataire : ${c.signerName}.` };
  }
  const h = await headers();
  const ip = (h.get("x-forwarded-for") ?? "").split(",")[0]!.trim() || h.get("x-real-ip") || "inconnue";
  await signSimple(c, { name, ip, userAgent: h.get("user-agent") ?? "" });
  redirect(afterSign(c));
}

function afterSign(c: { kind: string; campaignId: string }) {
  return c.kind === "marque" ? `/commandes/${c.campaignId}` : "/prestataire?contrat=signe";
}
