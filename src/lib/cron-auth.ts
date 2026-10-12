import { timingSafeEqual } from "node:crypto";

/**
 * Les routes planifiées (/api/cron/*) ne s'exécutent que si l'appel porte
 * l'en-tête « Authorization: Bearer <CRON_SECRET> ».
 */
export function isAuthorizedCron(req: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const header = req.headers.get("authorization") ?? "";
  const expected = Buffer.from(`Bearer ${secret}`);
  const given = Buffer.from(header);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

/** Heure et jour actuels à Bruxelles (gère l'heure d'été / d'hiver). */
export function brusselsNow(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Brussels", hour: "2-digit", weekday: "short", hour12: false }).formatToParts(date);
  const hour = Number(parts.find((p) => p.type === "hour")?.value);
  const weekday = parts.find((p) => p.type === "weekday")?.value ?? "";
  return { hour, weekday };
}

/**
 * Le planificateur appelle la route à deux heures UTC (été et hiver).
 * On n'envoie que si l'heure locale de Bruxelles est la bonne, sauf si ?force=1.
 */
export function isDueNow(req: Request, { hour, weekday }: { hour: number; weekday?: string }) {
  if (new URL(req.url).searchParams.get("force") === "1") return true;
  const now = brusselsNow();
  return now.hour === hour && (!weekday || now.weekday === weekday);
}
