import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { CheckIcon } from "@/components/icons";
import { COMPANY } from "@/lib/config";
import { optOutAction } from "./actions";

export const metadata: Metadata = {
  title: "Se désinscrire",
  description: "Ne plus recevoir de communications commerciales d'Ads Auto.",
  robots: { index: false, follow: false },
};
export const dynamic = "force-dynamic";

const ERRORS: Record<string, string> = {
  limite: "Trop de demandes depuis votre connexion. Réessayez dans quelques minutes.",
  invalide: "Adresse e-mail invalide.",
  erreur: "Une erreur est survenue. Réessayez dans un instant, ou écrivez-nous.",
};

/**
 * Désinscription des communications commerciales (art. XII.13 CDE). Lien des e-mails de prospection :
 * /desinscription?e=<adresse>. L'adresse est pré-remplie et un clic confirme : un simple passage sur le lien
 * (antivirus, aperçu de messagerie qui ouvre les liens) ne désinscrit personne par erreur.
 */
export default async function DesinscriptionPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
  const done = one(sp.fait) === "1";
  const prefill = one(sp.e).trim().slice(0, 200);
  // Codes d'erreur fixes (jamais de texte libre de l'URL affiché sur la page).
  const errKey = one(sp.err);
  const err = Object.hasOwn(ERRORS, errKey) ? ERRORS[errKey] : undefined;

  return (
    <>
      <SiteHeader />
      <main className="container-page flex justify-center py-16">
        <div className="card flex w-full max-w-[560px] flex-col gap-6 p-6 sm:p-8">
          {done ? (
            <div className="flex flex-col items-start gap-4" data-testid="optout-done">
              <span className="inline-flex size-12 items-center justify-center rounded-[4px] bg-ok-soft text-ok"><CheckIcon size={28} /></span>
              <h1 className="h-display text-4xl">C&apos;est noté.</h1>
              <p className="text-muted">
                Votre adresse est inscrite sur notre liste d&apos;opposition&nbsp;: vous ne recevrez plus de communications commerciales de {COMPANY.name}. Un
                e-mail de confirmation vous est envoyé.
              </p>
              <p className="text-sm text-muted">
                Vous avez un compte ou une demande en cours&nbsp;? Les e-mails nécessaires à ce service (confirmation, contrat, paiement) continuent.
              </p>
              <Link href="/" className="btn btn-dark">Retour à l&apos;accueil</Link>
            </div>
          ) : (
            <>
              <div className="flex flex-col gap-2">
                <h1 className="h-display text-4xl">Se désinscrire</h1>
                <p className="text-muted">Vous ne voulez plus recevoir nos e-mails commerciaux&nbsp;? Confirmez votre adresse&nbsp;: c&apos;est immédiat.</p>
              </div>
              <form action={optOutAction} className="flex flex-col gap-4" data-testid="optout-form">
                <input type="hidden" name="source" value={prefill ? "lien" : "formulaire"} />
                <label className="label">
                  Adresse e-mail
                  <input name="email" type="email" inputMode="email" required autoComplete="email" defaultValue={prefill} className="field" data-testid="optout-email" />
                </label>
                <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
                {err && <p className="rounded-[4px] bg-danger-soft px-3 py-2 text-sm font-semibold text-danger" role="alert">{err}</p>}
                <button className="btn btn-lg btn-primary w-full font-bold sm:w-auto sm:self-start" data-testid="optout-submit">Me désinscrire</button>
              </form>
              <p className="text-[13px] text-muted">
                Nous gardons uniquement votre adresse et la date de la demande, pour ne plus vous écrire.{" "}
                <Link href="/confidentialite" className="underline hover:text-ink">Confidentialité</Link>
              </p>
            </>
          )}
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
