import { getCurrentUser } from "@/lib/auth";
import { DOC_KINDS, getDocumentFileFor } from "@/lib/documents";

export const dynamic = "force-dynamic";

/**
 * Fichier d'un document de propriétaire (pièce d'identité, certificat d'immatriculation, assurance).
 * Accès : Ads Auto (admin), ou le propriétaire pour ses propres documents. Jamais public, jamais aux marques.
 * Le contrôle se fait par l'id du document (la clé de stockage n'est jamais exposée). Réponse 404 dans tous les autres cas.
 */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getCurrentUser();
  const file = await getDocumentFileFor(id, user);
  if (!file) return new Response("Not found", { status: 404, headers: { "cache-control": "private, no-store" } });

  const name = `${DOC_KINDS[file.kind].label.normalize("NFD").replace(/[^a-zA-Z ]/g, "").trim().replace(/\s+/g, "-").toLowerCase()}.${file.ext}`;
  const isPdf = file.contentType === "application/pdf";
  return new Response(Buffer.from(file.bytes), {
    headers: {
      "content-type": file.contentType,
      "content-length": String(file.bytes.byteLength),
      "content-disposition": `inline; filename="${name}"`,
      "cache-control": "private, no-store",
      "x-content-type-options": "nosniff",
      "x-robots-tag": "noindex, nofollow",
      "referrer-policy": "no-referrer",
      // Aperçu dans le back-office (iframe même origine). Le lecteur PDF du navigateur ne fonctionne pas en « sandbox ».
      "content-security-policy": isPdf ? "frame-ancestors 'self'" : "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; frame-ancestors 'self'; sandbox",
    },
  });
}
