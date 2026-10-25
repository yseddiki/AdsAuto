import Link from "next/link";
import { LaneDash } from "./illustrations";
import { DEMO_MODE } from "@/lib/config";

export function Logo({ dark = true, size = 26 }: { dark?: boolean; size?: number }) {
  return (
    <Link href="/" className={`flex flex-col gap-1 no-underline ${dark ? "text-surface" : "text-asphalt"}`} aria-label="Adsmove, accueil">
      <span className="font-display font-black leading-none tracking-[-0.02em]" style={{ fontSize: size }}>Adsmove</span>
      <LaneDash />
    </Link>
  );
}

export function DemoBanner() {
  if (!DEMO_MODE) return null;
  return (
    <div className="bg-signal-soft text-center text-[13px] font-medium text-signal-ink py-1.5 px-4">
      Version de démonstration : les véhicules, marques et chiffres affichés sont des exemples.
    </div>
  );
}

const NAV = [
  { href: "/vehicules", label: "Véhicules en ligne" },
  { href: "/#formules", label: "Formules" },
  { href: "/#marques", label: "Marques" },
  { href: "/#prestataires", label: "Prestataires" },
  { href: "/#tracking", label: "Tracking" },
];

export function SiteHeader({ active }: { active?: string }) {
  return (
    <>
      <DemoBanner />
      <header className="bg-asphalt text-surface border-b border-asphalt-2">
        <div className="container-page flex flex-wrap items-center justify-between gap-4 py-3.5">
          <Logo />
          <nav aria-label="Navigation principale" className="flex flex-wrap gap-x-7 gap-y-2 text-[15px] font-medium">
            {NAV.map((n) => (
              <Link key={n.href} href={n.href} className={active === n.href ? "text-signal" : "text-surface hover:text-signal"} aria-current={active === n.href ? "page" : undefined}>
                {n.label}
              </Link>
            ))}
          </nav>
          <div className="flex flex-wrap gap-2">
            <Link href="/connexion" className="btn border border-muted text-surface text-[15px] hover:bg-asphalt-2">Se connecter</Link>
            <Link href="/devis" className="btn btn-signal text-[15px] font-bold">Demander un devis</Link>
          </div>
        </div>
      </header>
    </>
  );
}

export function SiteFooter() {
  return (
    <footer className="bg-asphalt text-line py-14">
      <div className="container-page flex flex-wrap justify-between gap-8">
        <div className="flex max-w-xs flex-col gap-2.5">
          <span className="font-display text-[26px] font-black text-surface">Adsmove</span>
          <span className="text-sm">La pub qui roule. Chaque kilomètre prouvé.</span>
        </div>
        <div className="flex flex-wrap gap-12 text-sm">
          <div className="flex flex-col gap-2">
            <strong className="text-surface">Marques</strong>
            <Link href="/devis" className="text-line hover:text-signal">Demander un devis</Link>
            <Link href="/connexion" className="text-line hover:text-signal">Espace marque</Link>
          </div>
          <div className="flex flex-col gap-2">
            <strong className="text-surface">Prestataires</strong>
            <Link href="/prestataire" className="text-line hover:text-signal">Mettre mon véhicule</Link>
            <Link href="/vehicules" className="text-line hover:text-signal">Véhicules en ligne</Link>
          </div>
          <div className="flex flex-col gap-2">
            <strong className="text-surface">Contact</strong>
            <a href="mailto:contact@adsmove.be" className="text-line hover:text-signal">contact@adsmove.be</a>
            <span>© {new Date().getFullYear()} Adsmove</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
