import { eq } from "drizzle-orm";
import { getCurrentUser } from "@/lib/auth";
import { getDb, schema as s } from "@/lib/db";
import { getFile } from "@/lib/storage";

export const dynamic = "force-dynamic";

const TYPES: Record<string, string> = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" };

/**
 * Photo d'un véhicule pour le back-office, quel que soit son statut (y compris « en vérification » ou « refusé »,
 * que la galerie publique /media ne sert pas). Admin seulement.
 */
export async function GET(_req: Request, { params }: { params: Promise<{ code: string; n: string }> }) {
  const { code, n } = await params;
  if (!/^V\d{3,5}$/.test(code) || !/^\d$/.test(n)) return new Response("Not found", { status: 404 });
  const user = await getCurrentUser();
  if (user?.role !== "admin") return new Response("Not found", { status: 404 });
  const db = await getDb();
  const v = await db.query.vehicles.findFirst({ where: eq(s.vehicles.code, code), columns: { photoKeys: true } });
  const key = v?.photoKeys[Number(n)];
  const ext = key?.split(".").pop() ?? "";
  if (!key || !TYPES[ext]) return new Response("Not found", { status: 404 });
  const file = await getFile(key);
  if (!file) return new Response("Not found", { status: 404 });
  return new Response(Buffer.from(file), {
    headers: { "content-type": TYPES[ext]!, "cache-control": "private, no-store", "x-content-type-options": "nosniff" },
  });
}
