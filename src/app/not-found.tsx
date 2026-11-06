import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { Plate } from "@/components/plate";

export const metadata: Metadata = {
  title: "Page introuvable",
  robots: { index: false, follow: true },
};

const LINKS = [
  { href: "/", label: "Retour à l'accueil", hint: "La pub qui roule, chaque km prouvé", testid: "notfound-home" },
  { href: "/vehicules", label: "Voir les véhicules", hint: "Camionnettes et camions disponibles", testid: "notfound-vehicles" },
  { href: "/devis", label: "Demander un devis", hint: "Une proposition sous 24 h", testid: "notfound-quote" },
];

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main className="overflow-hidden bg-ink text-paper">
        <div className="container-page flex flex-wrap items-center gap-12 py-20 sm:py-28">
          <div className="flex min-w-0 flex-[1_1_480px] flex-col gap-6">
            <span className="eyebrow text-paper">Erreur 404</span>
            <h1 className="h-display text-[clamp(40px,6vw,76px)] leading-[0.98]">
              Cette route
              <br />
              <span className="text-paper">ne mène nulle part.</span>
            </h1>
            <p className="max-w-[520px] text-lg leading-8 text-line">
              La page que vous cherchez a changé d&apos;adresse ou n&apos;existe pas. Reprenons depuis un point connu.
            </p>
            <nav aria-label="Pages utiles" className="mt-2">
              <ul className="flex max-w-[560px] flex-col gap-2.5">
                {LINKS.map((l, i) => (
                  <li key={l.href}>
                    <Link
                      href={l.href}
                      data-testid={l.testid}
                      className="group flex min-h-14 items-center justify-between gap-4 rounded-lg bg-ink-2 px-5 py-3.5 transition-colors hover:bg-[#2c3038]"
                    >
                      <span className="flex flex-col">
                        <span className={`font-semibold ${i === 0 ? "text-paper" : "text-paper"}`}>{l.label}</span>
                        <span className="text-sm text-muted-dark">{l.hint}</span>
                      </span>
                      <span
                        aria-hidden="true"
                        className="text-xl text-paper transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-1 motion-reduce:transition-none"
                      >
                        →
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </div>

          <div className="flex min-w-0 flex-[1_1_380px] flex-col items-center gap-6" aria-hidden="true">
            <Plate text="404" size="xl" />
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
