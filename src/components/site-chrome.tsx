import Link from "next/link";
import { SiteNavMenu } from "./site-nav-menu";
import { COMPANY, DEMO_MODE } from "@/lib/config";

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
  { href: "/#formules", label: "Formules" },
  { href: "/#marques", label: "Marques" },
  { href: "/proprietaires", label: "Propriétaires" },
  { href: "/#tracking", label: "Suivi GPS" },
  { href: "/demo", label: "Démo" },
];

export function SiteHeader({ active }: { active?: string }) {
  return (
    <>
      <DemoBanner />
      <header className="relative z-[1100] border-b border-line bg-paper">
        <div className="container-page flex items-center justify-between gap-x-8 gap-y-3 py-3">
          <Logo />
          <nav aria-label="Navigation principale" className="hidden gap-x-6 text-[15px] font-medium xl:flex">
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
          </nav>
          <div className="flex items-center gap-3">
            <Link href="/connexion" className="hidden text-[15px] font-medium text-muted hover:text-brand xl:inline" data-testid="header-login">Se connecter</Link>
            <Link href="/devis" className="btn btn-primary hidden min-h-10 px-4 text-[15px] sm:inline-flex" data-testid="header-quote">Demander un devis</Link>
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
    <footer className="bg-ink py-14 text-line">
      <div className="container-page flex flex-col gap-12">
        <div className="flex flex-wrap justify-between gap-10">
          <div className="flex max-w-xs flex-col gap-4">
            <Logo width={132} />
            <span className="text-[15px]">La pub qui roule. Chaque kilomètre prouvé par GPS.</span>
          </div>
          <nav aria-label="Pied de page" className="grid grid-cols-2 gap-x-12 gap-y-10 text-[15px] sm:grid-cols-4">
            {FOOTER_COLUMNS.map((col) => (
              <div key={col.title} className="flex flex-col gap-1">
                <strong className="mb-1 text-paper">{col.title}</strong>
                {col.links.map((l) => (
                  <Link key={l.href} href={l.href} className="py-1 text-line hover:text-paper hover:underline">{l.label}</Link>
                ))}
              </div>
            ))}
            <div className="flex flex-col gap-1">
              <strong className="mb-1 text-paper">Contact</strong>
              <a href={`mailto:${COMPANY.email}`} className="py-1 text-line hover:text-paper hover:underline">{COMPANY.email}</a>
              {COMPANY.phone && (
                <a href={`tel:${COMPANY.phone.replace(/[^+\d]/g, "")}`} className="py-1 text-line hover:text-paper hover:underline">{COMPANY.phone}</a>
              )}
            </div>
          </nav>
        </div>
        <div className="flex flex-wrap justify-between gap-3 border-t border-ink-line pt-6 text-[13px] text-muted-dark">
          <span>© {new Date().getFullYear()} {COMPANY.name}. Tous droits réservés.</span>
          <span>Publicité mobile en Belgique</span>
        </div>
      </div>
    </footer>
  );
}
