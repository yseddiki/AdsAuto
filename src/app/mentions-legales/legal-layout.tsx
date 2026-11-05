import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { DEMO_MODE } from "@/lib/config";

/** Mise en page commune aux pages légales : mentions légales, conditions générales, confidentialité. */

export const LEGAL_PAGES = [
  { href: "/mentions-legales", label: "Mentions légales" },
  { href: "/conditions-generales", label: "Conditions générales" },
  { href: "/confidentialite", label: "Confidentialité" },
] as const;

export type LegalHref = (typeof LEGAL_PAGES)[number]["href"];

export interface LegalSection {
  id: string;
  title: string;
  content: React.ReactNode;
}

/** Date affichée « Dernière mise à jour ». À changer à chaque modification substantielle. */
export const LEGAL_UPDATED = "5 novembre 2026";

/*
 * Typographie longue lecture, sans plugin : styles appliqués aux descendants de l'article.
 * Mesure ~70 caractères, interlignage généreux, titres en Archivo.
 */
const PROSE = [
  "text-[16.5px] leading-[1.75] text-asphalt",
  "[&_p]:mt-4 [&_p:first-child]:mt-0",
  "[&_h3]:mt-8 [&_h3]:font-display [&_h3]:text-lg [&_h3]:font-extrabold [&_h3]:tracking-[-0.01em]",
  "[&_ul]:mt-4 [&_ul]:flex [&_ul]:flex-col [&_ul]:gap-2 [&_ul]:pl-5 [&_ul]:list-disc [&_ul]:marker:text-signal-ink",
  "[&_ol]:mt-4 [&_ol]:flex [&_ol]:flex-col [&_ol]:gap-2 [&_ol]:pl-5 [&_ol]:list-decimal",
  "[&_a]:font-medium [&_a]:text-signal-ink [&_a]:underline [&_a]:underline-offset-2 [&_a:hover]:text-asphalt",
  "[&_strong]:font-semibold",
  "[&_dl]:mt-4 [&_dl]:grid [&_dl]:gap-x-6 [&_dl]:gap-y-2 sm:[&_dl]:grid-cols-[minmax(0,200px)_1fr] [&_dt]:font-semibold [&_dd]:text-muted [&_dd]:mb-2 sm:[&_dd]:mb-0",
  "[&_table]:mt-4 [&_table]:w-full [&_table]:border-collapse [&_table]:text-[15px] [&_th]:border-b [&_th]:border-line [&_th]:py-2.5 [&_th]:pr-4 [&_th]:text-left [&_th]:align-top [&_th]:font-semibold [&_td]:border-b [&_td]:border-line-soft [&_td]:py-2.5 [&_td]:pr-4 [&_td]:align-top [&_td]:text-muted [&_td]:hyphens-auto [&_th]:hyphens-auto",
].join(" ");

export function LegalPage({
  current,
  eyebrow = "Informations légales",
  title,
  intro,
  sections,
}: {
  current: LegalHref;
  eyebrow?: string;
  title: string;
  intro: React.ReactNode;
  sections: LegalSection[];
}) {
  return (
    <>
      <SiteHeader />
      <main>
        <header className="border-b border-line bg-raised">
          <div className="container-page flex flex-col gap-6 pt-12 pb-10 sm:pt-16">
            <nav aria-label="Pages légales" className="-mx-1 flex gap-1 overflow-x-auto pb-1">
              {LEGAL_PAGES.map((p) => {
                const active = p.href === current;
                return (
                  <Link
                    key={p.href}
                    href={p.href}
                    aria-current={active ? "page" : undefined}
                    className={`inline-flex min-h-11 flex-none items-center rounded-full px-4 text-sm font-semibold transition-colors ${
                      active ? "bg-asphalt text-surface" : "text-muted hover:bg-line-soft hover:text-asphalt"
                    }`}
                  >
                    {p.label}
                  </Link>
                );
              })}
            </nav>
            <div className="flex max-w-[760px] flex-col gap-4">
              <span className="eyebrow text-signal-ink">{eyebrow}</span>
              <h1 className="h-display text-[clamp(36px,5vw,60px)] leading-[1.02]">{title}</h1>
              <div className="text-lg leading-8 text-muted">{intro}</div>
              <p className="text-sm text-muted">Dernière mise à jour&nbsp;: {LEGAL_UPDATED}</p>
            </div>
            {DEMO_MODE && (
              <p role="note" className="self-start rounded-lg border border-signal bg-signal-soft px-3 py-2 text-[13px] font-medium text-signal-ink">
                Document à faire valider par un juriste avant mise en production.
              </p>
            )}
          </div>
        </header>

        <div className="container-page grid gap-10 py-14 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-16 lg:py-20">
          <aside className="lg:sticky lg:top-8 lg:self-start">
            <nav aria-label="Sommaire" className="flex flex-col gap-3 rounded-2xl border border-line-soft bg-raised p-5 lg:border-0 lg:bg-transparent lg:p-0">
              <span className="eyebrow text-muted">Sommaire</span>
              <ol className="flex flex-col gap-1 text-[15px]">
                {sections.map((s, i) => (
                  <li key={s.id}>
                    <a href={`#${s.id}`} className="flex gap-2.5 rounded-md py-1 text-muted transition-colors hover:text-asphalt">
                      <span className="w-5 flex-none text-right font-semibold tabular-nums text-signal-ink">{i + 1}</span>
                      <span>{s.title}</span>
                    </a>
                  </li>
                ))}
              </ol>
            </nav>
          </aside>

          <article className={`flex max-w-[72ch] flex-col gap-14 ${PROSE}`}>
            {sections.map((s, i) => (
              <section key={s.id} id={s.id} aria-labelledby={`${s.id}-title`} className="scroll-mt-8">
                <h2 id={`${s.id}-title`} className="mb-5 flex items-baseline gap-3 font-display text-[clamp(22px,2.4vw,28px)] leading-tight font-extrabold tracking-[-0.02em]">
                  <span className="font-black text-signal-ink tabular-nums">{String(i + 1).padStart(2, "0")}</span>
                  {s.title}
                </h2>
                {s.content}
              </section>
            ))}
          </article>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
