import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb, schema as s } from "@/lib/db";
import { ingestPositions, type GpsPoint } from "@/lib/gps";

export const dynamic = "force-dynamic";

function parsePoints(body: unknown): GpsPoint[] | null {
  const raw = (body as { positions?: unknown })?.positions ?? body;
  const arr = Array.isArray(raw) ? raw : [raw];
  if (arr.length === 0 || arr.length > 500) return null;
  const out: GpsPoint[] = [];
  for (const p of arr as Record<string, unknown>[]) {
    const lat = Number(p?.lat);
    const lng = Number(p?.lng);
    const recordedAt = p?.recordedAt ? new Date(String(p.recordedAt)) : new Date();
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180 || Number.isNaN(recordedAt.getTime())) return null;
    const speed = p?.speedKmh == null ? null : Number(p.speedKmh);
    out.push({ lat, lng, speedKmh: Number.isFinite(speed) ? speed : null, recordedAt });
  }
  return out;
}

/**
 * Réception directe des positions d'un boîtier (format JSON Ads Auto).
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

  const result = await ingestPositions(vehicle.id, points);
  return NextResponse.json({ ok: true, ...result });
}
