import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Installer l'app Ads Auto", description: "Ajouter l'écran chauffeur Ads Auto à l'écran d'accueil de l'iPhone ou d'Android." };

/** Aide : ajouter l'écran chauffeur à l'écran d'accueil (web app, sans App Store). */
export default function InstallerPage() {
  return (
    <div className="min-h-dvh bg-paper pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]">
      <header className="flex items-center justify-between gap-3 bg-ink px-4 py-3 text-paper">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/adsauto-plaque.svg" alt="Ads Auto" width={104} height={29} className="block h-auto w-[104px]" />
        <Link href="/conduite" className="inline-flex min-h-12 items-center text-base font-semibold text-paper underline">Retour</Link>
      </header>
      <main className="mx-auto flex w-full max-w-[560px] flex-col gap-6 px-4 py-6 text-[17px]">
        <h1 className="h-display text-4xl">Installer l&apos;app sur votre téléphone</h1>
        <p className="text-muted">Pas d&apos;App Store, rien à télécharger : l&apos;écran chauffeur s&apos;ajoute à l&apos;écran d&apos;accueil et s&apos;ouvre en plein écran, comme une app.</p>

        <section className="card flex flex-col gap-3 p-5">
          <h2 className="font-display text-2xl font-extrabold">iPhone (Safari)</h2>
          <ol className="flex list-decimal flex-col gap-2 pl-5">
            <li>Ouvrez <strong>adsauto.be/conduite</strong> dans <strong>Safari</strong>.</li>
            <li>Touchez <strong>Partager</strong> (le carré avec une flèche vers le haut).</li>
            <li>Choisissez <strong>« Sur l&apos;écran d&apos;accueil »</strong>, puis <strong>Ajouter</strong>.</li>
            <li>Ouvrez Ads Auto depuis l&apos;écran d&apos;accueil et autorisez la localisation « lorsque l&apos;app est active ».</li>
          </ol>
        </section>

        <section className="card flex flex-col gap-3 p-5">
          <h2 className="font-display text-2xl font-extrabold">Android (Chrome)</h2>
          <ol className="flex list-decimal flex-col gap-2 pl-5">
            <li>Ouvrez <strong>adsauto.be/conduite</strong> dans <strong>Chrome</strong>.</li>
            <li>Touchez le menu <strong>⋮</strong>, puis <strong>« Installer l&apos;application »</strong> (ou « Ajouter à l&apos;écran d&apos;accueil »).</li>
            <li>Ouvrez Ads Auto et autorisez la localisation.</li>
          </ol>
        </section>

        <section className="flex flex-col gap-2 rounded-lg bg-ink p-5 text-paper">
          <h2 className="font-display text-2xl font-extrabold">Pendant le trajet</h2>
          <p>Téléphone sur un support, app ouverte. Une page web n&apos;a pas de GPS quand l&apos;écran est verrouillé : l&apos;app garde l&apos;écran allumé tant que vous roulez. Pour une pause, appuyez sur <strong>Arrêt</strong>.</p>
        </section>

        <Link href="/conduite" className="btn btn-lg btn-primary font-bold">Ouvrir l&apos;écran chauffeur</Link>
      </main>
    </div>
  );
}
