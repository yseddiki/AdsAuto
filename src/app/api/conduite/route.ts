import { NextResponse } from "next/server";
import { MAX_FUTURE_S } from "@/lib/trip-math";
import { getCurrentUser, type CurrentUser } from "@/lib/auth";
import {
  addTripPoints,
  closeStaleTrips,
  driverTotals,
  driverVehicles,
  openTripFor,
  ownTripsOnly,
  startTrip,
  tripAction,
  tripForUser,
  tripRoute,
  tripState,
  type TripPoint,
} from "@/lib/trips";

export const dynamic = "force-dynamic";

/**
 * Écran chauffeur (/conduite) : trajets et positions du téléphone, authentifiés par la session (Auth0 ou démo).
 *   GET  /api/conduite[?route=1]           → trajet ouvert (s'il y en a un) et totaux du véhicule
 *   POST /api/conduite { action: "start", vehicleId, at? }
 *   POST /api/conduite { action: "points", tripId, points: [{ lat, lng, t, speed?, acc?, gap? }] }
 *   POST /api/conduite { action: "stop" | "resume" | "end", tripId, at? }
 * Contrôles : rôle prestataire (ses véhicules) ou admin (véhicules d'une campagne de test), même origine,
 * JSON uniquement, 500 points max par envoi, limite de débit par compte.
 */

/* Limite de débit simple, en mémoire (une instance App Platform) : 90 requêtes / minute / compte. */
const hits = new Map<string, { n: number; reset: number }>();
function rateLimited(key: string, max = 90) {
  const now = Date.now();
  const h = hits.get(key);
  if (!h || h.reset < now) {
    hits.set(key, { n: 1, reset: now + 60_000 });
    if (hits.size > 5000) for (const [k, v] of hits) if (v.reset < now) hits.delete(k);
    return false;
  }
  h.n++;
  return h.n > max;
}

const err = (error: string, status: number) => NextResponse.json({ error }, { status, headers: { "cache-control": "no-store" } });
const ok = (body: unknown) => NextResponse.json(body, { headers: { "cache-control": "no-store" } });

async function driver(req: Request): Promise<CurrentUser | Response> {
  const user = await getCurrentUser();
  if (!user) return err("Connectez-vous.", 401);
  if (user.role !== "prestataire" && user.role !== "admin") return err("Réservé aux chauffeurs.", 403);
  if (rateLimited(user.id)) return err("Trop de requêtes, réessayez dans une minute.", 429);
  // Requêtes d'une autre origine refusées (en plus des cookies SameSite=Lax et du JSON obligatoire).
  const origin = req.headers.get("origin");
  if (req.method !== "GET" && origin) {
    const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
    try {
      if (new URL(origin).host !== host) return err("Origine refusée.", 403);
    } catch {
      return err("Origine refusée.", 403);
    }
  }
  return user;
}

async function snapshot(tripId: string | null, vehicleId: string | null, withRoute: boolean) {
  const trip = tripId ? await tripState(tripId) : null;
  const vid = trip?.vehicleId ?? vehicleId;
  return {
    trip,
    route: trip && withRoute ? await tripRoute(trip.id) : undefined,
    totals: vid ? await driverTotals(vid) : null,
  };
}

export async function GET(req: Request) {
  const user = await driver(req);
  if (user instanceof Response) return user;
  await closeStaleTrips();
  const vehicles = await driverVehicles(user);
  const open = await openTripFor(vehicles.map((v) => v.id), ownTripsOnly(user));
  const url = new URL(req.url);
  const vehicleParam = url.searchParams.get("vehicle");
  const vid = open?.vehicleId ?? vehicles.find((v) => v.id === vehicleParam)?.id ?? vehicles[0]?.id ?? null;
  return ok({
    vehicles: vehicles.map((v) => ({ id: v.id, code: v.code, model: v.model, campaigns: v.campaigns })),
    ...(await snapshot(open?.id ?? null, vid, url.searchParams.get("route") === "1")),
  });
}

const num = (v: unknown) => (typeof v === "number" ? v : typeof v === "string" && v.trim() ? Number(v) : NaN);

function parsePoints(raw: unknown): TripPoint[] | null {
  if (!Array.isArray(raw) || raw.length === 0 || raw.length > 500) return null;
  const out: TripPoint[] = [];
  for (const p of raw as Record<string, unknown>[]) {
    const lat = num(p?.lat);
    const lng = num(p?.lng);
    const t = typeof p?.t === "string" || typeof p?.t === "number" ? new Date(p.t) : null;
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || !t || Number.isNaN(t.getTime())) return null;
    const acc = num(p?.acc);
    // Défense en profondeur : l'écran filtre déjà les points imprécis.
    if (Number.isFinite(acc) && acc > 100) continue;
    const speed = num(p?.speed);
    out.push({ lat, lng, recordedAt: t, speedKmh: Number.isFinite(speed) && speed >= 0 && speed < 300 ? speed : null, gap: p?.gap === true });
  }
  // Horloge du téléphone en avance (moins de 5 min) : tout le lot est recalé sur l'heure du serveur, écarts conservés.
  // Au-delà de 5 min, validPoint écarte les points concernés. Un point futur ne bloque donc jamais les suivants.
  const now = Date.now();
  const ahead = Math.max(0, ...out.map((p) => p.recordedAt.getTime() - now).filter((d) => d <= 5 * 60_000));
  if (ahead > MAX_FUTURE_S * 1000) for (const p of out) p.recordedAt = new Date(p.recordedAt.getTime() - ahead);
  return out;
}

export async function POST(req: Request) {
  const user = await driver(req);
  if (user instanceof Response) return user;
  if (!(req.headers.get("content-type") ?? "").includes("application/json")) return err("JSON attendu.", 415);
  let body: Record<string, unknown>;
  try {
    const text = await req.text();
    if (text.length > 200_000) return err("Envoi trop gros.", 413);
    body = JSON.parse(text);
  } catch {
    return err("JSON invalide.", 400);
  }
  const action = body.action;

  if (action === "start") {
    const vehicleId = typeof body.vehicleId === "string" ? body.vehicleId : "";
    if (!/^[0-9a-f-]{36}$/i.test(vehicleId)) return err("Véhicule invalide.", 400);
    const r = await startTrip(user, vehicleId, body.at);
    if ("error" in r) return err(r.error, r.status);
    return ok(await snapshot(r.id, r.vehicleId, false));
  }

  const trip = await tripForUser(user, typeof body.tripId === "string" ? body.tripId : "");
  // Trajet inexistant ou d'un autre compte : même réponse (on ne révèle pas son existence).
  if (!trip) return err("Trajet introuvable.", 404);

  if (action === "points") {
    const points = parsePoints(body.points);
    if (!points) return err("Positions invalides (1 à 500 points).", 422);
    const r = await addTripPoints(trip, points, "web");
    if (r.error === "termine") return err("Ce trajet est terminé.", 409);
    return ok({ ...(await snapshot(trip.id, trip.vehicleId, false)), stored: r.stored, reached: r.reached ?? [], paused: r.error === "en-arret" });
  }

  if (action === "stop" || action === "resume" || action === "end") {
    const r = await tripAction(trip, action, body.at);
    if ("error" in r) return err(r.error, r.status);
    return ok(await snapshot(r.id, r.vehicleId, action === "end"));
  }
  return err("Action inconnue.", 400);
}
