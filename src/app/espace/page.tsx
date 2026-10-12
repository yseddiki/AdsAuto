import { redirect } from "next/navigation";
import { getCurrentUser, homeFor } from "@/lib/auth";

export const dynamic = "force-dynamic";

/** Point d'arrivée après connexion : envoie chacun vers son espace. */
export default async function EspacePage() {
  const user = await getCurrentUser();
  if (!user) redirect("/connexion");
  redirect(homeFor(user.role));
}
