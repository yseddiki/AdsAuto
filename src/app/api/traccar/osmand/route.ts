import { and, eq } from "drizzle-orm";
import { getDb, schema as s } from "@/lib/db";
import { ingestPositions } from "@/lib/gps";
import { parseOsmand } from "@/lib/traccar";

export const dynamic = "force-dynamic";

/**
 * Point d'entrée de l'application mobile Traccar Client (protocole OsmAnd).
 * Dans l'app : « Server URL » = https://adsmove.be/api/traccar/osmand ,
 * « Device identifier » = l'identifiant de suivi affiché dans l'espace prestataire.
 * Seuls les véhicules en mode « app » sont acceptés ici (les boîtiers passent par le serveur Traccar).
 */
async function handle(req: Request) {
  const url = new URL(req.url);
  let body: unknown = null;
  if (req.method === "POST") {
    const type = req.headers.get("content-type") ?? "";
    const text = await req.text();
    if (text) {
      if (type.includes("json") || text.trim().startsWith("{") || text.trim().startsWith("[")) {
        try {
          body = JSON.parse(text);
        } catch {
          return new Response("invalid json", { status: 400 });
        }
      } else {
        body = Object.fromEntries(new URLSearchParams(text));
      }
    }
  }

  const { deviceId, points } = parseOsmand(url, body);
  if (!deviceId || deviceId.length < 8) return new Response("missing device id", { status: 400 });

  const db = await getDb();
  const vehicle = await db.query.vehicles.findFirst({
    where: and(eq(s.vehicles.trackingDeviceId, deviceId), eq(s.vehicles.trackingMode, "app")),
    columns: { id: true },
  });
  if (!vehicle) return new Response("unknown device", { status: 404 });

  const result = await ingestPositions(vehicle.id, points);
  return Response.json({ ok: true, stored: result.stored });
}

export const GET = handle;
export const POST = handle;
