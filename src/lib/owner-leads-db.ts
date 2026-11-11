import "server-only";
import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { getDb, schema as s } from "./db";
import { sourceLabel, type OwnerLeadInput } from "./owner-leads";

/**
 * Enregistre une pré-inscription. Une adresse déjà connue (candidat encore ouvert) ne crée pas de doublon :
 * la fiche existante est gardée telle quelle (personne ne peut l'écraser en connaissant l'adresse),
 * le nouvel envoi est ajouté à la note et une provenance manquante est complétée.
 */
export async function saveOwnerLead(l: OwnerLeadInput): Promise<{ id: string; isNew: boolean }> {
  const db = await getDb();
  const existing = await db.query.ownerLeads.findFirst({
    where: and(eq(s.ownerLeads.email, l.email), inArray(s.ownerLeads.status, ["nouveau", "contacte"])),
    orderBy: desc(s.ownerLeads.createdAt),
  });
  if (existing) {
    const stamp = new Date().toLocaleDateString("fr-BE", { timeZone: "Europe/Brussels" });
    const resent = `Formulaire renvoyé le ${stamp} : ${l.fullName} · ${l.phone} · ${l.locality} · ${l.vehicleCount} × ${l.vehicleType} · ${sourceLabel(l)}`;
    await db
      .update(s.ownerLeads)
      .set({
        utmSource: existing.utmSource ?? l.utmSource,
        utmCampaign: existing.utmCampaign ?? l.utmCampaign,
        utmContent: existing.utmContent ?? l.utmContent,
        ref: existing.ref ?? l.ref,
        note: [existing.note, resent].filter(Boolean).join("\n").slice(-4000),
        updatedAt: new Date(),
      })
      .where(eq(s.ownerLeads.id, existing.id));
    return { id: existing.id, isNew: false };
  }
  const [row] = await db
    .insert(s.ownerLeads)
    .values({
      fullName: l.fullName,
      company: l.company || null,
      phone: l.phone,
      email: l.email,
      locality: l.locality,
      vehicleType: l.vehicleType,
      vehicleCount: l.vehicleCount,
      kmPerDay: l.kmPerDay,
      sector: l.sector,
      utmSource: l.utmSource,
      utmCampaign: l.utmCampaign,
      utmContent: l.utmContent,
      ref: l.ref,
      consentAt: new Date(),
    })
    .returning({ id: s.ownerLeads.id });
  return { id: row!.id, isNew: true };
}

/**
 * Le candidat a créé son compte prestataire avec la même adresse : on relie la fiche et on passe à « compte créé ».
 * Ne touche pas aux candidats déjà plus loin (véhicule validé) ni écartés. Ne fait jamais échouer l'inscription.
 */
export async function linkOwnerLeadToProvider(email: string, providerId: string) {
  try {
    const db = await getDb();
    await db
      .update(s.ownerLeads)
      .set({ status: "compte-cree", providerId, updatedAt: new Date() })
      .where(and(sql`lower(${s.ownerLeads.email}) = ${email.trim().toLowerCase()}`, inArray(s.ownerLeads.status, ["nouveau", "contacte"])));
  } catch (err) {
    console.error("[candidats] liaison au compte impossible", err);
  }
}

/** Un véhicule du prestataire vient d'être validé : ses fiches candidat passent à « véhicule validé ». */
export async function markOwnerLeadVehicleValidated(providerId: string) {
  try {
    const db = await getDb();
    await db
      .update(s.ownerLeads)
      .set({ status: "vehicule-valide", updatedAt: new Date() })
      .where(and(eq(s.ownerLeads.providerId, providerId), eq(s.ownerLeads.status, "compte-cree")));
  } catch (err) {
    console.error("[candidats] statut « véhicule validé » non posé", err);
  }
}
