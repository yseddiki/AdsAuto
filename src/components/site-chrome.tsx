import Link from "next/link";
import { LaneDash } from "./illustrations";
import { SiteNavMenu } from "./site-nav-menu";
import { COMPANY, DEMO_MODE } from "@/lib/config";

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
  { href: "/proprietaires", label: "Propriétaires" },
  { href: "/#tracking", label: "Tracking" },
];

export function SiteHeader({ active }: { active?: string }) {
  return (
    <>
      <DemoBanner />
      <header className="relative z-[1100] border-b border-asphalt-2 bg-asphalt text-surface">
        <div className="container-page flex items-center justify-between gap-4 py-3.5">
          <Logo />
          <nav aria-label="Navigation principale" className="hidden gap-x-7 text-[15px] font-medium xl:flex">
            {NAV.map((n) => (
              <Link key={n.href} href={n.href} className={active === n.href ? "text-signal" : "text-surface hover:text-signal"} aria-current={active === n.href ? "page" : undefined}>
                {n.label}
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <Link href="/connexion" className="btn hidden border border-muted text-[15px] text-surface hover:bg-asphalt-2 xl:inline-flex" data-testid="header-login">Se connecter</Link>
            <Link href="/devis" className="btn btn-signal hidden text-[15px] font-bold sm:inline-flex" data-testid="header-quote">Demander un devis</Link>
            <SiteNavMenu items={NAV} active={active} />
          </div>
        </div>
      </header>
    </>
  );
}

const FOOTER_COLUMNS: { title: string; links: { href: string; label: string }[] }[] = [
  {
    title: "Marques",
    links: [
      { href: "/devis", label: "Demander un devis" },
      { href: "/#formules", label: "Formules et prix" },
      { href: "/connexion", label: "Espace marque" },
    ],
  },
  {
    title: "Propriétaires",
    links: [
      { href: "/proprietaires", label: "Mettre mon véhicule" },
      { href: "/proprietaires#simulateur", label: "Estimer mes gains" },
      { href: "/vehicules", label: "Véhicules en ligne" },
    ],
  },
  {
    title: "Légal",
    links: [
      { href: "/mentions-legales", label: "Mentions légales" },
      { href: "/conditions-generales", label: "Conditions générales" },
      { href: "/confidentialite", label: "Confidentialité" },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="bg-asphalt py-14 text-line">
      <div className="container-page flex flex-col gap-12">
        <div className="flex flex-wrap justify-between gap-10">
          <div className="flex max-w-xs flex-col gap-2.5">
            <span className="font-display text-[26px] font-black text-surface">Adsmove</span>
            <span className="text-sm">La pub qui roule. Chaque kilomètre prouvé.</span>
          </div>
          <nav aria-label="Pied de page" className="grid grid-cols-2 gap-x-12 gap-y-10 text-sm sm:grid-cols-4">
            {FOOTER_COLUMNS.map((col) => (
              <div key={col.title} className="flex flex-col gap-1">
                <strong className="mb-1 text-surface">{col.title}</strong>
                {col.links.map((l) => (
                  <Link key={l.href} href={l.href} className="py-1 text-line hover:text-signal">{l.label}</Link>
                ))}
              </div>
            ))}
            <div className="flex flex-col gap-1">
              <strong className="mb-1 text-surface">Contact</strong>
              <a href={`mailto:${COMPANY.email}`} className="py-1 text-line hover:text-signal">{COMPANY.email}</a>
            </div>
          </nav>
        </div>
        <div className="flex flex-wrap justify-between gap-3 border-t border-asphalt-2 pt-6 text-[13px] text-muted-dark">
          <span>© {new Date().getFullYear()} {COMPANY.name}. Tous droits réservés.</span>
          <span>Publicité mobile en Belgique</span>
        </div>
      </div>
    </footer>
  );
}
