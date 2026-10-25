import { getCurrentUser } from "@/lib/auth";
import { getContractFor } from "@/lib/contracts";
import { getFile } from "@/lib/storage";

export const dynamic = "force-dynamic";

/** PDF du contrat (signé s'il existe), uniquement pour les parties au contrat et l'admin. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) return new Response("Unauthorized", { status: 401 });
  const c = await getContractFor(user, id);
  if (!c) return new Response("Not found", { status: 404 });
  const key = c.signedPdfKey ?? c.pdfKey;
  const file = await getFile(key);
  if (!file) return new Response("Not found", { status: 404 });
  return new Response(Buffer.from(file), {
    headers: {
      "content-type": "application/pdf",
      "content-disposition": `inline; filename="${c.reference}${c.signedPdfKey ? "-signe" : ""}.pdf"`,
      "cache-control": "private, no-store",
      "x-frame-options": "SAMEORIGIN",
    },
  });
}
