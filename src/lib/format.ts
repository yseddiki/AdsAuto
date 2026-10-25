/** Petites fonctions d'affichage et de dates (fuseau Europe/Brussels). */

export const nf = new Intl.NumberFormat("fr-BE");

export const isReached = (o: { done: number; target: number }) => o.done >= o.target;

export function objectiveProgress(o: { done: number; target: number }) {
  if (o.target <= 0) return 100;
  return Math.min(100, Math.round((o.done / o.target) * 100));
}

export function formatObjectiveValue(o: { done: number; target: number; unit: string }) {
  if (o.unit === "min") {
    const fmt = (m: number) => `${Math.floor(m / 60)} h${m % 60 ? ` ${String(m % 60).padStart(2, "0")}` : ""}`;
    return `${fmt(o.done)} / ${fmt(o.target)}`;
  }
  return `${nf.format(o.done)} / ${nf.format(o.target)}${o.unit === "km" ? " km" : ""}`;
}

/** Date du jour à Bruxelles, format AAAA-MM-JJ. */
export function todayBrussels(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Brussels", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

export function addDays(day: string, n: number): string {
  const d = new Date(`${day}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** Lundi de la semaine contenant ce jour. */
export function mondayOf(day: string): string {
  const d = new Date(`${day}T12:00:00Z`);
  const dow = (d.getUTCDay() + 6) % 7; // 0 = lundi
  return addDays(day, -dow);
}

export function daysBetween(a: string, b: string): number {
  return Math.round((new Date(`${b}T12:00:00Z`).getTime() - new Date(`${a}T12:00:00Z`).getTime()) / 86_400_000);
}

export function frDay(day: string, opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", year: "numeric" }) {
  return new Date(`${day}T12:00:00Z`).toLocaleDateString("fr-BE", { ...opts, timeZone: "UTC" });
}

export const WEEKDAYS_SHORT = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];

/** Instant de minuit (heure de Bruxelles) pour un jour AAAA-MM-JJ. */
export function brusselsMidnight(day: string): Date {
  const utcMidnight = new Date(`${day}T00:00:00Z`);
  const h = Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Brussels", hour: "2-digit", hour12: false }).format(utcMidnight));
  return new Date(utcMidnight.getTime() - (h % 24) * 3_600_000);
}
