import "server-only";
import { and, asc, desc, eq, gte, inArray, isNotNull, isNull, lt, lte, ne, sql } from "drizzle-orm";
import { getDb, schema as s } from "./db";
import { getProviderView } from "./data";
import { mondayOf, todayBrussels } from "./format";
import { sendEmail } from "./email/send";
import { asTest, objectiveReachedEmail, testRecipientView } from "./email/templates";
import { TRIP_WINDOW_H, detectZoneEvents, type Pt } from "./zones";
import { countedStepKm, haversineKm } from "./trip-math";

export { haversineKm };

/**
 * Réception commune des positions GPS, quelle que soit la source :
 * boîtier (API /api/gps), application Traccar Client (/api/traccar/osmand) ou serveur Traccar (/api/traccar/forward).
 */

/**
 * segmentStart : premier point d'un segment de trajet (reprise après un arrêt, suivi interrompu) :
 * la distance depuis le point précédent n'est pas comptée comme mesurée (elle est estimée à part, cf. trips.ts).
 */
export type GpsPoint = { lat: number; lng: number; speedKmh: number | null; recordedAt: Date; segmentStart?: boolean };

/** Distance mesurée comptée pour chaque point enregistré (0 pour le premier d'un segment ou un pas ignoré). */
export type StepKm = { at: Date; km: number };

/** Valide un point : coordonnées plausibles, horodatage ni futur (> 5 min) ni trop ancien (> 7 jours). */
export function validPoint(p: { lat: number; lng: number; recordedAt: Date }) {
  const now = Date.now();
  const t = p.recordedAt.getTime();
  return (
    Number.isFinite(p.lat) &&
    Number.isFinite(p.lng) &&
    Math.abs(p.lat) <= 90 &&
    Math.abs(p.lng) <= 180 &&
    !(p.lat === 0 && p.lng === 0) &&
    Number.isFinite(t) &&
    t <= now + 5 * 60_000 &&
    t >= now - 7 * 86_400_000
  );
}

export async function ingestPositions(vehicleId: string, input: GpsPoint[]) {
  const db = await getDb();
  // Horloge d'appareil en avance (jusqu'à 5 min, cf. validPoint) : le point est ramené à maintenant, sinon il
  // deviendrait la « dernière position » et bloquerait les points suivants du véhicule.
  const nowMs = Date.now();
  const points = input
    .filter(validPoint)
    .map((p) => (p.recordedAt.getTime() > nowMs ? { ...p, recordedAt: new Date(nowMs) } : p))
    .sort((a, b) => a.recordedAt.getTime() - b.recordedAt.getTime());

  // RGPD (minimisation, cf. /confidentialite) : des positions ne sont gardées que pour un véhicule engagé
  // dans une campagne active, et pas encore défloqué. Sinon, on note seulement que
  // l'appareil répond (utile pour vérifier l'installation), sans enregistrer où il se trouve.
  const [engaged] = await db
    .select({ id: s.campaignVehicles.vehicleId })
    .from(s.campaignVehicles)
    .innerJoin(s.campaigns, eq(s.campaigns.id, s.campaignVehicles.campaignId))
    // Campagne active seulement : pendant la préparation (flocage pas encore posé), aucun km n'est enregistré.
    .where(and(eq(s.campaignVehicles.vehicleId, vehicleId), eq(s.campaigns.status, "active"), ne(s.campaignVehicles.wrapStatus, "retire")))
    .limit(1);
  if (!engaged) {
    const latest = points.at(-1);
    if (latest) await db.update(s.vehicles).set({ gpsOnline: true, lastSeenAt: latest.recordedAt }).where(eq(s.vehicles.id, vehicleId));
    return { stored: 0, km: {} as Record<string, number>, reached: [] as string[], steps: [] as StepKm[], ignored: "hors campagne" as const };
  }

  // Positions déjà reçues (renvoi) ou plus anciennes que la dernière connue : ignorées.
  const [prev] = await db.select().from(s.gpsPositions).where(eq(s.gpsPositions.vehicleId, vehicleId)).orderBy(desc(s.gpsPositions.recordedAt)).limit(1);
  const fresh = prev ? points.filter((p) => p.recordedAt > prev.recordedAt) : points;
  if (fresh.length === 0) return { stored: 0, km: {} as Record<string, number>, reached: [] as string[], steps: [] as StepKm[] };

  const perDay = new Map<string, { km: number; minutes: number }>();
  const steps: StepKm[] = [];
  let last: GpsPoint | null = prev ? { lat: prev.lat, lng: prev.lng, speedKmh: prev.speedKmh, recordedAt: prev.recordedAt } : null;
  for (const p of fresh) {
    // Sauts aberrants (> 150 km/h de moyenne) et longues coupures ignorés ; bruit GPS < 30 m ignoré (règle partagée : trip-math.ts).
    // Début de segment (reprise après un arrêt, suivi interrompu) : pas de distance mesurée depuis le point précédent.
    const km = last && !p.segmentStart ? countedStepKm(last, p) : 0;
    if (km > 0) {
      const gapMin = (p.recordedAt.getTime() - last!.recordedAt.getTime()) / 60_000;
      const day = todayBrussels(p.recordedAt);
      const acc = perDay.get(day) ?? { km: 0, minutes: 0 };
      acc.km += km;
      acc.minutes += gapMin;
      perDay.set(day, acc);
    }
    steps.push({ at: p.recordedAt, km });
    last = p;
  }

  await db.transaction(async (tx) => {
    for (let i = 0; i < fresh.length; i += 500) {
      await tx.insert(s.gpsPositions).values(fresh.slice(i, i + 500).map((p) => ({ vehicleId, lat: p.lat, lng: p.lng, speedKmh: p.speedKmh, recordedAt: p.recordedAt })));
    }
    for (const [day, acc] of perDay) {
      await tx
        .insert(s.dailyStats)
        .values({ vehicleId, day, km: acc.km, minutesDriving: Math.round(acc.minutes) })
        .onConflictDoUpdate({
          target: [s.dailyStats.vehicleId, s.dailyStats.day],
          set: { km: sql`${s.dailyStats.km} + ${acc.km}`, minutesDriving: sql`${s.dailyStats.minutesDriving} + ${Math.round(acc.minutes)}` },
        });
    }
    await tx.update(s.vehicles).set({ gpsOnline: true, lastSeenAt: last!.recordedAt }).where(eq(s.vehicles.id, vehicleId));
  });

  const reached = [...(await updateKmObjectives(vehicleId)), ...(await updateZoneObjectives(vehicleId, prev ?? null, fresh))];
  return { stored: fresh.length, km: Object.fromEntries([...perDay].map(([d, a]) => [d, Math.round(a.km * 10) / 10])), reached, steps };
}

/** Objectifs « km » : avancement recalculé ; e-mail au prestataire quand un objectif passe au vert (une seule fois). */
async function updateKmObjectives(vehicleId: string) {
  const db = await getDb();
  const today = todayBrussels();
  const monday = mondayOf(today);
  const objs = await db
    .select({ o: s.objectives, startDate: s.campaigns.startDate })
    .from(s.objectives)
    .innerJoin(s.campaigns, and(eq(s.campaigns.id, s.objectives.campaignId), eq(s.campaigns.status, "active")))
    .where(and(eq(s.objectives.vehicleId, vehicleId), eq(s.objectives.type, "km")));
  const reachedLabels: string[] = [];

  for (const { o, startDate } of objs) {
    const from = o.period === "jour" ? today : monday;
    // Seuls les km de la campagne comptent : depuis son démarrage (startDate = jour du passage en « active » ;
    // ce jour-là, seules les positions reçues après le démarrage existent, car rien n'est gardé en préparation).
    const countFrom = startDate > from ? startDate : from;
    const [{ km }] = await db
      .select({ km: sql<number>`coalesce(sum(${s.dailyStats.km}), 0)` })
      .from(s.dailyStats)
      .where(and(eq(s.dailyStats.vehicleId, vehicleId), gte(s.dailyStats.day, countFrom), lte(s.dailyStats.day, today)));
    const done = Math.floor(Number(km));
    const isReached = done >= o.target;
    await db
      .insert(s.objectiveProgress)
      .values({ objectiveId: o.id, periodStart: from, done, reachedAt: isReached ? new Date() : null })
      .onConflictDoUpdate({
        target: [s.objectiveProgress.objectiveId, s.objectiveProgress.periodStart],
        set: { done, reachedAt: isReached ? sql`coalesce(${s.objectiveProgress.reachedAt}, now())` : null },
      });

    if (isReached && (await notifyReachedOnce(o, from, done, vehicleId))) reachedLabels.push(o.label);
  }
  return reachedLabels;
}

type ObjectiveRow = typeof s.objectives.$inferSelect;

/** Objectif atteint : e-mail au prestataire, une seule fois par période. */
async function notifyReachedOnce(o: ObjectiveRow, periodStart: string, done: number, vehicleId: string) {
  const db = await getDb();
  const claimed = await db
    .update(s.objectiveProgress)
    .set({ notifiedAt: new Date() })
    .where(and(eq(s.objectiveProgress.objectiveId, o.id), eq(s.objectiveProgress.periodStart, periodStart), isNull(s.objectiveProgress.notifiedAt)))
    .returning();
  if (!claimed.length) return false;
  const v = await db.query.vehicles.findFirst({ where: eq(s.vehicles.id, vehicleId) });
  const camp = await db.query.campaigns.findFirst({ where: eq(s.campaigns.id, o.campaignId), columns: { isTest: true, reportRecipients: true } });
  const p = v?.providerId ? await getProviderView(v.providerId) : null;
  const obj = { id: o.id, type: o.type, label: o.label, vehicleId: v?.code ?? "", target: o.target, done, unit: o.unit };
  if (p) {
    await sendEmail(asTest(objectiveReachedEmail(p, obj), camp?.isTest));
  } else if (camp?.isTest && camp.reportRecipients.length) {
    // Véhicule de test sans compte propriétaire : l'e-mail part aux destinataires de la campagne de test (l'admin).
    const mail = objectiveReachedEmail(testRecipientView(camp.reportRecipients[0]!, obj), obj);
    await sendEmail(asTest({ ...mail, to: camp.reportRecipients }, true));
  }
  return true;
}

/**
 * Objectifs géographiques (passages, stationnement, trajet A → B) : événements détectés
 * sur les nouvelles positions (avec les positions précédentes comme contexte), cumulés par période.
 */
async function updateZoneObjectives(vehicleId: string, prev: { lat: number; lng: number; speedKmh: number | null; recordedAt: Date } | null, fresh: GpsPoint[]) {
  const db = await getDb();
  const objs = await db
    .select({ o: s.objectives })
    .from(s.objectives)
    .innerJoin(s.campaigns, and(eq(s.campaigns.id, s.objectives.campaignId), eq(s.campaigns.status, "active")))
    .where(and(eq(s.objectives.vehicleId, vehicleId), inArray(s.objectives.type, ["passages", "stationnement", "trajet"]), isNotNull(s.objectives.zone)));
  // (Objectifs de zone : seuls les événements des nouvelles positions comptent, déjà postérieurs au démarrage.)
  if (!objs.length || !fresh.length) return [];

  const countFrom = fresh[0]!.recordedAt;
  const short: Pt[] = [...(prev ? [prev] : []), ...fresh];
  // Trajets : il faut savoir si le véhicule est passé par A dans les heures précédentes.
  const needsHistory = objs.some(({ o }) => o.type === "trajet");
  const long: Pt[] = needsHistory
    ? await db
        .select({ lat: s.gpsPositions.lat, lng: s.gpsPositions.lng, speedKmh: s.gpsPositions.speedKmh, recordedAt: s.gpsPositions.recordedAt })
        .from(s.gpsPositions)
        .where(and(eq(s.gpsPositions.vehicleId, vehicleId), gte(s.gpsPositions.recordedAt, new Date(countFrom.getTime() - TRIP_WINDOW_H * 3_600_000)), lte(s.gpsPositions.recordedAt, fresh.at(-1)!.recordedAt)))
        .orderBy(asc(s.gpsPositions.recordedAt))
        .limit(10_000)
    : [];

  const reachedLabels: string[] = [];
  for (const { o } of objs) {
    const type = o.type as "passages" | "stationnement" | "trajet";
    const events = detectZoneEvents(type, o.zone!, o.zoneTo ?? null, type === "trajet" ? long : short, countFrom);
    if (!events.length) continue;
    const perPeriod = new Map<string, number>();
    for (const e of events) {
      const day = todayBrussels(e.at);
      const key = o.period === "jour" ? day : mondayOf(day);
      perPeriod.set(key, (perPeriod.get(key) ?? 0) + e.value);
    }
    for (const [periodStart, inc] of perPeriod) {
      const [row] = await db
        .insert(s.objectiveProgress)
        .values({ objectiveId: o.id, periodStart, acc: inc, done: Math.floor(inc) })
        .onConflictDoUpdate({
          target: [s.objectiveProgress.objectiveId, s.objectiveProgress.periodStart],
          set: { acc: sql`${s.objectiveProgress.acc} + ${inc}`, done: sql`floor(${s.objectiveProgress.acc} + ${inc})::int` },
        })
        .returning();
      if (row && row.done >= o.target) {
        if (!row.reachedAt) {
          await db
            .update(s.objectiveProgress)
            .set({ reachedAt: new Date() })
            .where(and(eq(s.objectiveProgress.objectiveId, o.id), eq(s.objectiveProgress.periodStart, periodStart), isNull(s.objectiveProgress.reachedAt)));
        }
        if (await notifyReachedOnce(o, periodStart, row.done, vehicleId)) reachedLabels.push(o.label);
      }
    }
  }
  return reachedLabels;
}

/**
 * Durée de conservation des positions détaillées (politique de confidentialité : 13 mois maximum).
 * Les statistiques agrégées (km par jour) restent pour les rapports. Appelée chaque matin par le cron.
 */
export const GPS_RETENTION_DAYS = Math.min(395, Math.max(30, Number(process.env.GPS_RETENTION_DAYS ?? 395) || 395));

export async function purgeOldPositions(now = new Date()) {
  const db = await getDb();
  const cutoff = new Date(now.getTime() - GPS_RETENTION_DAYS * 86_400_000);
  const deleted = await db.delete(s.gpsPositions).where(lt(s.gpsPositions.recordedAt, cutoff)).returning({ id: s.gpsPositions.id });
  return { deleted: deleted.length, before: cutoff.toISOString() };
}
