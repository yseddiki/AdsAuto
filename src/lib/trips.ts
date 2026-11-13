import "server-only";
import { and, asc, desc, eq, gte, inArray, isNull, lt, lte, ne, or, sql } from "drizzle-orm";
import type { CurrentUser } from "./auth";
import { getDb, schema as s } from "./db";
import { brusselsMidnight, mondayOf, todayBrussels } from "./format";
import { ingestPositions, validPoint, type GpsPoint } from "./gps";
import { GAP_FLAG_MIN_S, GAP_S, MAX_PLAUSIBLE_KMH, START_BACKDATE_MIN, STALE_TRIP_H, estimatedGapKm, haversineKm } from "./trip-math";

/**
 * Trajets de l'écran chauffeur (/conduite).
 *
 * Cycle : Démarrer → Arrêt → Reprendre → … → Terminer. Chaque événement est enregistré tout de suite
 * (segments « conduite », « arret », « non-suivi ») : si le téléphone tue la page, l'écran retrouve le trajet.
 *
 * Kilomètres :
 * - mesurés : comptés par ingestPositions (même règle que Traccar et les boîtiers), donc dans daily_stats,
 *   les objectifs du contrat et le rapport de la marque ;
 * - estimés : suivi interrompu (app en arrière-plan, écran verrouillé, déplacement pendant un arrêt) =
 *   vol d'oiseau × 1,3. Gardés à part : jamais dans les objectifs ni dans le rapport de la marque.
 *
 * RGPD : le navigateur n'envoie des positions que pendant un trajet démarré, et seulement si le véhicule
 * est dans une campagne active (ingestPositions ne garde rien sinon).
 */

type Db = Awaited<ReturnType<typeof getDb>>;
type Trip = typeof s.trips.$inferSelect;
type Segment = typeof s.tripSegments.$inferSelect;
export type TripPoint = GpsPoint & { gap?: boolean };
export type TripAction = "stop" | "resume" | "end";

/* ---------------- Qui peut conduire quoi (contrôle d'accès, anti-IDOR) ---------------- */

export interface DriverVehicle {
  id: string;
  code: string;
  model: string;
  plate: string | null;
  isTest: boolean;
  trackingDeviceId: string | null;
  trackingMode: "app" | "boitier" | null;
  /** Campagnes actives où le véhicule roule (flocage non retiré) */
  campaigns: { id: string; name: string; brand: string; isTest: boolean }[];
}

/**
 * Véhicules que ce compte peut suivre depuis l'écran chauffeur :
 * - prestataire : ses propres véhicules, jamais un véhicule de test ;
 * - admin : uniquement des véhicules de test (vehicles.is_test), jamais le véhicule d'un propriétaire :
 *   il ne peut ni injecter de km dans une vraie campagne ni toucher au trajet d'un propriétaire.
 * Campagnes listées : un véhicule réel ne roule que pour ses vraies campagnes, un véhicule de test pour ses campagnes de test.
 */
export async function driverVehicles(user: CurrentUser): Promise<DriverVehicle[]> {
  const db = await getDb();
  let rows: (typeof s.vehicles.$inferSelect)[] = [];
  if (user.role === "prestataire" && user.providerId) {
    rows = await db
      .select()
      .from(s.vehicles)
      .where(and(eq(s.vehicles.providerId, user.providerId), ne(s.vehicles.status, "refuse"), eq(s.vehicles.isTest, false)))
      .orderBy(asc(s.vehicles.createdAt));
  } else if (user.role === "admin") {
    rows = await db.select().from(s.vehicles).where(eq(s.vehicles.isTest, true)).orderBy(asc(s.vehicles.code));
  }
  if (!rows.length) return [];
  const links = await db
    .select({ vehicleId: s.campaignVehicles.vehicleId, c: s.campaigns, brand: s.brands.name })
    .from(s.campaignVehicles)
    .innerJoin(s.campaigns, eq(s.campaigns.id, s.campaignVehicles.campaignId))
    .innerJoin(s.brands, eq(s.brands.id, s.campaigns.brandId))
    .where(and(inArray(s.campaignVehicles.vehicleId, rows.map((v) => v.id)), eq(s.campaigns.status, "active"), ne(s.campaignVehicles.wrapStatus, "retire")))
    .orderBy(desc(s.campaigns.startDate));
  return rows.map((v) => ({
    id: v.id,
    code: v.code,
    model: v.model,
    plate: v.plate,
    isTest: v.isTest,
    trackingDeviceId: v.trackingDeviceId,
    trackingMode: v.trackingMode,
    campaigns: links
      .filter((l) => l.vehicleId === v.id && l.c.isTest === v.isTest)
      .map((l) => ({ id: l.c.id, name: l.c.name, brand: l.brand, isTest: l.c.isTest })),
  }));
}

/* ---------------- État d'un trajet ---------------- */

export interface TripState {
  id: string;
  vehicleId: string;
  status: "en-cours" | "en-arret" | "termine";
  startedAt: string;
  endedAt: string | null;
  lastPointAt: string | null;
  kmMeasured: number;
  kmEstimated: number;
  drivingSeconds: number;
  stopSeconds: number;
  stopCount: number;
  untrackedSeconds: number;
  autoClosed: boolean;
  /** Début du segment en cours (conduite ou arrêt), pour le chrono */
  segmentStartedAt: string | null;
  /** Instant du calcul des durées (le navigateur ajoute le temps écoulé depuis) */
  asOf: string;
  /** Interruptions du suivi (pour « le suivi était en pause de 10 h 02 à 10 h 15 ») */
  gaps: { from: string; to: string; km: number }[];
}

const secs = (seg: Segment, now: Date) => Math.max(0, ((seg.endedAt ?? now).getTime() - seg.startedAt.getTime()) / 1000);

/** Recalcule les totaux d'un trajet depuis ses segments (les durées des segments ouverts courent jusqu'à maintenant). */
async function recomputeTrip(db: Db, tripId: string, now = new Date()) {
  const segs = await db.select().from(s.tripSegments).where(eq(s.tripSegments.tripId, tripId));
  const sum = (k: Segment["kind"], f: (x: Segment) => number) => segs.filter((x) => x.kind === k).reduce((a, x) => a + f(x), 0);
  const untracked = sum("non-suivi", (x) => secs(x, now));
  const [t] = await db
    .update(s.trips)
    .set({
      kmMeasured: sum("conduite", (x) => x.km),
      kmEstimated: sum("non-suivi", (x) => x.km),
      untrackedSeconds: Math.round(untracked),
      stopCount: segs.filter((x) => x.kind === "arret").length,
      stopSeconds: Math.round(sum("arret", (x) => secs(x, now))),
      drivingSeconds: Math.round(Math.max(0, sum("conduite", (x) => secs(x, now)) - untracked)),
    })
    .where(eq(s.trips.id, tripId))
    .returning();
  return { trip: t!, segs };
}

function toState(t: Trip, segs: Segment[], now: Date): TripState {
  const open = segs.filter((x) => !x.endedAt && x.kind !== "non-suivi").sort((a, b) => b.startedAt.getTime() - a.startedAt.getTime())[0];
  return {
    id: t.id,
    vehicleId: t.vehicleId,
    status: t.status,
    startedAt: t.startedAt.toISOString(),
    endedAt: t.endedAt?.toISOString() ?? null,
    lastPointAt: t.lastPointAt?.toISOString() ?? null,
    kmMeasured: t.kmMeasured,
    kmEstimated: t.kmEstimated,
    drivingSeconds: t.drivingSeconds,
    stopSeconds: t.stopSeconds,
    stopCount: t.stopCount,
    untrackedSeconds: t.untrackedSeconds,
    autoClosed: t.autoClosed,
    segmentStartedAt: open?.startedAt.toISOString() ?? null,
    asOf: now.toISOString(),
    gaps: segs
      .filter((x) => x.kind === "non-suivi")
      .sort((a, b) => a.startedAt.getTime() - b.startedAt.getTime())
      .map((x) => ({ from: x.startedAt.toISOString(), to: (x.endedAt ?? now).toISOString(), km: x.km })),
  };
}

export async function tripState(tripId: string): Promise<TripState | null> {
  const db = await getDb();
  const now = new Date();
  const t = await db.query.trips.findFirst({ where: eq(s.trips.id, tripId) });
  if (!t) return null;
  if (t.status !== "termine") {
    const r = await recomputeTrip(db, tripId, now);
    return toState(r.trip, r.segs, now);
  }
  return toState(t, await db.select().from(s.tripSegments).where(eq(s.tripSegments.tripId, tripId)), now);
}

/** Tracé du trajet (positions enregistrées entre le début et la fin), allégé pour la carte. */
export async function tripRoute(tripId: string, max = 800): Promise<[number, number][]> {
  const db = await getDb();
  const t = await db.query.trips.findFirst({ where: eq(s.trips.id, tripId) });
  if (!t) return [];
  const pts = await db
    .select({ lat: s.gpsPositions.lat, lng: s.gpsPositions.lng })
    .from(s.gpsPositions)
    .where(and(eq(s.gpsPositions.vehicleId, t.vehicleId), gte(s.gpsPositions.recordedAt, t.startedAt), lte(s.gpsPositions.recordedAt, t.endedAt ?? new Date(Date.now() + 5 * 60_000))))
    .orderBy(asc(s.gpsPositions.recordedAt))
    .limit(10_000);
  const step = Math.max(1, Math.ceil(pts.length / max));
  return pts.filter((_, i) => i % step === 0 || i === pts.length - 1).map((p) => [p.lat, p.lng]);
}

/** Trajet ouvert (en cours ou en arrêt) parmi ces véhicules ; userId : seulement les trajets de ce compte (admin). */
export async function openTripFor(vehicleIds: string[], userId?: string) {
  if (!vehicleIds.length) return null;
  const db = await getDb();
  return (
    (await db.query.trips.findFirst({
      where: and(inArray(s.trips.vehicleId, vehicleIds), ne(s.trips.status, "termine"), userId ? eq(s.trips.userId, userId) : undefined),
      orderBy: desc(s.trips.startedAt),
    })) ?? null
  );
}

/** L'admin ne voit et ne pilote que ses propres trajets (véhicules de test) ; un prestataire, ceux de ses véhicules. */
export const ownTripsOnly = (user: CurrentUser) => (user.role === "admin" ? user.id : undefined);

/* ---------------- Trajets oubliés ---------------- */

/** Trajets restés ouverts plus de 12 h sans position : clôturés, fin au dernier point. */
export async function closeStaleTrips(now = new Date()) {
  const db = await getDb();
  const limit = new Date(now.getTime() - STALE_TRIP_H * 3_600_000);
  const stale = await db
    .select()
    .from(s.trips)
    // Comparaisons sur les colonnes typées (pas de sql`coalesce(...)` : drizzle ne saurait pas convertir la Date,
    // que le pilote postgres de production refuse — PGlite, en local, l'acceptait).
    .where(
      and(
        ne(s.trips.status, "termine"),
        or(lt(s.trips.lastPointAt, limit), and(isNull(s.trips.lastPointAt), lt(s.trips.startedAt, limit))),
      ),
    );
  for (const t of stale) {
    const end = t.lastPointAt ?? t.startedAt;
    await db.transaction(async (tx) => {
      const open = await tx.select().from(s.tripSegments).where(and(eq(s.tripSegments.tripId, t.id), isNull(s.tripSegments.endedAt)));
      for (const seg of open) {
        await tx.update(s.tripSegments).set({ endedAt: seg.startedAt > end ? seg.startedAt : end }).where(eq(s.tripSegments.id, seg.id));
      }
      await tx.update(s.trips).set({ status: "termine", endedAt: end, autoClosed: true }).where(eq(s.trips.id, t.id));
    });
    await recomputeTrip(db, t.id, end);
  }
  return stale.length;
}

/* ---------------- Démarrer, arrêter, reprendre, terminer ---------------- */

type Fail = { error: string; status: number };

/** Instant d'un événement : l'heure du téléphone (action rejouée après une coupure réseau), bornée au plausible. */
function clampAt(at: unknown, min: Date, now: Date) {
  const t = typeof at === "string" ? new Date(at) : null;
  const ms = t && Number.isFinite(t.getTime()) ? t.getTime() : now.getTime();
  return new Date(Math.min(now.getTime(), Math.max(min.getTime(), ms)));
}

export async function startTrip(user: CurrentUser, vehicleId: string, at?: unknown): Promise<TripState | Fail> {
  await closeStaleTrips();
  const vehicles = await driverVehicles(user);
  const v = vehicles.find((x) => x.id === vehicleId);
  if (!v) return { error: "Véhicule introuvable.", status: 404 };
  // driverVehicles ne liste que les campagnes du bon type : vraies pour un véhicule réel, de test pour un véhicule de test.
  const campaign = v.campaigns[0];
  if (!campaign) return { error: "Ce véhicule n'est dans aucune campagne active : rien à suivre pour l'instant.", status: 409 };
  const db = await getDb();
  const now = new Date();
  // Heure du téléphone acceptée jusqu'à 5 min en arrière seulement : les km d'un trajet restent bornés par le temps réel.
  // Jamais avant la dernière position déjà reçue pour ce véhicule (un trajet ne chevauche pas le précédent).
  const [lastPos] = await db
    .select({ at: s.gpsPositions.recordedAt })
    .from(s.gpsPositions)
    .where(eq(s.gpsPositions.vehicleId, vehicleId))
    .orderBy(desc(s.gpsPositions.recordedAt))
    .limit(1);
  const floorMs = Math.max(now.getTime() - START_BACKDATE_MIN * 60_000, lastPos ? lastPos.at.getTime() + 1 : 0);
  const startedAt = clampAt(at, new Date(Math.min(floorMs, now.getTime())), now);
  const mine = ownTripsOnly(user);
  const busy = (open: Trip): TripState | Fail | null =>
    open.vehicleId === vehicleId && (!mine || open.userId === mine)
      ? null
      : { error: `Un trajet est déjà en cours${open.vehicleId !== vehicleId ? ` avec ${vehicles.find((x) => x.id === open.vehicleId)?.code ?? "un autre véhicule"}` : ""}. Terminez-le d'abord.`, status: 409 };
  try {
    const res = await db.transaction(async (tx) => {
      // Un seul trajet ouvert par compte : verrou par compte (atomique sous Postgres comme sous PGlite), puis vérification.
      await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${user.id}))`);
      const [open] = await tx
        .select()
        .from(s.trips)
        .where(and(ne(s.trips.status, "termine"), or(eq(s.trips.userId, user.id), mine ? undefined : inArray(s.trips.vehicleId, vehicles.map((x) => x.id)), eq(s.trips.vehicleId, vehicleId))))
        .orderBy(desc(s.trips.startedAt))
        .limit(1);
      if (open) return { open };
      const [t] = await tx.insert(s.trips).values({ vehicleId, campaignId: campaign.id, userId: user.id, status: "en-cours", startedAt }).returning({ id: s.trips.id });
      await tx.insert(s.tripSegments).values({ tripId: t!.id, kind: "conduite", startedAt });
      return { id: t!.id };
    });
    if ("open" in res && res.open) return busy(res.open) ?? (await tripState(res.open.id))!;
    return (await tripState((res as { id: string }).id))!;
  } catch {
    // Course entre deux appuis : l'index unique garde un seul trajet ouvert par véhicule.
    const open = await openTripFor([vehicleId]);
    return open ? busy(open) ?? (await tripState(open.id))! : { error: "Réessayez dans un instant.", status: 409 };
  }
}

/** Trajet de ce compte (sinon null : un autre prestataire ne peut ni le voir ni le modifier). */
export async function tripForUser(user: CurrentUser, tripId: string) {
  if (!/^[0-9a-f-]{36}$/i.test(tripId)) return null;
  const db = await getDb();
  const t = await db.query.trips.findFirst({ where: eq(s.trips.id, tripId) });
  if (!t) return null;
  // Admin : seulement ses propres trajets, sur un véhicule de test.
  if (user.role === "admin" && t.userId !== user.id) return null;
  const allowed = await driverVehicles(user);
  return allowed.some((v) => v.id === t.vehicleId) ? t : null;
}

export async function tripAction(trip: Trip, action: TripAction, at?: unknown): Promise<TripState | Fail> {
  const db = await getDb();
  const now = new Date();
  if (trip.status === "termine") return { error: "Ce trajet est déjà terminé.", status: 409 };
  const [open] = await db
    .select()
    .from(s.tripSegments)
    .where(and(eq(s.tripSegments.tripId, trip.id), isNull(s.tripSegments.endedAt), ne(s.tripSegments.kind, "non-suivi")))
    .orderBy(desc(s.tripSegments.startedAt))
    .limit(1);
  const floor = [open?.startedAt, trip.lastPointAt, trip.startedAt].filter((d): d is Date => !!d).sort((a, b) => b.getTime() - a.getTime())[0]!;
  const when = clampAt(at, floor, now);

  if (action === "stop" && trip.status !== "en-cours") return (await tripState(trip.id))!;
  if (action === "resume" && trip.status !== "en-arret") return (await tripState(trip.id))!;

  await db.transaction(async (tx) => {
    if (open) await tx.update(s.tripSegments).set({ endedAt: when }).where(eq(s.tripSegments.id, open.id));
    if (action === "stop") {
      await tx.insert(s.tripSegments).values({ tripId: trip.id, kind: "arret", startedAt: when });
      await tx.update(s.trips).set({ status: "en-arret" }).where(eq(s.trips.id, trip.id));
    } else if (action === "resume") {
      await tx.insert(s.tripSegments).values({ tripId: trip.id, kind: "conduite", startedAt: when });
      await tx.update(s.trips).set({ status: "en-cours" }).where(eq(s.trips.id, trip.id));
    } else {
      await tx.update(s.trips).set({ status: "termine", endedAt: when }).where(eq(s.trips.id, trip.id));
    }
  });
  await recomputeTrip(db, trip.id, action === "end" ? when : now);
  return (await tripState(trip.id))!;
}

/* ---------------- Positions ---------------- */

/**
 * Ajoute des positions à un trajet en cours.
 * source « web » : écran chauffeur ; « traccar » : Traccar Client en arrière-plan (même véhicule).
 * Une seule source à la fois : tant que l'écran chauffeur envoie des points (moins de 60 s), ceux de Traccar sont ignorés.
 */
export async function addTripPoints(trip: Trip, input: TripPoint[], source: "web" | "traccar") {
  const db = await getDb();
  if (trip.status !== "en-cours") return { stored: 0, error: trip.status === "en-arret" ? "en-arret" : "termine" };
  const [seg] = await db
    .select()
    .from(s.tripSegments)
    .where(and(eq(s.tripSegments.tripId, trip.id), eq(s.tripSegments.kind, "conduite"), isNull(s.tripSegments.endedAt)))
    .limit(1);
  if (!seg) return { stored: 0, error: "en-arret" };
  const [prev] = await db
    .select({ lat: s.gpsPositions.lat, lng: s.gpsPositions.lng, recordedAt: s.gpsPositions.recordedAt })
    .from(s.gpsPositions)
    .where(eq(s.gpsPositions.vehicleId, trip.vehicleId))
    .orderBy(desc(s.gpsPositions.recordedAt))
    .limit(1);

  // Seuls les points nouveaux pour ce véhicule et postérieurs au début du segment : ingestPositions les comptera tous.
  const floor = Math.max(prev?.recordedAt.getTime() ?? 0, trip.lastPointAt?.getTime() ?? 0, seg.startedAt.getTime() - 10_000, trip.startedAt.getTime() - 1);
  const webUntil = source === "traccar" && trip.lastWebPointAt ? trip.lastWebPointAt.getTime() + 60_000 : 0;
  const seen = new Set<number>();
  const points = input
    .filter(validPoint)
    .filter((p) => p.recordedAt.getTime() > floor && p.recordedAt.getTime() > webUntil)
    .sort((a, b) => a.recordedAt.getTime() - b.recordedAt.getTime())
    .filter((p) => !seen.has(p.recordedAt.getTime()) && seen.add(p.recordedAt.getTime()));
  if (!points.length) return { stored: 0 };

  // Coupures : début de segment (reprise) ou plus de 3 min sans point, ou retour de l'arrière-plan signalé par l'écran.
  // Vitesse implicite de plus de 200 km/h depuis le point précédent : point rejeté (saut GPS ou envoi fabriqué).
  let chain: { lat: number; lng: number; recordedAt: Date } | null = prev && prev.recordedAt >= trip.startedAt ? prev : null;
  const gaps: { startedAt: Date; endedAt: Date; km: number }[] = [];
  const accepted: TripPoint[] = [];
  for (const p of points) {
    const since = chain ? (p.recordedAt.getTime() - chain.recordedAt.getTime()) / 1000 : Infinity;
    const isBreak = !chain || chain.recordedAt < seg.startedAt || since > GAP_S || (p.gap === true && since > GAP_FLAG_MIN_S);
    if (!isBreak && chain && haversineKm(chain, p) / (since / 3600) > MAX_PLAUSIBLE_KMH) continue;
    accepted.push(p);
    if (isBreak && chain) {
      const from = chain.recordedAt > seg.startedAt ? chain.recordedAt : seg.startedAt;
      const km = estimatedGapKm(chain, p);
      if (km > 0 || p.recordedAt.getTime() - from.getTime() > GAP_S * 1000) gaps.push({ startedAt: from, endedAt: p.recordedAt, km });
    }
    p.segmentStart = isBreak;
    chain = p;
  }
  if (!accepted.length) return { stored: 0 };

  const res = await ingestPositions(trip.vehicleId, accepted);
  if ("ignored" in res && res.ignored) return { stored: 0, error: "hors-campagne" };
  const measured = res.steps.reduce((a, x) => a + x.km, 0);
  const last = res.steps.at(-1)?.at ?? null;
  await db.transaction(async (tx) => {
    if (measured > 0) await tx.update(s.tripSegments).set({ km: sql`${s.tripSegments.km} + ${measured}` }).where(eq(s.tripSegments.id, seg.id));
    if (gaps.length) await tx.insert(s.tripSegments).values(gaps.map((g) => ({ tripId: trip.id, kind: "non-suivi" as const, ...g })));
    if (last) {
      await tx
        .update(s.trips)
        .set({ lastPointAt: last, ...(source === "web" ? { lastWebPointAt: last } : {}) })
        .where(eq(s.trips.id, trip.id));
    }
  });
  await recomputeTrip(db, trip.id);
  return { stored: res.stored, reached: res.reached };
}

/**
 * Positions d'un appareil (Traccar Client) : si un trajet est en cours dans l'écran chauffeur pour ce véhicule,
 * elles comptent pour ce trajet ; sinon, traitement habituel.
 * Limite connue : pendant un trajet, les positions Traccar datées d'avant Démarrer (mémorisées hors réseau
 * puis envoyées après) sont ignorées : le trajet ne compte que ce qui suit son début.
 */
export async function ingestDevicePositions(vehicleId: string, points: GpsPoint[]) {
  const db = await getDb();
  const trip = await db.query.trips.findFirst({ where: and(eq(s.trips.vehicleId, vehicleId), eq(s.trips.status, "en-cours")) });
  if (!trip) return ingestPositions(vehicleId, points);
  const r = await addTripPoints(trip, points, "traccar");
  return { stored: r.stored };
}

/* ---------------- Résumés pour l'écran chauffeur ---------------- */

export interface TripSummary {
  id: string;
  vehicleCode: string;
  startedAt: string;
  endedAt: string | null;
  status: TripState["status"];
  kmMeasured: number;
  kmEstimated: number;
  drivingSeconds: number;
  stopSeconds: number;
  stopCount: number;
  untrackedSeconds: number;
  autoClosed: boolean;
}

export async function recentTrips(vehicleIds: string[], since: Date, userId?: string, limit = 40): Promise<TripSummary[]> {
  if (!vehicleIds.length) return [];
  const db = await getDb();
  const rows = await db
    .select({ t: s.trips, code: s.vehicles.code })
    .from(s.trips)
    .innerJoin(s.vehicles, eq(s.vehicles.id, s.trips.vehicleId))
    .where(and(inArray(s.trips.vehicleId, vehicleIds), gte(s.trips.startedAt, since), userId ? eq(s.trips.userId, userId) : undefined))
    .orderBy(desc(s.trips.startedAt))
    .limit(limit);
  return rows.map(({ t, code }) => ({
    id: t.id,
    vehicleCode: code,
    startedAt: t.startedAt.toISOString(),
    endedAt: t.endedAt?.toISOString() ?? null,
    status: t.status,
    kmMeasured: t.kmMeasured,
    kmEstimated: t.kmEstimated,
    drivingSeconds: t.drivingSeconds,
    stopSeconds: t.stopSeconds,
    stopCount: t.stopCount,
    untrackedSeconds: t.untrackedSeconds,
    autoClosed: t.autoClosed,
  }));
}

export interface DayObjective {
  id: string;
  label: string;
  type: string;
  done: number;
  target: number;
  unit: string;
  isTest: boolean;
}

/** Km mesurés (comme la marque les voit) et estimés, du jour et de la semaine, et objectifs du jour du véhicule. */
export async function driverTotals(vehicleId: string) {
  const db = await getDb();
  const today = todayBrussels();
  const monday = mondayOf(today);
  const [[day], [week], [estDay], [estWeek], objs] = await Promise.all([
    db.select({ km: sql<number>`coalesce(sum(${s.dailyStats.km}),0)` }).from(s.dailyStats).where(and(eq(s.dailyStats.vehicleId, vehicleId), eq(s.dailyStats.day, today))),
    db.select({ km: sql<number>`coalesce(sum(${s.dailyStats.km}),0)` }).from(s.dailyStats).where(and(eq(s.dailyStats.vehicleId, vehicleId), gte(s.dailyStats.day, monday), lte(s.dailyStats.day, today))),
    db.select({ km: sql<number>`coalesce(sum(${s.trips.kmEstimated}),0)` }).from(s.trips).where(and(eq(s.trips.vehicleId, vehicleId), gte(s.trips.startedAt, brusselsMidnight(today)))),
    db.select({ km: sql<number>`coalesce(sum(${s.trips.kmEstimated}),0)` }).from(s.trips).where(and(eq(s.trips.vehicleId, vehicleId), gte(s.trips.startedAt, brusselsMidnight(monday)))),
    db
      .select({ o: s.objectives, isTest: s.campaigns.isTest })
      .from(s.objectives)
      .innerJoin(s.campaigns, and(eq(s.campaigns.id, s.objectives.campaignId), eq(s.campaigns.status, "active")))
      .where(and(eq(s.objectives.vehicleId, vehicleId), eq(s.objectives.period, "jour")))
      .orderBy(asc(s.objectives.sortOrder)),
  ]);
  const prog = objs.length
    ? await db.select().from(s.objectiveProgress).where(and(inArray(s.objectiveProgress.objectiveId, objs.map((x) => x.o.id)), eq(s.objectiveProgress.periodStart, today)))
    : [];
  const objectives: DayObjective[] = objs.map(({ o, isTest }) => ({
    id: o.id,
    label: o.label,
    type: o.type,
    target: o.target,
    unit: o.unit,
    isTest,
    done: prog.find((p) => p.objectiveId === o.id)?.done ?? 0,
  }));
  // Le km de la campagne de test d'abord (c'est celui qu'on veut voir passer au vert), puis les km, puis le reste.
  objectives.sort((a, b) => Number(b.type === "km") - Number(a.type === "km") || Number(b.isTest) - Number(a.isTest));
  return {
    kmToday: Number(day?.km ?? 0),
    kmWeek: Number(week?.km ?? 0),
    kmEstimatedToday: Number(estDay?.km ?? 0),
    kmEstimatedWeek: Number(estWeek?.km ?? 0),
    objectives,
  };
}

/** Minutes de suivi interrompu des trajets d'une campagne sur une période (marque : mention seulement). */
export async function untrackedMinutes(campaignId: string, from: Date, to: Date) {
  const db = await getDb();
  const [r] = await db
    .select({ s: sql<number>`coalesce(sum(${s.trips.untrackedSeconds}),0)` })
    .from(s.trips)
    .where(and(eq(s.trips.campaignId, campaignId), gte(s.trips.startedAt, from), lt(s.trips.startedAt, to)));
  return Math.round(Number(r?.s ?? 0) / 60);
}
