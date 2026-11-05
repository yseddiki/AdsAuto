import type { Metadata } from "next";
import { and, eq, inArray, lte, sql } from "drizzle-orm";
import { Logo } from "@/components/site-chrome";
import { LogoutButton } from "@/components/logout";
import { requireRole } from "@/lib/auth";
import { DEMO_LOGIN } from "@/lib/config";
import { getDb, schema as s } from "@/lib/db";
import { todayBrussels } from "@/lib/format";
import { AdminNav } from "./admin-nav";

export const metadata: Metadata = { title: { default: "Back-office", template: "%s · Back-office Adsmove" }, robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireRole("admin", "/admin");
  const db = await getDb();
  const today = todayBrussels();
  const [[followUps], [newQuotes], [toWrap], [toCheck], [toPay]] = await Promise.all([
    db
      .select({ n: sql<number>`count(*)::int` })
      .from(s.prospects)
      .where(and(lte(s.prospects.nextActionOn, today), inArray(s.prospects.status, ["a-contacter", "contacte", "rdv", "proposition"]))),
    db.select({ n: sql<number>`count(*)::int` }).from(s.quoteRequests).where(eq(s.quoteRequests.status, "nouvelle")),
    db
      .select({ n: sql<number>`count(*)::int` })
      .from(s.campaignVehicles)
      .innerJoin(s.campaigns, eq(s.campaigns.id, s.campaignVehicles.campaignId))
      .where(and(eq(s.campaignVehicles.wrapStatus, "a-planifier"), inArray(s.campaigns.status, ["en-preparation", "active"]))),
    db.select({ n: sql<number>`count(*)::int` }).from(s.vehicles).where(eq(s.vehicles.status, "en-verification")),
    db.select({ n: sql<number>`count(*)::int` }).from(s.payouts).where(eq(s.payouts.status, "a-payer")),
  ]);

  const items = [
    { href: "/admin", label: "Aujourd'hui" },
    { href: "/admin/prospects", label: "Prospects", badge: followUps?.n },
    { href: "/admin/propositions", label: "Propositions" },
    { href: "/admin/campagnes", label: "Campagnes" },
    { href: "/admin/flocage", label: "Flocage", badge: toWrap?.n },
    { href: "/admin/vehicules", label: "Véhicules", badge: toCheck?.n },
    { href: "/admin/versements", label: "Versements", badge: toPay?.n },
    { href: "/admin/devis", label: "Demandes de devis", badge: newQuotes?.n },
  ];

  return (
    <div className="min-h-screen bg-surface">
      <header className="bg-asphalt text-surface">
        <div className="mx-auto flex w-full max-w-[1440px] flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-4">
            <Logo />
            <span className="rounded-full border border-asphalt-2 bg-asphalt-2 px-3 py-1 text-xs font-bold tracking-[0.06em] text-signal uppercase">Back-office</span>
          </div>
          <div className="flex items-center gap-4 text-sm">
            <span className="hidden text-line sm:inline">{user.email}{DEMO_LOGIN ? " · démo" : ""}</span>
            <LogoutButton className="font-semibold text-surface underline underline-offset-4 hover:text-signal" />
          </div>
        </div>
      </header>
      <div className="mx-auto grid w-full max-w-[1440px] grid-cols-1 gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-8 lg:py-8">
        <aside className="lg:sticky lg:top-6 lg:self-start">
          <AdminNav items={items} />
        </aside>
        <main id="contenu" className="flex min-w-0 flex-col gap-6">
          {children}
        </main>
      </div>
    </div>
  );
}
