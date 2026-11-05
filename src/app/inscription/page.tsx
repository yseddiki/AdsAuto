import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { getCurrentUser, homeFor, safeNext } from "@/lib/auth";
import { SignupForm } from "./signup-form";

export const metadata: Metadata = { title: "Créer mon espace" };
export const dynamic = "force-dynamic";

export default async function InscriptionPage({ searchParams }: { searchParams: Promise<{ next?: string; role?: string }> }) {
  const { next, role } = await searchParams;
  const dest = safeNext(next, "");
  const user = await getCurrentUser();
  if (!user) redirect(`/connexion?next=${encodeURIComponent(`/inscription${dest ? `?next=${encodeURIComponent(dest)}` : role === "prestataire" ? "?role=prestataire" : ""}`)}`);
  if (user.role) redirect(dest || homeFor(user.role));

  return (
    <>
      <SiteHeader />
      <main className="container-page flex justify-center py-16">
        <div className="card flex w-full max-w-[640px] flex-col gap-6 rounded-[20px] p-8">
          <div className="flex flex-col gap-2">
            <h1 className="h-display text-4xl">Bienvenue sur Adsmove</h1>
            <p className="text-muted">Connecté avec {user.email}. Dites-nous qui vous êtes pour ouvrir le bon espace.</p>
          </div>
          <SignupForm next={dest} initialKind={role === "prestataire" ? "prestataire" : "marque"} />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
