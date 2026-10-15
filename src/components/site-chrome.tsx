import Link from "next/link";
import { DEMO_MODE } from "@/lib/config";

/** Logo plaque (public/brand/adsauto-plaque.svg, 390 × 110) : fond blanc de plaque, lisible sur clair comme sur encre. */
export function Logo({ width = 132 }: { width?: number }) {
  return (
    <Link href="/" className="inline-flex shrink-0" aria-label="Ads Auto, accueil">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/adsauto-plaque.svg" alt="Ads Auto" width={width} height={Math.round((width * 110) / 390)} className="block h-auto" style={{ width }} />
    </Link>
  );
}

export function DemoBanner() {
  if (!DEMO_MODE) return null;
  return (
    <div className="bg-concrete px-4 py-1.5 text-center text-[13px] font-medium text-ink">
      Version de démonstration : les véhicules, marques et chiffres affichés sont des exemples.
    </div>
  );
}

const NAV = [
  { href: "/vehicules", label: "Véhicules en ligne" },
  { href: "/#marques", label: "Marques" },
  { href: "/#prestataires", label: "Prestataires" },
  { href: "/#tracking", label: "Suivi GPS" },
];

export function SiteHeader({ active }: { active?: string }) {
  return (
    <>
      <DemoBanner />
      <header className="border-b border-line bg-paper">
        <div className="container-page flex flex-wrap items-center justify-between gap-x-8 gap-y-3 py-3">
          <Logo />
          <nav aria-label="Navigation principale" className="order-3 flex w-full flex-wrap gap-x-6 gap-y-1 text-[15px] font-medium lg:order-none lg:w-auto">
            {NAV.map((n) => (
              <Link
                key={n.href}
                href={n.href}
                className={`py-1 ${active === n.href ? "text-brand underline decoration-2 underline-offset-[6px]" : "text-ink hover:text-brand"}`}
                aria-current={active === n.href ? "page" : undefined}
              >
                {n.label}
              </Link>
            ))}
            <Link href="/connexion" className="py-1 text-ink hover:text-brand sm:hidden">Se connecter</Link>
          </nav>
          <div className="flex items-center gap-4">
            <Link href="/connexion" className="hidden text-[15px] font-medium text-muted hover:text-brand sm:inline">Se connecter</Link>
            <Link href="/devis" className="btn btn-primary min-h-10 px-4 text-[15px]">Demander un devis</Link>
          </div>
        </div>
      </header>
    </>
  );
}

export function SiteFooter() {
  return (
    <footer className="bg-ink py-14 text-line">
      <div className="container-page flex flex-wrap justify-between gap-10">
        <div className="flex max-w-xs flex-col gap-4">
          <Logo width={132} />
          <span className="text-[15px]">La pub qui roule. Chaque kilomètre prouvé par GPS.</span>
        </div>
        <div className="flex flex-wrap gap-x-14 gap-y-8 text-[15px]">
          <div className="flex flex-col gap-2">
            <strong className="text-paper">Marques</strong>
            <Link href="/devis" className="hover:text-paper hover:underline">Demander un devis</Link>
            <Link href="/vehicules" className="hover:text-paper hover:underline">Véhicules en ligne</Link>
            <Link href="/connexion" className="hover:text-paper hover:underline">Espace marque</Link>
          </div>
          <div className="flex flex-col gap-2">
            <strong className="text-paper">Prestataires</strong>
            <Link href="/prestataire" className="hover:text-paper hover:underline">Mettre mon véhicule en ligne</Link>
            <Link href="/#prestataires" className="hover:text-paper hover:underline">Comment ça marche</Link>
          </div>
          <div className="flex flex-col gap-2">
            <strong className="text-paper">Contact</strong>
            <a href="mailto:contact@adsauto.be" className="hover:text-paper hover:underline">contact@adsauto.be</a>
            <span className="text-muted-dark">© {new Date().getFullYear()} Ads Auto</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
