import "server-only";
import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { getDb, schema as s } from "./db";
import type { OwnerLeadEvent } from "./db/schema";
import { sourceLabel, type OwnerLeadInput } from "./owner-leads";

/** Nombre d'événements gardés dans le journal automatique d'un candidat. */
export const OWNER_LEAD_MAX_EVENTS = 10;

/** Ajoute un événement au journal automatique (jamais à la note de l'admin), en gardant les plus récents. */
export function appendLeadEvent(events: OwnerLeadEvent[] | null | undefined, text: string, at = new Date()): OwnerLeadEvent[] {
  return [...(events ?? []), { at: at.toISOString(), text: text.slice(0, 500) }].slice(-OWNER_LEAD_MAX_EVENTS);
}

/**
 * Enregistre une pré-inscription. Une adresse déjà connue (candidat encore ouvert) ne crée pas de doublon :
 * la fiche et la note de l'admin restent intactes (personne ne peut les écraser en connaissant l'adresse),
 * le renvoi est ajouté au journal automatique et une provenance manquante est complétée.
 */
export async function saveOwnerLead(l: OwnerLeadInput): Promise<{ id: string; isNew: boolean }> {
  const db = await getDb();
  const existing = await db.query.ownerLeads.findFirst({
    where: and(eq(s.ownerLeads.email, l.email), inArray(s.ownerLeads.status, ["nouveau", "contacte"])),
    orderBy: desc(s.ownerLeads.createdAt),
  });
  if (existing) {
    const resent = `Formulaire renvoyé : ${l.fullName} · ${l.phone} · ${l.locality} · ${l.vehicleCount} × ${l.vehicleType} (${l.vehicleMake} ${l.vehicleModel}, ${l.placements.length} emplacements) · ${sourceLabel(l)}`;
    await db
      .update(s.ownerLeads)
      .set({
        utmSource: existing.utmSource ?? l.utmSource,
        utmCampaign: existing.utmCampaign ?? l.utmCampaign,
        utmContent: existing.utmContent ?? l.utmContent,
        ref: existing.ref ?? l.ref,
        events: appendLeadEvent(existing.events, resent),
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
      vehicleMake: l.vehicleMake,
      vehicleModel: l.vehicleModel,
      vehicleColor: l.vehicleColor,
      placements: l.placements,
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
 * Seulement si Auth0 a vérifié l'adresse : sinon n'importe qui pourrait « prendre » le candidat d'un autre en créant
 * un compte avec son adresse. Adresse non vérifiée : statut et liaison inchangés, un événement est noté au journal.
 * Ne touche pas aux candidats déjà plus loin (véhicule validé) ni écartés. Ne fait jamais échouer l'inscription.
 * Renvoie le nombre de fiches reliées.
 */
export async function linkOwnerLeadToProvider(o: { email: string; providerId: string; emailVerified: boolean }): Promise<number> {
  try {
    const db = await getDb();
    const match = and(sql`lower(${s.ownerLeads.email}) = ${o.email.trim().toLowerCase()}`, inArray(s.ownerLeads.status, ["nouveau", "contacte"]));
    if (o.emailVerified) {
      const rows = await db.update(s.ownerLeads).set({ status: "compte-cree", providerId: o.providerId, updatedAt: new Date() }).where(match).returning({ id: s.ownerLeads.id });
      return rows.length;
    }
    const leads = await db.select({ id: s.ownerLeads.id, events: s.ownerLeads.events }).from(s.ownerLeads).where(match);
    for (const l of leads) {
      await db
        .update(s.ownerLeads)
        .set({ events: appendLeadEvent(l.events, "Compte prestataire créé avec cette adresse, non vérifiée par Auth0 : fiche non reliée."), updatedAt: new Date() })
        .where(eq(s.ownerLeads.id, l.id));
    }
    return 0;
  } catch (err) {
    console.error("[candidats] liaison au compte impossible", err);
    return 0;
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

/**
 * Pré-inscription rattachée à ce compte prestataire (la plus récente), pour pré-remplir « Mettre un véhicule en ligne ».
 * Seules les fiches reliées après vérification de l'adresse (linkOwnerLeadToProvider) portent un providerId.
 */
export async function ownerLeadVehicleFor(providerId: string) {
  const db = await getDb();
  const lead = await db.query.ownerLeads.findFirst({ where: eq(s.ownerLeads.providerId, providerId), orderBy: desc(s.ownerLeads.createdAt) });
  if (!lead) return null;
  return { type: lead.vehicleType, make: lead.vehicleMake, model: lead.vehicleModel, color: lead.vehicleColor, placements: lead.placements ?? [], locality: lead.locality };
}
