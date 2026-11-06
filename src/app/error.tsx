"use client";

import { useEffect } from "react";
import Link from "next/link";

/**
 * Erreur inattendue dans une page. Volontairement autonome (pas d'en-tête de site) :
 * si l'erreur vient d'un composant partagé, cette page doit quand même s'afficher.
 */
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="flex min-h-dvh flex-col bg-ink text-paper">
      <div className="container-page py-5">
        <Link href="/" className="inline-flex" aria-label="Ads Auto, accueil">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/adsauto-plaque.svg" alt="Ads Auto" width={132} height={37} className="block h-auto w-[132px]" />
        </Link>
      </div>

      <div className="container-page flex flex-1 flex-col justify-center gap-6 py-16">
        <span className="eyebrow text-paper">Incident technique</span>
        <h1 className="h-display max-w-[760px] text-[clamp(36px,5.4vw,68px)] leading-[1]">
          Petit arrêt au bord de la route.
        </h1>
        <p className="max-w-[560px] text-lg leading-8 text-line" role="alert">
          Une erreur inattendue s&apos;est produite et la page n&apos;a pas pu s&apos;afficher. Vous pouvez réessayer&nbsp;; si le problème persiste,
          écrivez-nous en mentionnant la référence ci-dessous.
        </p>
        <div className="flex flex-wrap gap-3.5">
          <button type="button" onClick={reset} className="btn btn-lg btn-primary font-bold" data-testid="error-retry">
            Réessayer
          </button>
          <Link href="/" className="btn btn-lg btn-outline-light" data-testid="error-home">
            Retour à l&apos;accueil
          </Link>
        </div>
        {error.digest && (
          <p className="text-sm text-muted-dark">
            Référence&nbsp;: <code className="rounded bg-ink-2 px-1.5 py-0.5 text-line">{error.digest}</code>
          </p>
        )}
      </div>
    </main>
  );
}
