import { NextResponse } from "next/server";
import { parseQuote } from "@/lib/quote";
import { getDb, schema as s } from "@/lib/db";
import { todayBrussels } from "@/lib/format";
import { sendEmail } from "@/lib/email/send";
import { quoteConfirmationEmail, quoteInternalEmail } from "@/lib/email/templates";
import { FORM_LIMIT, FORM_SUBMIT_LIMIT, clientIp, rateLimit } from "@/lib/rate-limit";
import { sourceLabel } from "@/lib/utm";

export async function POST(req: Request) {
  if (!rateLimit(`devis:${clientIp(req.headers)}`, FORM_LIMIT.limit, FORM_LIMIT.windowMs)) {
    return NextResponse.json({ ok: false, errors: { form: "Trop de demandes envoyées. Réessayez dans quelques minutes." } }, { status: 429 });
  }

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
  if (!rateLimit(`devis-ok:${clientIp(req.headers)}`, FORM_SUBMIT_LIMIT.limit, FORM_SUBMIT_LIMIT.windowMs)) {
    return NextResponse.json({ ok: false, errors: { form: "Trop de demandes envoyées. Réessayez dans quelques minutes." } }, { status: 429 });
  }
  const source = sourceLabel(q);

  const db = await getDb();
  const [quote] = await db.insert(s.quoteRequests).values({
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
    utmSource: q.utmSource,
    utmCampaign: q.utmCampaign,
    utmContent: q.utmContent,
  }).returning({ id: s.quoteRequests.id });

  // Chaque demande devient un prospect à rappeler aujourd'hui (outil de vente du back-office).
  try {
    const [p] = await db
      .insert(s.prospects)
      .values({
        company: q.company,
        contactName: q.name,
        email: q.email.toLowerCase(),
        phone: q.phone || null,
        city: q.cities[0] ?? null,
        source: "devis",
        status: "a-contacter",
        quoteRequestId: quote!.id,
        nextAction: "Rappeler et envoyer une proposition (sous 24 h)",
        nextActionOn: todayBrussels(),
        notes: [`Demande : ${q.count} véh. · ${q.mix} · ${q.duration} · ${q.cities.join(", ")} · ${q.wrap}`, `Provenance : ${source}`, q.notes].filter(Boolean).join("\n"),
      })
      .returning({ id: s.prospects.id });
    await db.insert(s.prospectActivities).values({ prospectId: p!.id, kind: "note", body: `Demande de devis reçue depuis le site (provenance : ${source}).` });
  } catch (err) {
    console.error("[devis] prospect non créé", err);
  }

  // La demande est enregistrée : un échec d'e-mail ne la fait pas perdre (visible dans /admin).
  const salesInbox = process.env.ADSMOVE_SALES_EMAIL ?? "contact@adsauto.be";
  await Promise.all([sendEmail(quoteInternalEmail(q, salesInbox)), sendEmail({ ...quoteConfirmationEmail(q), replyTo: salesInbox })]);
  return NextResponse.json({ ok: true });
}
