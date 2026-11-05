import Link from "next/link";

/** Petits composants partagés du back-office Adsmove. */

export function PageHead({ eyebrow, title, children, actions }: { eyebrow?: string; title: string; children?: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="flex min-w-0 flex-col gap-1.5">
        {eyebrow && <span className="eyebrow text-signal-ink">{eyebrow}</span>}
        <h1 className="h-display text-[clamp(28px,3.2vw,40px)] leading-[1.05]">{title}</h1>
        {children && <p className="max-w-[70ch] text-muted">{children}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Pill({ cls, children, testId }: { cls: string; children: React.ReactNode; testId?: string }) {
  return (
    <span data-testid={testId} className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 text-xs font-bold whitespace-nowrap ${cls}`}>
      {children}
    </span>
  );
}

export function Stat({ label, value, hint, href, tone = "default" }: { label: string; value: React.ReactNode; hint?: React.ReactNode; href?: string; tone?: "default" | "signal" | "dark" }) {
  const toneCls = tone === "signal" ? "bg-signal border-signal" : tone === "dark" ? "bg-asphalt text-surface border-asphalt" : "bg-raised border-line";
  const inner = (
    <>
      <span className={`text-sm ${tone === "dark" ? "text-line" : tone === "signal" ? "text-asphalt/80" : "text-muted"}`}>{label}</span>
      <span className="font-display text-[34px] leading-none font-black tracking-[-0.02em]">{value}</span>
      {hint && <span className={`text-xs ${tone === "dark" ? "text-muted-dark" : tone === "signal" ? "text-asphalt/80" : "text-muted"}`}>{hint}</span>}
    </>
  );
  const cls = `flex flex-col gap-2 rounded-2xl border p-5 ${toneCls}`;
  return href ? (
    <Link href={href} className={`${cls} transition-transform hover:-translate-y-0.5`}>
      {inner}
    </Link>
  ) : (
    <div className={cls}>{inner}</div>
  );
}

export function Section({ title, id, children, actions, description }: { title: string; id?: string; children: React.ReactNode; actions?: React.ReactNode; description?: React.ReactNode }) {
  return (
    <section id={id} aria-labelledby={id ? `${id}-title` : undefined} className="card flex scroll-mt-6 flex-col gap-4 p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h2 id={id ? `${id}-title` : undefined} className="font-display text-[22px] font-extrabold">{title}</h2>
          {description && <p className="text-sm text-muted">{description}</p>}
        </div>
        {actions}
      </div>
      {children}
    </section>
  );
}

export function Empty({ children, action }: { children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-start gap-3 rounded-xl border border-dashed border-line bg-surface p-5 text-sm text-muted">
      <p>{children}</p>
      {action}
    </div>
  );
}

/** Bandeau de confirmation / d'erreur après une action (paramètres ?ok= / ?err= de l'URL). */
export function Flash({ ok, err }: { ok?: string; err?: string }) {
  if (!ok && !err) return null;
  return (
    <p role="status" data-testid={err ? "flash-error" : "flash-ok"} className={`rounded-xl p-3 text-sm font-semibold ${err ? "bg-danger-soft text-danger" : "bg-route-soft text-route"}`}>
      {err ?? ok}
    </p>
  );
}

export const money = (cents: number | null | undefined) =>
  cents == null ? "—" : new Intl.NumberFormat("fr-BE", { style: "currency", currency: "EUR", maximumFractionDigits: cents % 100 ? 2 : 0 }).format(cents / 100);

export const dateFr = (d: Date | string | null | undefined, opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", year: "numeric" }) => {
  if (!d) return "—";
  const date = typeof d === "string" ? new Date(`${d}T12:00:00Z`) : d;
  return date.toLocaleDateString("fr-BE", { ...opts, timeZone: typeof d === "string" ? "UTC" : "Europe/Brussels" });
};

export const dateTimeFr = (d: Date | null | undefined) =>
  d ? d.toLocaleString("fr-BE", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Brussels" }) : "—";
