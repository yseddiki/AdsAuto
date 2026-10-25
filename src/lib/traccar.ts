import type { GpsPoint } from "./gps";

/**
 * Lecture des formats Traccar.
 *
 * Application Traccar Client (protocole OsmAnd) — deux variantes selon la version de l'app :
 *  - paramètres d'URL : ?id=…&lat=…&lon=…&timestamp=…&speed=… (vitesse en nœuds, timestamp en secondes Unix ou ISO)
 *  - corps JSON : { "device_id": "…", "location": { "timestamp": "ISO", "coords": { "latitude", "longitude", "speed" (m/s) } } }
 *    (« location » peut aussi être un tableau de positions)
 *
 * Serveur Traccar (forward.type = json) : { "position": { latitude, longitude, speed (nœuds), fixTime }, "device": { uniqueId } }
 */

const KNOT_KMH = 1.852;
const MS_KMH = 3.6;

function parseTime(v: unknown): Date {
  if (v == null || v === "") return new Date();
  const n = Number(v);
  if (Number.isFinite(n)) return new Date(n > 1e12 ? n : n * 1000);
  return new Date(String(v));
}

function num(v: unknown): number {
  return v == null || v === "" ? NaN : Number(v);
}

export function parseOsmand(url: URL, body: unknown): { deviceId: string | null; points: GpsPoint[] } {
  const q = url.searchParams;
  const b = (body && typeof body === "object" ? body : {}) as Record<string, unknown>;
  const deviceId = (q.get("id") ?? q.get("deviceid") ?? (b.device_id as string | undefined) ?? (b.id as string | undefined) ?? null)?.toString().trim() || null;

  // Variante JSON (Traccar Client récent)
  const loc = b.location;
  if (loc) {
    const list = Array.isArray(loc) ? loc : [loc];
    const points = list.map((l: Record<string, unknown>) => {
      const c = (l?.coords ?? {}) as Record<string, unknown>;
      const speed = num(c.speed);
      return {
        lat: num(c.latitude),
        lng: num(c.longitude),
        speedKmh: Number.isFinite(speed) && speed >= 0 ? Math.round(speed * MS_KMH * 10) / 10 : null,
        recordedAt: parseTime(l?.timestamp),
      };
    });
    return { deviceId, points };
  }

  // Variante paramètres (d'URL ou de formulaire)
  const get = (k: string) => q.get(k) ?? (b[k] as string | undefined) ?? null;
  const speed = num(get("speed"));
  return {
    deviceId,
    points: [
      {
        lat: num(get("lat")),
        lng: num(get("lon")),
        speedKmh: Number.isFinite(speed) && speed >= 0 ? Math.round(speed * KNOT_KMH * 10) / 10 : null,
        recordedAt: parseTime(get("timestamp")),
      },
    ],
  };
}

export function parseForward(body: unknown): { uniqueId: string | null; points: GpsPoint[] } {
  const b = (body ?? {}) as { position?: Record<string, unknown>; device?: Record<string, unknown> };
  const p = b.position ?? {};
  const uniqueId = (b.device?.uniqueId as string | undefined)?.toString().trim() || null;
  if (p.valid === false) return { uniqueId, points: [] };
  const speed = num(p.speed);
  return {
    uniqueId,
    points: [
      {
        lat: num(p.latitude),
        lng: num(p.longitude),
        speedKmh: Number.isFinite(speed) ? Math.round(speed * KNOT_KMH * 10) / 10 : null,
        recordedAt: parseTime(p.fixTime ?? p.deviceTime ?? p.serverTime),
      },
    ],
  };
}
