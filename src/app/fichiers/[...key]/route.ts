import { and, eq } from "drizzle-orm";
import { getCurrentUser } from "@/lib/auth";
import { getDb, schema as s } from "@/lib/db";
import { getFile } from "@/lib/storage";

export const dynamic = "force-dynamic";

const INLINE: Record<string, string> = { jpg: "image/jpeg", png: "image/png", webp: "image/webp", pdf: "application/pdf" };

/**
 * Fichiers privés d'une campagne :
 * - visuels/<campagne>/<fichier> : visuels envoyés par la marque ;
 * - flocage/<campagne>/<fichier> : photos de pose prises par le floqueur.
 * Accès : Ads Auto (admin), la marque de la campagne, ou le floqueur muni du lien de sa fiche (?t=<jeton>).
 */
export async function GET(req: Request, { params }: { params: Promise<{ key: string[] }> }) {
  const { key } = await params;
  const path = key.join("/");
  const m = /^(visuels|flocage)\/([0-9a-f-]{36})\/([a-z0-9-]+\.([a-z0-9]{2,4}))$/.exec(path);
  if (!m) return new Response("Not found", { status: 404 });
  const [, kind, campaignId, , ext] = m as unknown as [string, "visuels" | "flocage", string, string, string];

  const db = await getDb();
  const camp = await db.query.campaigns.findFirst({ where: eq(s.campaigns.id, campaignId), columns: { id: true, brandId: true, artworkKeys: true } });
  if (!camp) return new Response("Not found", { status: 404 });

  let allowed = false;
  const token = new URL(req.url).searchParams.get("t");
  if (token && /^[A-Za-z0-9_-]{16,40}$/.test(token)) {
    const link = await db.query.campaignVehicles.findFirst({ where: and(eq(s.campaignVehicles.wrapToken, token), eq(s.campaignVehicles.campaignId, campaignId)) });
    allowed = Boolean(link) && (kind === "visuels" || link!.wrapPhotoKeys.includes(path));
  }
  if (!allowed) {
    const user = await getCurrentUser();
    allowed = user?.role === "admin" || (user?.role === "marque" && user.brandId === camp.brandId);
  }
  if (!allowed) return new Response("Not found", { status: 404 });

  // Le fichier doit être référencé par la campagne (pas d'accès à une clé devinée).
  if (kind === "visuels" && !camp.artworkKeys.includes(path)) return new Response("Not found", { status: 404 });
  if (kind === "flocage") {
    const ref = await db.select({ keys: s.campaignVehicles.wrapPhotoKeys }).from(s.campaignVehicles).where(eq(s.campaignVehicles.campaignId, campaignId));
    if (!ref.some((r) => r.keys.includes(path))) return new Response("Not found", { status: 404 });
  }

  const file = await getFile(path);
  if (!file) return new Response("Not found", { status: 404 });
  const type = INLINE[ext];
  return new Response(Buffer.from(file), {
    headers: {
      "content-type": type ?? "application/octet-stream",
      "content-disposition": `${type ? "inline" : "attachment"}; filename="${m[3]}"`,
      "cache-control": "private, max-age=600",
      "x-content-type-options": "nosniff",
      "content-security-policy": "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; sandbox",
    },
  });
}
