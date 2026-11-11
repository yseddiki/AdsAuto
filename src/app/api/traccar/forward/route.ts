import { timingSafeEqual } from "node:crypto";
import { eq } from "drizzle-orm";
import { getDb, schema as s } from "@/lib/db";
import { ingestDevicePositions } from "@/lib/trips";
import { parseForward } from "@/lib/traccar";

export const dynamic = "force-dynamic";

function authorized(req: Request) {
  const secret = process.env.TRACCAR_FORWARD_SECRET;
  if (!secret) return false;
  const url = new URL(req.url);
  const given = url.searchParams.get("secret") ?? (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  const a = Buffer.from(given);
  const b = Buffer.from(secret);
  return a.length === b.length && timingSafeEqual(a, b);
}

/**
 * Positions renvoyées par notre serveur Traccar (boîtiers GPS type Teltonika).
 * traccar.xml : forward.type=json, forward.url=https://adsauto.be/api/traccar/forward?secret=<TRACCAR_FORWARD_SECRET>
 * Le véhicule est retrouvé par l'identifiant du boîtier (IMEI = « uniqueId » dans Traccar).
 */
export async function POST(req: Request) {
  if (!authorized(req)) return new Response("unauthorized", { status: 401 });
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return new Response("invalid json", { status: 400 });
  }
  const { uniqueId, points } = parseForward(body);
  if (!uniqueId) return new Response("missing device", { status: 400 });

  const db = await getDb();
  const vehicle = await db.query.vehicles.findFirst({ where: eq(s.vehicles.trackingDeviceId, uniqueId), columns: { id: true } });
  // Boîtier inconnu : on répond 200 pour que Traccar ne réessaie pas en boucle.
  if (!vehicle) return Response.json({ ok: true, ignored: "unknown device" });

  // Trajet démarré dans l'écran chauffeur : les positions comptent pour ce trajet (une seule source à la fois).
  const result = await ingestDevicePositions(vehicle.id, points);
  return Response.json({ ok: true, stored: result.stored });
}
