import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { getCurrentUser, safeNext as safe } from "@/lib/auth";
import { AUTH0_CONFIGURED, DEMO_LOGIN } from "@/lib/config";
import { demoLogin } from "../actions";

export const metadata: Metadata = { title: "Connexion" };
export const dynamic = "force-dynamic";

const safeNext = (next?: string) => safe(next);

export default async function ConnexionPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  const user = await getCurrentUser();
  if (user) redirect(user.role ? safeNext(next) : next?.startsWith("/inscription") ? safeNext(next) : `/inscription${next ? `?next=${encodeURIComponent(safeNext(next))}` : ""}`);
  // Après création du compte Auth0 : choix du rôle, puis retour à la page demandée.
  const signupReturn = next?.startsWith("/inscription") ? safeNext(next) : `/inscription${next ? `?next=${encodeURIComponent(safeNext(next))}` : ""}`;
  const returnTo = encodeURIComponent(safeNext(next));

  return (
    <>
      <SiteHeader />
      <main className="container-page flex justify-center py-16">
        <div className="card flex w-full max-w-[520px] flex-col gap-6 rounded-[20px] p-8">
          <div className="flex flex-col gap-2">
            <h1 className="h-display text-4xl">Connexion</h1>
            <p className="text-muted">Espace marque pour suivre vos campagnes, espace prestataire pour vos objectifs et vos véhicules.</p>
          </div>

          {AUTH0_CONFIGURED && (
            <div className="flex flex-col gap-3">
              {/* Liens <a> simples : pas de préchargement Next sur les routes Auth0. */}
              <a href={`/auth/login?returnTo=${returnTo}`} className="btn btn-lg btn-dark font-bold">Se connecter</a>
              <a href={`/auth/login?screen_hint=signup&returnTo=${encodeURIComponent(signupReturn)}`} className="btn btn-lg btn-signal font-bold" data-testid="signup">Créer un compte</a>
            </div>
          )}

          {DEMO_LOGIN && (
            <div className="flex flex-col gap-3">
              <p className="rounded-xl bg-signal-soft p-3 text-sm text-signal-ink">
                Mode démonstration : choisissez un compte d&apos;exemple. La vraie connexion (Auth0) s&apos;active dès que ses clés sont configurées.
              </p>
              <form action={demoLogin} className="contents">
                <input type="hidden" name="next" value={next && !next.startsWith("/inscription") ? safeNext(next) : ""} />
                <button name="role" value="marque" className="btn btn-lg btn-dark font-bold" data-testid="demo-login-marque">Entrer comme marque (démo)</button>
                <button name="role" value="prestataire" className="btn btn-lg btn-signal font-bold" data-testid="demo-login-prestataire">Entrer comme prestataire (démo)</button>
                <button name="role" value="admin" className="btn btn-lg btn-outline-dark font-bold" data-testid="demo-login-admin">Entrer comme Adsmove (admin, démo)</button>
              </form>
            </div>
          )}

          {!AUTH0_CONFIGURED && !DEMO_LOGIN && <p className="rounded-xl bg-danger-soft p-3 text-sm text-danger">La connexion n&apos;est pas encore configurée.</p>}
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
