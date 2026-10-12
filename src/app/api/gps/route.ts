import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { and, desc, eq, gte, isNull, lte, sql } from "drizzle-orm";
import { getDb, schema as s } from "@/lib/db";
import { getProviderView } from "@/lib/data";
import { mondayOf, todayBrussels } from "@/lib/format";
import { sendEmail } from "@/lib/email/send";
import { objectiveReachedEmail } from "@/lib/email/templates";

export const dynamic = "force-dynamic";

type Point = { lat: number; lng: number; speedKmh: number | null; recordedAt: Date };

function haversineKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const R = 6371;
  const toRad = (x: number) => (x * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

function parsePoints(body: unknown): Point[] | null {
  const raw = (body as { positions?: unknown })?.positions ?? body;
  const arr = Array.isArray(raw) ? raw : [raw];
  if (arr.length === 0 || arr.length > 500) return null;
  const now = Date.now();
  const out: Point[] = [];
  for (const p of arr as Record<string, unknown>[]) {
    const lat = Number(p?.lat);
    const lng = Number(p?.lng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
    const t = p?.recordedAt ? new Date(String(p.recordedAt)) : new Date();
    if (Number.isNaN(t.getTime()) || t.getTime() > now + 5 * 60_000 || t.getTime() < now - 7 * 86_400_000) return null;
    const speed = p?.speedKmh == null ? null : Number(p.speedKmh);
    out.push({ lat, lng, speedKmh: Number.isFinite(speed) ? speed : null, recordedAt: t });
  }
  return out.sort((a, b) => a.recordedAt.getTime() - b.recordedAt.getTime());
}

/**
 * Réception des positions d'un boîtier GPS.
 *   POST /api/gps   Authorization: Bearer <clé du boîtier>
 *   { "positions": [{ "lat": 50.84, "lng": 4.35, "speedKmh": 32, "recordedAt": "2026-10-12T08:15:00Z" }] }
 */
export async function POST(req: Request) {
  const key = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!key.startsWith("gps_")) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const db = await getDb();
  const hash = createHash("sha256").update(key).digest("hex");
  const vehicle = await db.query.vehicles.findFirst({ where: eq(s.vehicles.gpsDeviceKeyHash, hash) });
  if (!vehicle) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid json" }, { status: 400 });
  }
  const points = parsePoints(body);
  if (!points) return NextResponse.json({ error: "invalid positions" }, { status: 422 });

  // Kilomètres et minutes de conduite par jour (Bruxelles), en partant de la dernière position connue.
  const [prev] = await db.select().from(s.gpsPositions).where(eq(s.gpsPositions.vehicleId, vehicle.id)).orderBy(desc(s.gpsPositions.recordedAt)).limit(1);
  // Positions déjà reçues (renvoi du boîtier) ou plus anciennes que la dernière connue : ignorées.
  const fresh = prev ? points.filter((p) => p.recordedAt > prev.recordedAt) : points;
  if (fresh.length === 0) return NextResponse.json({ ok: true, stored: 0, km: {}, reached: [] });
  const perDay = new Map<string, { km: number; minutes: number }>();
  let last: Point | null = prev ? { lat: prev.lat, lng: prev.lng, speedKmh: prev.speedKmh, recordedAt: prev.recordedAt } : null;
  for (const p of fresh) {
    if (last) {
      const gapMin = (p.recordedAt.getTime() - last.recordedAt.getTime()) / 60_000;
      const km = haversineKm(last, p);
      // On ignore les sauts aberrants (> 150 km/h de moyenne) et les longues coupures.
      if (gapMin <= 30 && km / (gapMin / 60) <= 150) {
        const day = todayBrussels(p.recordedAt);
        const acc = perDay.get(day) ?? { km: 0, minutes: 0 };
        acc.km += km;
        if (km > 0.05) acc.minutes += gapMin;
        perDay.set(day, acc);
      }
    }
    last = p;
  }

  await db.transaction(async (tx) => {
    await tx.insert(s.gpsPositions).values(fresh.map((p) => ({ vehicleId: vehicle.id, ...p })));
    for (const [day, acc] of perDay) {
      await tx
        .insert(s.dailyStats)
        .values({ vehicleId: vehicle.id, day, km: acc.km, minutesDriving: Math.round(acc.minutes) })
        .onConflictDoUpdate({
          target: [s.dailyStats.vehicleId, s.dailyStats.day],
          set: { km: sql`${s.dailyStats.km} + ${acc.km}`, minutesDriving: sql`${s.dailyStats.minutesDriving} + ${Math.round(acc.minutes)}` },
        });
    }
    await tx.update(s.vehicles).set({ gpsOnline: true, lastSeenAt: last!.recordedAt }).where(eq(s.vehicles.id, vehicle.id));
  });

  const reached = await updateKmObjectives(vehicle.id);
  return NextResponse.json({ ok: true, stored: fresh.length, km: Object.fromEntries([...perDay].map(([d, a]) => [d, Math.round(a.km * 10) / 10])), reached });
}

/** Objectifs « km » : avancement recalculé depuis les statistiques ; e-mail au prestataire quand un objectif passe au vert. */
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
      // Marque « notifié » une seule fois, même si plusieurs envois arrivent en même temps.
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
