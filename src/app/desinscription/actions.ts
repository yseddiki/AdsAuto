"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { isEmail, normalizeEmail, registerOptOut } from "@/lib/optouts";
import { FORM_LIMIT, FORM_SUBMIT_LIMIT, clientIp, rateLimit } from "@/lib/rate-limit";

/** Inscription sur la liste d'opposition, depuis /desinscription (sans compte). */
export async function optOutAction(fd: FormData) {
  // Pot de miel anti-robots : un humain ne remplit jamais ce champ caché.
  const trap = fd.get("website");
  if (typeof trap === "string" && trap) redirect("/desinscription?fait=1");

  const email = normalizeEmail(fd.get("email"));
  const source = fd.get("source") === "lien" ? "lien" : "formulaire";
  const retry = (err: "limite" | "invalide" | "erreur"): never => redirect(`/desinscription?${new URLSearchParams({ err, ...(email ? { e: email } : {}) })}`);

  if (!rateLimit(`desinscription:${clientIp(await headers())}`, FORM_LIMIT.limit, FORM_LIMIT.windowMs)) {
    retry("limite");
  }
  if (!isEmail(email)) retry("invalide");
  if (!rateLimit(`desinscription-ok:${clientIp(await headers())}`, FORM_SUBMIT_LIMIT.limit, FORM_SUBMIT_LIMIT.windowMs)) retry("limite");

  try {
    await registerOptOut(email, source);
  } catch (err) {
    console.error("[desinscription] enregistrement impossible", err);
    retry("erreur");
  }
  redirect("/desinscription?fait=1");
}
