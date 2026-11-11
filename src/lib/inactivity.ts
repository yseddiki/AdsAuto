import "server-only";
import { and, eq, isNull, lt, or } from "drizzle-orm";
import { SITE_URL } from "./config";
import { getDb, schema as s } from "./db";
import { addDays, todayBrussels } from "./format";
import { C, DISPLAY, button, esc, layout } from "./email/templates";
import { sendEmail, type OutgoingEmail } from "./email/send";

/**
 * Véhicule en campagne silencieux : aucune position GPS depuis N jours ouvrés (lundi → vendredi).
 * Sans cette alerte, personne ne le voit avant le rapport du lundi.
 * - back-office « Aujourd'hui » : une ligne par véhicule au-delà du seuil ;
 * - e-mail de rappel au propriétaire (une fois par période de silence), par le cron du matin.
 */
export const SILENT_WORKING_DAYS = 2;

/** Jours ouvrés entiers entre deux jours (exclus tous les deux) : vendredi → mardi = 1 (le lundi). */
export function workingDaysBetween(fromDay: string, toDay: string) {
  let n = 0;
  for (let d = addDays(fromDay, 1); d < toDay; d = addDays(d, 1)) {
    const dow = new Date(`${d}T12:00:00Z`).getUTCDay();
    if (dow !== 0 && dow !== 6) n++;
    if (n > 60) break;
  }
  return n;
}

export interface SilentVehicle {
  campaignId: string;
  vehicleId: string;
  code: string;
  model: string;
  plate: string | null;
  brand: string;
  isTest: boolean;
  lastActivityDay: string;
  workingDays: number;
  providerEmail: string | null;
  providerFirstName: string | null;
  reminderAt: Date | null;
  lastSeenAt: Date | null;
}

export async function listSilentVehicles(today = todayBrussels(), threshold = SILENT_WORKING_DAYS): Promise<SilentVehicle[]> {
  const db = await getDb();
  const rows = await db
    .select({ l: s.campaignVehicles, c: s.campaigns, v: s.vehicles, b: s.brands.name, p: s.providers })
    .from(s.campaignVehicles)
    .innerJoin(s.campaigns, eq(s.campaigns.id, s.campaignVehicles.campaignId))
    .innerJoin(s.brands, eq(s.brands.id, s.campaigns.brandId))
    .innerJoin(s.vehicles, eq(s.vehicles.id, s.campaignVehicles.vehicleId))
    .leftJoin(s.providers, eq(s.providers.id, s.vehicles.providerId))
    .where(and(eq(s.campaigns.status, "active"), eq(s.campaignVehicles.wrapStatus, "pose")));
  const out: SilentVehicle[] = [];
  for (const r of rows) {
    // Dernière activité : dernière position reçue, sinon la pose du flocage (ou le début de la campagne).
    const since = r.v.lastSeenAt ? todayBrussels(r.v.lastSeenAt) : (r.l.wrappedOn ?? r.c.startDate);
    const startFloor = [r.c.startDate, r.l.wrappedOn ?? r.c.startDate].sort().at(-1)!;
    const from = since > startFloor ? since : addDays(startFloor, -1);
    const n = workingDaysBetween(from, today);
    if (n < threshold) continue;
    out.push({
      campaignId: r.c.id,
      vehicleId: r.v.id,
      code: r.v.code,
      model: r.v.model,
      plate: r.v.plate,
      brand: r.b,
      isTest: r.c.isTest,
      lastActivityDay: since,
      workingDays: n,
      providerEmail: r.p?.email ?? null,
      providerFirstName: r.p?.firstName ?? null,
      reminderAt: r.l.inactivityReminderAt,
      lastSeenAt: r.v.lastSeenAt,
    });
  }
  // Une seule ligne (et un seul rappel) par véhicule, même s'il est lié à plusieurs campagnes : la vraie d'abord.
  // Le rappel déjà envoyé pour l'un des liens vaut pour le véhicule.
  const byVehicle = new Map<string, SilentVehicle>();
  for (const v of out.sort((a, b) => Number(a.isTest) - Number(b.isTest))) {
    const seen = byVehicle.get(v.vehicleId);
    if (!seen) byVehicle.set(v.vehicleId, { ...v });
    else if (v.reminderAt && (!seen.reminderAt || v.reminderAt > seen.reminderAt)) seen.reminderAt = v.reminderAt;
  }
  return [...byVehicle.values()].sort((a, b) => b.workingDays - a.workingDays);
}

function inactivityEmail(v: SilentVehicle): OutgoingEmail {
  const vehicle = `${v.model}${v.plate ? ` · ${v.plate}` : ""}`;
  const html = layout({
    preheader: `Pas de trajet enregistré depuis ${v.workingDays} jours ouvrés.`,
    heroHtml: `<div style="margin-top:14px;${DISPLAY}font-size:26px;line-height:32px;">On ne vous voit plus sur la route</div>`,
    bodyHtml: `<p style="margin:0 0 16px;">Bonjour ${esc(v.providerFirstName ?? "")},</p>
<p style="margin:0 0 16px;">Aucun trajet n'a été enregistré pour votre <strong>${esc(vehicle)}</strong> (campagne ${esc(v.brand)}) depuis <strong>${v.workingDays} jours ouvrés</strong>.</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 20px;background:${C.concrete};border-radius:4px;"><tr><td style="padding:16px;font-size:15px;">
Vous roulez mais rien ne s'enregistre ? Ouvrez l'écran chauffeur et appuyez sur <strong>Démarrer</strong> au départ de chaque trajet. Le véhicule est immobilisé (panne, congé) ? Répondez simplement à cet e-mail.
</td></tr></table>
<p style="margin:0;">${button(`${SITE_URL}/conduite`, "Ouvrir l'écran chauffeur")}</p>`,
    footer: "Rappel automatique Ads Auto, envoyé une seule fois.",
  });
  const mail: OutgoingEmail = {
    to: v.providerEmail!,
    subject: `Pas de trajet depuis ${v.workingDays} jours : tout va bien ?`,
    html,
    text: `Aucun trajet enregistré pour ${vehicle} (campagne ${v.brand}) depuis ${v.workingDays} jours ouvrés. Ouvrez ${SITE_URL}/conduite et appuyez sur Démarrer au départ de chaque trajet.`,
    category: "inactivity-reminder",
  };
  return v.isTest ? { ...mail, subject: `[Test] ${mail.subject}` } : mail;
}

/** Cron du matin : rappel au propriétaire après 2 jours ouvrés sans trajet, une seule fois par période de silence. */
export async function sendInactivityReminders(today = todayBrussels()) {
  const db = await getDb();
  const silent = (await listSilentVehicles(today)).filter((v) => v.providerEmail && (!v.reminderAt || (v.lastSeenAt && v.reminderAt < v.lastSeenAt)));
  let sent = 0;
  for (const v of silent) {
    // Réservation avant l'envoi : deux crons simultanés n'envoient qu'un e-mail.
    const claimed = await db
      .update(s.campaignVehicles)
      .set({ inactivityReminderAt: new Date() })
      .where(
        and(
          // Réservation sur tous les liens du véhicule : un seul rappel par véhicule et par période de silence.
          eq(s.campaignVehicles.vehicleId, v.vehicleId),
          v.reminderAt ? or(isNull(s.campaignVehicles.inactivityReminderAt), lt(s.campaignVehicles.inactivityReminderAt, v.lastSeenAt ?? new Date(0))) : isNull(s.campaignVehicles.inactivityReminderAt),
        ),
      )
      .returning({ id: s.campaignVehicles.vehicleId });
    if (!claimed.length) continue;
    await sendEmail(inactivityEmail(v));
    sent++;
  }
  return { silent: silent.length, sent };
}
