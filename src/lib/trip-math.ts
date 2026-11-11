/**
 * Règles de calcul des kilomètres, partagées par le serveur (src/lib/gps.ts, src/lib/trips.ts)
 * et l'écran chauffeur (navigateur) : les km affichés en direct sont ceux que le serveur comptera.
 * Aucun import serveur ici.
 */

export type Pt = { lat: number; lng: number; recordedAt: Date };

export function haversineKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const R = 6371;
  const toRad = (x: number) => (x * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** Pas compté : bruit GPS sous 30 m, plus de 150 km/h de moyenne, ou plus de 30 min d'écart. */
export const MIN_STEP_KM = 0.03;
export const MAX_SPEED_KMH = 150;
export const MAX_STEP_GAP_MIN = 30;

/** Distance comptée entre deux points consécutifs (0 si le pas est ignoré). Même règle que ingestPositions. */
export function countedStepKm(last: Pt, p: Pt) {
  const gapMin = (p.recordedAt.getTime() - last.recordedAt.getTime()) / 60_000;
  const km = haversineKm(last, p);
  return gapMin > 0 && gapMin <= MAX_STEP_GAP_MIN && km / (gapMin / 60) <= MAX_SPEED_KMH && km >= MIN_STEP_KM ? km : 0;
}

/* Écran chauffeur */

/** Points dont la précision annoncée dépasse 50 m : ignorés. */
export const MAX_ACCURACY_M = 50;
/** Un point n'est envoyé que s'il est à au moins 35 m du dernier envoyé (le serveur ignore les pas < 30 m). */
export const SEND_MIN_STEP_KM = 0.035;
/** Sans nouveau point depuis 30 s, on renvoie la dernière position (le serveur sait que le suivi continue). */
export const HEARTBEAT_S = 30;
/** Au-delà de 3 min sans point pendant la conduite : suivi interrompu. */
export const GAP_S = 180;
/** Retour de l'arrière-plan : coupure reconnue si le dernier point a plus de 45 s. */
export const GAP_FLAG_MIN_S = 45;
/** Distance minimale pour estimer des km sur une coupure (en dessous : le véhicule n'a pas bougé). */
export const GAP_MIN_KM = 0.2;
/** Coefficient routier prudent appliqué à la distance à vol d'oiseau d'une coupure. */
export const ROAD_FACTOR = 1.3;
/** Trajet oublié ouvert : clôturé après 12 h sans position, fin au dernier point. */
export const STALE_TRIP_H = 12;

/** km estimés pour une coupure (0 si le véhicule n'a pas vraiment bougé ou si le saut est aberrant). */
export function estimatedGapKm(from: Pt, to: Pt) {
  const d = haversineKm(from, to);
  const h = Math.max(1 / 60, (to.recordedAt.getTime() - from.recordedAt.getTime()) / 3_600_000);
  if (d < GAP_MIN_KM || d / h > 200) return 0;
  return d * ROAD_FACTOR;
}

/** « 1 h 05 », « 12 min », « 40 s » */
export function formatDuration(seconds: number) {
  const s = Math.max(0, Math.round(seconds));
  if (s < 60) return `${s} s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m} min`;
  return `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, "0")}`;
}

/** Chrono « 1:05:09 » */
export function formatClock(seconds: number) {
  const s = Math.max(0, Math.floor(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return `${h}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
}

export const kmFmt = (km: number) => (Math.round(km * 10) / 10).toLocaleString("fr-BE", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

/* Garde-fous serveur */

/** Démarrer accepte l'heure du téléphone jusqu'à 5 min en arrière, pas plus (km bornés par le temps réel). */
export const START_BACKDATE_MIN = 5;
/** Au-delà de 200 km/h implicites entre deux points consécutifs, le point est rejeté. */
export const MAX_PLAUSIBLE_KMH = 200;
/** Horloge du téléphone en avance : au-delà de 30 s, les points sont recalés sur l'heure du serveur. */
export const MAX_FUTURE_S = 30;

/** Chrono compact pour l'écran : « 4:05 » (minutes:secondes) sous une heure, « 1 h 05 » au-delà. */
export function formatChrono(seconds: number) {
  const s = Math.max(0, Math.floor(seconds));
  if (s < 3600) return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  return `${Math.floor(s / 3600)} h ${String(Math.floor((s % 3600) / 60)).padStart(2, "0")}`;
}
