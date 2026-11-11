import { NextResponse } from "next/server";
import { LEAD_KM_RANGES, LEAD_SECTORS, LEAD_VEHICLE_TYPES, labelOf, parseOwnerLead, sourceLabel } from "@/lib/owner-leads";
import { saveOwnerLead } from "@/lib/owner-leads-db";
import { ownerLeadConfirmationEmail, ownerLeadInternalEmail, sendQuietly } from "@/lib/email/lifecycle-templates";

/** Pré-inscription d'un propriétaire depuis /proprietaires#inscription (sans compte). */
export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, errors: { form: "Requête invalide." } }, { status: 400 });
  }

  // Pot de miel anti-robots (comme /devis) : un humain ne remplit jamais ce champ caché.
  if (typeof (body as Record<string, unknown>)?.website === "string" && (body as Record<string, string>).website) {
    return NextResponse.json({ ok: true });
  }

  const parsed = parseOwnerLead(body);
  if (!parsed.ok) return NextResponse.json({ ok: false, errors: parsed.errors }, { status: 422 });
  const l = parsed.data;

  let saved: { id: string; isNew: boolean };
  try {
    saved = await saveOwnerLead(l);
  } catch (err) {
    console.error("[preinscription] enregistrement impossible", err);
    return NextResponse.json({ ok: false, errors: { form: "Une erreur est survenue. Réessayez dans un instant." } }, { status: 500 });
  }

  // La fiche est enregistrée : un échec d'e-mail ne la fait pas perdre (visible dans /admin/candidats).
  const mail = {
    fullName: l.fullName,
    company: l.company,
    phone: l.phone,
    email: l.email,
    locality: l.locality,
    vehicleType: labelOf(LEAD_VEHICLE_TYPES, l.vehicleType).toLowerCase(),
    vehicleCount: l.vehicleCount,
    kmPerDay: labelOf(LEAD_KM_RANGES, l.kmPerDay),
    sector: labelOf(LEAD_SECTORS, l.sector),
    source: sourceLabel(l),
  };
  const ops = process.env.ADSMOVE_OPS_EMAIL ?? process.env.ADSMOVE_SALES_EMAIL ?? "contact@adsauto.be";
  await Promise.all([
    sendQuietly("candidat propriétaire (équipe)", () => ownerLeadInternalEmail({ ...mail, to: ops, isNew: saved.isNew })),
    // Un renvoi du même formulaire ne redéclenche pas la confirmation (évite d'inonder une adresse saisie par un tiers).
    saved.isNew ? sendQuietly("candidat propriétaire (confirmation)", () => ownerLeadConfirmationEmail(mail)) : Promise.resolve(),
  ]);
  return NextResponse.json({ ok: true });
}
