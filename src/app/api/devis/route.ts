import { NextResponse } from "next/server";
import { parseQuote } from "@/lib/quote";
import { sendEmail } from "@/lib/email/send";
import { quoteConfirmationEmail, quoteInternalEmail } from "@/lib/email/templates";

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, errors: { form: "Requête invalide." } }, { status: 400 });
  }

  // Pot de miel anti-robots : un humain ne remplit jamais ce champ caché.
  if (typeof (body as Record<string, unknown>)?.website === "string" && (body as Record<string, string>).website) {
    return NextResponse.json({ ok: true });
  }

  const parsed = parseQuote(body);
  if (!parsed.ok) return NextResponse.json({ ok: false, errors: parsed.errors }, { status: 422 });

  const salesInbox = process.env.ADSMOVE_SALES_EMAIL ?? "contact@adsmove.be";
  const [internal] = await Promise.all([sendEmail(quoteInternalEmail(parsed.data, salesInbox)), sendEmail(quoteConfirmationEmail(parsed.data))]);

  // TODO (étape base de données) : enregistrer la demande dans Postgres.
  if (internal.error) {
    return NextResponse.json({ ok: false, errors: { form: "L'envoi a échoué. Réessayez ou écrivez-nous à contact@adsmove.be." } }, { status: 502 });
  }
  return NextResponse.json({ ok: true });
}
