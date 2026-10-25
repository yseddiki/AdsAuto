import { eq } from "drizzle-orm";
import { getDb, schema as s } from "@/lib/db";
import { getFile } from "@/lib/storage";

export const dynamic = "force-dynamic";

const TYPES: Record<string, string> = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" };

/** Photos des véhicules visibles dans la galerie publique (vehicles/<code>/<n>.<ext>). */
export async function GET(_req: Request, { params }: { params: Promise<{ key: string[] }> }) {
  const { key } = await params;
  const path = key.join("/");
  const m = /^vehicles\/(V\d{3,5})\/(\d)\.(jpg|png|webp)$/.exec(path);
  if (!m) return new Response("Not found", { status: 404 });
  const db = await getDb();
  const v = await db.query.vehicles.findFirst({ where: eq(s.vehicles.code, m[1]!), columns: { status: true, photoKeys: true } });
  if (!v || !["disponible", "en-campagne", "bientot"].includes(v.status) || !v.photoKeys.includes(path)) return new Response("Not found", { status: 404 });
  const file = await getFile(path);
  if (!file) return new Response("Not found", { status: 404 });
  return new Response(Buffer.from(file), {
    headers: { "content-type": TYPES[m[3]!]!, "cache-control": "public, max-age=3600", "x-content-type-options": "nosniff" },
  });
}
