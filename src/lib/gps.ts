import "server-only";
import { and, desc, eq, gte, isNull, lte, sql } from "drizzle-orm";
import { getDb, schema as s } from "./db";
import { getProviderView } from "./data";
import { mondayOf, todayBrussels } from "./format";
import { sendEmail } from "./email/send";
import { objectiveReachedEmail } from "./email/templates";

/**
 * Réception commune des positions GPS, quelle que soit la source :
 * boîtier (API /api/gps), application Traccar Client (/api/traccar/osmand) ou serveur Traccar (/api/traccar/forward).
 */

export type GpsPoint = { lat: number; lng: number; speedKmh: number | null; recordedAt: Date };

export function haversineKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const R = 6371;
  const toRad = (x: number) => (x * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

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
  const points = input.filter(validPoint).sort((a, b) => a.recordedAt.getTime() - b.recordedAt.getTime());

  // Positions déjà reçues (renvoi) ou plus anciennes que la dernière connue : ignorées.
  const [prev] = await db.select().from(s.gpsPositions).where(eq(s.gpsPositions.vehicleId, vehicleId)).orderBy(desc(s.gpsPositions.recordedAt)).limit(1);
  const fresh = prev ? points.filter((p) => p.recordedAt > prev.recordedAt) : points;
  if (fresh.length === 0) return { stored: 0, km: {} as Record<string, number>, reached: [] as string[] };

  const perDay = new Map<string, { km: number; minutes: number }>();
  let last: GpsPoint | null = prev ? { lat: prev.lat, lng: prev.lng, speedKmh: prev.speedKmh, recordedAt: prev.recordedAt } : null;
  for (const p of fresh) {
    if (last) {
      const gapMin = (p.recordedAt.getTime() - last.recordedAt.getTime()) / 60_000;
      const km = haversineKm(last, p);
      // Sauts aberrants (> 150 km/h de moyenne) et longues coupures ignorés ; bruit GPS < 30 m ignoré.
      if (gapMin > 0 && gapMin <= 30 && km / (gapMin / 60) <= 150 && km >= 0.03) {
        const day = todayBrussels(p.recordedAt);
        const acc = perDay.get(day) ?? { km: 0, minutes: 0 };
        acc.km += km;
        acc.minutes += gapMin;
        perDay.set(day, acc);
      }
    }
    last = p;
  }

  await db.transaction(async (tx) => {
    for (let i = 0; i < fresh.length; i += 500) {
      await tx.insert(s.gpsPositions).values(fresh.slice(i, i + 500).map((p) => ({ vehicleId, ...p })));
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

  const reached = await updateKmObjectives(vehicleId);
  return { stored: fresh.length, km: Object.fromEntries([...perDay].map(([d, a]) => [d, Math.round(a.km * 10) / 10])), reached };
}

/** Objectifs « km » : avancement recalculé ; e-mail au prestataire quand un objectif passe au vert (une seule fois). */
async function updateKmObjectives(vehicleId: string) {
  const db = await getDb();
  const today = todayBrussels();
  const monday = mondayOf(today);
  const objs = await db
    .select({ o: s.objectives })
    .from(s.objectives)
    .innerJoin(s.campaigns, and(eq(s.campaigns.id, s.objectives.campaignId), eq(s.campaigns.status, "active")))
    .where(and(eq(s.objectives.vehicleId, vehicleId), eq(s.objectives.type, "km")));
  const reachedLabels: string[] = [];

  for (const { o } of objs) {
    const from = o.period === "jour" ? today : monday;
    const [{ km }] = await db
      .select({ km: sql<number>`coalesce(sum(${s.dailyStats.km}), 0)` })
      .from(s.dailyStats)
      .where(and(eq(s.dailyStats.vehicleId, vehicleId), gte(s.dailyStats.day, from), lte(s.dailyStats.day, today)));
    const done = Math.floor(Number(km));
    const isReached = done >= o.target;
    await db
      .insert(s.objectiveProgress)
      .values({ objectiveId: o.id, periodStart: from, done, reachedAt: isReached ? new Date() : null })
      .onConflictDoUpdate({
        target: [s.objectiveProgress.objectiveId, s.objectiveProgress.periodStart],
        set: { done, reachedAt: isReached ? sql`coalesce(${s.objectiveProgress.reachedAt}, now())` : null },
      });

    if (isReached) {
      const claimed = await db
        .update(s.objectiveProgress)
        .set({ notifiedAt: new Date() })
        .where(and(eq(s.objectiveProgress.objectiveId, o.id), eq(s.objectiveProgress.periodStart, from), isNull(s.objectiveProgress.notifiedAt)))
        .returning();
      if (claimed.length) {
        reachedLabels.push(o.label);
        const v = await db.query.vehicles.findFirst({ where: eq(s.vehicles.id, vehicleId) });
        const p = v?.providerId ? await getProviderView(v.providerId) : null;
        if (p) await sendEmail(objectiveReachedEmail(p, { id: o.id, type: o.type, label: o.label, vehicleId: v!.code, target: o.target, done, unit: o.unit }));
      }
    }
  }
  return reachedLabels;
}
