import { NextResponse } from "next/server";
import { parseQuote } from "@/lib/quote";
import { getDb, schema as s } from "@/lib/db";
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
  const q = parsed.data;

  const db = await getDb();
  await db.insert(s.quoteRequests).values({
    goal: q.goal,
    cities: q.cities,
    vehicleCount: q.count,
    duration: q.duration,
    mix: q.mix,
    wrap: q.wrap,
    company: q.company,
    contactName: q.name,
    email: q.email,
    phone: q.phone || null,
    notes: q.notes || null,
    vehicleCode: q.vehicleId ?? null,
  });

  // La demande est enregistrée : un échec d'e-mail ne la fait pas perdre (visible dans /admin).
  const salesInbox = process.env.ADSMOVE_SALES_EMAIL ?? "contact@adsmove.be";
  await Promise.all([sendEmail(quoteInternalEmail(q, salesInbox)), sendEmail(quoteConfirmationEmail(q))]);
  return NextResponse.json({ ok: true });
}
