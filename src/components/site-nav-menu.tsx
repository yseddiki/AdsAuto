"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

type NavItem = { href: string; label: string };

/**
 * Menu repliable de l'en-tête sous 1280 px (pattern « disclosure » : bouton + panneau).
 * Se ferme à la navigation, avec Échap (le focus revient au bouton) et au clic en dehors.
 */
export function SiteNavMenu({ items, active }: { items: NavItem[]; active?: string }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelId = useId();

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    const onPointer = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [open]);

  const close = () => setOpen(false);
  const bar = "absolute left-0 h-0.5 w-5 rounded-full bg-current transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none";

  return (
    <div ref={rootRef} className="xl:hidden">
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((o) => !o)}
        className="btn border border-muted px-3.5 text-[15px] text-surface hover:bg-asphalt-2 aria-expanded:border-signal"
        data-testid="nav-menu-toggle"
      >
        <span aria-hidden="true" className="relative block h-3.5 w-5">
          <span className={`${bar} top-0 ${open ? "translate-y-[6px] rotate-45" : ""}`} />
          <span className={`${bar} top-[6px] ${open ? "scale-x-0" : ""}`} />
          <span className={`${bar} top-3 ${open ? "-translate-y-[6px] -rotate-45" : ""}`} />
        </span>
        Menu
      </button>

      {open && (
        <div
          id={panelId}
          className="absolute inset-x-0 top-full z-50 border-t border-asphalt-2 bg-asphalt shadow-[0_24px_48px_rgba(0,0,0,0.35)] transition-[opacity,translate] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] starting:-translate-y-2 starting:opacity-0 motion-reduce:transition-none"
          data-testid="nav-menu-panel"
        >
          <div className="container-page flex flex-col gap-6 pt-2 pb-7">
            <nav aria-label="Navigation principale">
              <ul className="flex flex-col">
                {items.map((n) => {
                  const current = active === n.href;
                  return (
                    <li key={n.href} className="border-b border-asphalt-2">
                      <Link
                        href={n.href}
                        onClick={close}
                        aria-current={current ? "page" : undefined}
                        className={`flex min-h-14 items-center justify-between text-lg font-semibold ${current ? "text-signal" : "text-surface hover:text-signal"}`}
                      >
                        {n.label}
                        <span aria-hidden="true" className="text-muted-dark">→</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </nav>
            <div className="grid gap-3 sm:grid-cols-2">
              <Link href="/connexion" onClick={close} className="btn btn-lg btn-outline-light">Se connecter</Link>
              <Link href="/devis" onClick={close} className="btn btn-lg btn-signal font-bold">Demander un devis</Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
