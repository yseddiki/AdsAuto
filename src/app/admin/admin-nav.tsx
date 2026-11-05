"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export type NavItem = { href: string; label: string; badge?: number };

/** Navigation du back-office : colonne sur grand écran, bande défilante sur mobile. */
export function AdminNav({ items }: { items: NavItem[] }) {
  const path = usePathname();
  const isActive = (href: string) => (href === "/admin" ? path === "/admin" : path.startsWith(href));
  return (
    <nav aria-label="Back-office" className="-mx-4 overflow-x-auto px-4 lg:mx-0 lg:overflow-visible lg:px-0">
      <ul className="flex gap-1 lg:flex-col">
        {items.map((it) => {
          const active = isActive(it.href);
          return (
            <li key={it.href}>
              <Link
                href={it.href}
                aria-current={active ? "page" : undefined}
                data-testid={`admin-nav-${it.href.split("/").pop() || "admin"}`}
                className={`flex min-h-11 items-center justify-between gap-3 rounded-[10px] px-3.5 text-[15px] font-semibold whitespace-nowrap transition-colors ${
                  active ? "bg-asphalt text-surface" : "text-asphalt hover:bg-line-soft"
                }`}
              >
                {it.label}
                {it.badge ? (
                  <span className={`min-w-6 rounded-full px-1.5 text-center text-xs leading-5 font-bold ${active ? "bg-signal text-asphalt" : "bg-signal text-asphalt"}`}>{it.badge}</span>
                ) : null}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
