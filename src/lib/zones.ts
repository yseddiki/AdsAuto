/**
 * Objectifs géographiques détectés à partir des positions GPS :
 * - passages : entrées dans une zone (cercle) ;
 * - stationnement : minutes à l'arrêt (< 5 km/h) dans une zone ;
 * - trajet A → B : arrivée dans la zone B après être passé par la zone A.
 * Fonctions pures (sans base de données) : testables isolément.
 */

export type Zone = { name: string; center: [number, number]; radiusM: number };
export type Pt = { lat: number; lng: number; speedKmh: number | null; recordedAt: Date };
export type ZoneObjectiveType = "passages" | "stationnement" | "trajet";

/** Une arrivée dans la zone est comptée une seule fois : il faut ressortir franchement (marge) pour qu'une nouvelle entrée compte. */
const exitMargin = (z: Zone) => Math.max(50, z.radiusM * 0.2);
/** Arrêt : vitesse sous ce seuil. */
const STOP_KMH = 5;
/** Écart maximal entre deux positions pour compter le temps passé (au-delà : coupure du suivi). */
const MAX_GAP_MIN = 15;
/** Un trajet A → B doit se faire en moins de… */
export const TRIP_WINDOW_H = 4;

export function distanceM(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const R = 6_371_000;
  const toRad = (x: number) => (x * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

const toCenter = (z: Zone) => ({ lat: z.center[0], lng: z.center[1] });
export const inZone = (z: Zone, p: { lat: number; lng: number }) => distanceM(toCenter(z), p) <= z.radiusM;
const outOfZone = (z: Zone, p: { lat: number; lng: number }) => distanceM(toCenter(z), p) > z.radiusM + exitMargin(z);

export function isValidZone(z: unknown): z is Zone {
  const v = z as Zone;
  return (
    !!v &&
    typeof v.name === "string" &&
    Array.isArray(v.center) &&
    v.center.length === 2 &&
    v.center.every((n) => Number.isFinite(n)) &&
    Math.abs(v.center[0]) <= 90 &&
    Math.abs(v.center[1]) <= 180 &&
    Number.isFinite(v.radiusM) &&
    v.radiusM >= 30 &&
    v.radiusM <= 20_000
  );
}

/**
 * Événements détectés sur une suite de positions triées.
 * Seuls les événements survenus à partir de `countFrom` sont renvoyés (les points antérieurs servent de contexte).
 * Chaque événement : { at, value } — value = 1 (passage, trajet) ou minutes (stationnement).
 */
export function detectZoneEvents(type: ZoneObjectiveType, zone: Zone, zoneTo: Zone | null, seq: Pt[], countFrom: Date): { at: Date; value: number }[] {
  const events: { at: Date; value: number }[] = [];
  if (seq.length < 2) return events;
  const counted = (p: Pt) => p.recordedAt >= countFrom;

  if (type === "passages") {
    let inside = inZone(zone, seq[0]!);
    for (const p of seq.slice(1)) {
      if (!inside && inZone(zone, p)) {
        inside = true;
        if (counted(p)) events.push({ at: p.recordedAt, value: 1 });
      } else if (inside && outOfZone(zone, p)) {
        inside = false;
      }
    }
    return events;
  }

  if (type === "stationnement") {
    for (let i = 1; i < seq.length; i++) {
      const a = seq[i - 1]!;
      const b = seq[i]!;
      if (!counted(b)) continue;
      const gapMin = (b.recordedAt.getTime() - a.recordedAt.getTime()) / 60_000;
      if (gapMin <= 0 || gapMin > MAX_GAP_MIN) continue;
      const moved = distanceM(a, b) / 1000 / (gapMin / 60);
      const slow = (b.speedKmh ?? moved) < STOP_KMH && moved < STOP_KMH;
      if (slow && inZone(zone, a) && inZone(zone, b)) events.push({ at: b.recordedAt, value: gapMin });
    }
    return events;
  }

  // Trajet A → B
  if (!zoneTo) return events;
  const windowMs = TRIP_WINDOW_H * 3_600_000;
  let lastInA: Date | null = inZone(zone, seq[0]!) ? seq[0]!.recordedAt : null;
  let inB = inZone(zoneTo, seq[0]!);
  for (const p of seq.slice(1)) {
    if (inZone(zone, p)) lastInA = p.recordedAt;
    if (!inB && inZone(zoneTo, p)) {
      inB = true;
      if (lastInA && p.recordedAt.getTime() - lastInA.getTime() <= windowMs && counted(p)) {
        events.push({ at: p.recordedAt, value: 1 });
      }
      lastInA = null; // il faut repasser par A pour un nouveau trajet
    } else if (inB && outOfZone(zoneTo, p)) {
      inB = false;
    }
  }
  return events;
}
