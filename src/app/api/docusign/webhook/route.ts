import { eq } from "drizzle-orm";
import { syncDocusign } from "@/lib/contracts";
import { getDb, schema as s } from "@/lib/db";
import { verifyConnectHmac } from "@/lib/docusign";

export const dynamic = "force-dynamic";

/**
 * DocuSign Connect (notification par enveloppe). On vérifie la signature HMAC si configurée,
 * puis on relit le statut auprès de l'API DocuSign : le contenu du message n'est jamais cru tel quel.
 */
export async function POST(req: Request) {
  const raw = await req.text();
  if (!verifyConnectHmac(raw, req.headers)) return new Response("invalid signature", { status: 401 });
  let envelopeId: string | undefined;
  try {
    const body = JSON.parse(raw) as { data?: { envelopeId?: string }; envelopeId?: string };
    envelopeId = body.data?.envelopeId ?? body.envelopeId;
  } catch {
    return new Response("invalid json", { status: 400 });
  }
  if (!envelopeId) return new Response("ok");
  const db = await getDb();
  const c = await db.query.contracts.findFirst({ where: eq(s.contracts.docusignEnvelopeId, envelopeId) });
  if (c) {
    try {
      await syncDocusign(c);
    } catch (e) {
      console.error("[docusign] webhook sync", e);
      return new Response("retry", { status: 500 });
    }
  }
  return new Response("ok");
}
