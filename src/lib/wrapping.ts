import "server-only";
import { randomBytes } from "node:crypto";
import { and, eq, inArray, ne } from "drizzle-orm";
import { getDb, schema as s } from "./db";
import { todayBrussels } from "./format";
import { putFile } from "./storage";
import { sendEmail } from "./email/send";
import { campaignStartedEmail, wrapAppointmentEmail, wrapDoneInternalEmail, wrapJobEmail, type WrapJob } from "./email/sales-templates";
import { addDays } from "./format";
import { colorLabel, kindLabel, wrapPlacementInstruction } from "./vehicle-options";

/**
 * Flocage : Ads Auto envoie un floqueur partenaire poser la campagne sur chaque véhicule.
 * Fiche d'intervention par lien personnel (/flocage/<jeton>) : le floqueur voit les visuels et valide la pose avec des photos.
 */

export const OPS_INBOX = process.env.ADSMOVE_OPS_EMAIL ?? process.env.ADSMOVE_SALES_EMAIL ?? "contact@adsauto.be";

export const WRAP_STATUS = {
  "a-planifier": { label: "À planifier", cls: "bg-danger-soft text-danger" },
  planifie: { label: "Planifié", cls: "bg-brand-soft text-brand" },
  pose: { label: "Posé", cls: "bg-ok-soft text-ok" },
  retire: { label: "Retiré", cls: "bg-line-soft text-muted" },
} as const;

/* ---------- Fichiers (visuels de la marque, photos de pose) ---------- */

export const ARTWORK_TYPES: Record<string, string> = {
  "application/pdf": "pdf",
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "application/postscript": "ai",
  "application/illustrator": "ai",
  "application/zip": "zip",
  "application/x-zip-compressed": "zip",
};
export const PHOTO_TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
export const MAX_ARTWORK_BYTES = 25 * 1024 * 1024;
export const MAX_PHOTO_BYTES = 10 * 1024 * 1024;

/** Nom de fichier sûr pour une clé de stockage. */
export function safeName(name: string, ext: string) {
  const base = name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/\.[^.]+$/, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return `${base || "fichier"}-${randomBytes(3).toString("hex")}.${ext}`;
}

/** Enregistre les visuels envoyés par la marque. Renvoie les clés ajoutées, ou une erreur lisible. */
export async function storeArtwork(campaignId: string, files: File[]): Promise<{ keys: string[] } | { error: string }> {
  const keys: string[] = [];
  for (const f of files.slice(0, 10)) {
    const ext = ARTWORK_TYPES[f.type] ?? (/\.(ai|eps)$/i.test(f.name) ? "ai" : undefined);
    if (!ext) return { error: `« ${f.name} » : format non accepté (PDF, AI, PNG, JPG, ZIP).` };
    if (f.size > MAX_ARTWORK_BYTES) return { error: `« ${f.name} » dépasse 25 Mo : envoyez un lien WeTransfer à notre adresse.` };
    keys.push(await putFile(`visuels/${campaignId}/${safeName(f.name, ext)}`, new Uint8Array(await f.arrayBuffer()), f.type || "application/octet-stream"));
  }
  return { keys };
}

/**
 * Nature du travail affichée au floqueur. Quand le propriétaire a restreint les emplacements, « Flocage complet »
 * (valeur par défaut d'une commande) ne doit jamais laisser croire que tout le véhicule peut être couvert.
 */
export function wrapWork(wrap: string | null, restricted: boolean) {
  const w = wrap ?? "Flocage complet";
  return restricted ? `${w}, limité aux emplacements autorisés par le propriétaire` : w;
}

/* ---------- Planification ---------- */

/** Mission du floqueur (contenu des e-mails de flocage), une fois la pose planifiée. */
export async function loadWrapJob(campaignId: string, vehicleId: string): Promise<WrapJob | null> {
  const db = await getDb();
  const link = await db.query.campaignVehicles.findFirst({
    where: and(eq(s.campaignVehicles.campaignId, campaignId), eq(s.campaignVehicles.vehicleId, vehicleId)),
    with: { campaign: { with: { brand: true } }, vehicle: true, wrapper: true },
  });
  if (!link?.wrapper || !link.wrapScheduledAt || !link.wrapToken) return null;
  const p = link.vehicle.providerId ? await db.query.providers.findFirst({ where: eq(s.providers.id, link.vehicle.providerId) }) : null;
  const placed = wrapPlacementInstruction(link.vehicle.placements, link.vehicle.kind);
  return {
    token: link.wrapToken,
    brand: link.campaign.brand.name,
    campaignRef: link.campaign.contractRef,
    wrap: wrapWork(link.campaign.wrap, placed.restricted),
    vehicle: {
      code: link.vehicle.code,
      model: link.vehicle.model,
      plate: link.vehicle.plate,
      color: link.vehicle.color ? colorLabel(link.vehicle.color) : null,
      type: kindLabel(link.vehicle.kind),
      placements: placed.text,
    },
    owner: { name: p ? `${p.firstName} ${p.lastName}` : link.vehicle.ownerLabel ?? "Propriétaire", phone: p?.phone ?? null, email: p?.email ?? "" },
    wrapper: { name: link.wrapper.company ? `${link.wrapper.name} (${link.wrapper.company})` : link.wrapper.name, email: link.wrapper.email, phone: link.wrapper.phone },
    scheduledAt: link.wrapScheduledAt,
    address: link.wrapAddress ?? "",
    notes: link.wrapNotes,
  };
}

/** Planifie (ou replanifie) la pose et prévient le floqueur et le propriétaire. */
export async function scheduleWrap(
  campaignId: string,
  vehicleId: string,
  v: { wrapperId: string; scheduledAt: Date; address: string; costCents: number | null; notes: string | null },
) {
  const db = await getDb();
  const link = await db.query.campaignVehicles.findFirst({ where: and(eq(s.campaignVehicles.campaignId, campaignId), eq(s.campaignVehicles.vehicleId, vehicleId)) });
  if (!link) return { error: "Véhicule absent de la campagne." };
  if (link.wrapStatus === "pose" || link.wrapStatus === "retire") return { error: "Flocage déjà posé." };
  await db
    .update(s.campaignVehicles)
    .set({
      wrapStatus: "planifie",
      wrapperId: v.wrapperId,
      wrapScheduledAt: v.scheduledAt,
      wrapAddress: v.address,
      wrapCostCents: v.costCents,
      wrapNotes: v.notes,
      wrapToken: link.wrapToken ?? randomBytes(18).toString("base64url"),
    })
    .where(and(eq(s.campaignVehicles.campaignId, campaignId), eq(s.campaignVehicles.vehicleId, vehicleId)));
  const job = await loadWrapJob(campaignId, vehicleId);
  if (!job) return { error: "Planification incomplète." };
  const sends = [sendEmail(wrapJobEmail(job))];
  if (job.owner.email) sends.push(sendEmail(wrapAppointmentEmail(job)));
  const results = await Promise.all(sends);
  return { ok: true as const, emailed: results.filter((r) => r.sent).length, dryRun: results.some((r) => r.dryRun) };
}

/* ---------- Fiche d'intervention du floqueur ---------- */

export async function getWrapJobByToken(token: string) {
  if (!/^[A-Za-z0-9_-]{16,40}$/.test(token)) return null;
  const db = await getDb();
  const link = await db.query.campaignVehicles.findFirst({
    where: eq(s.campaignVehicles.wrapToken, token),
    with: { campaign: { with: { brand: true } }, vehicle: true, wrapper: true },
  });
  if (!link || link.campaign.status === "annulee") return null;
  const p = link.vehicle.providerId ? await db.query.providers.findFirst({ where: eq(s.providers.id, link.vehicle.providerId) }) : null;
  return { link, campaign: link.campaign, brand: link.campaign.brand, vehicle: link.vehicle, wrapper: link.wrapper, provider: p ?? null };
}

/** Pose validée (par le floqueur avec photos, ou par l'admin). */
export async function completeWrap(campaignId: string, vehicleId: string, photos: File[], by: string) {
  const db = await getDb();
  const link = await db.query.campaignVehicles.findFirst({
    where: and(eq(s.campaignVehicles.campaignId, campaignId), eq(s.campaignVehicles.vehicleId, vehicleId)),
    with: { campaign: { with: { brand: true } }, vehicle: true },
  });
  if (!link) return { error: "Intervention introuvable." };
  if (link.wrapStatus === "pose") return { ok: true as const };

  const keys: string[] = [];
  for (const f of photos.slice(0, 6)) {
    const ext = PHOTO_TYPES[f.type];
    if (!ext) return { error: `« ${f.name} » : photo JPG, PNG ou WEBP attendue.` };
    if (f.size > MAX_PHOTO_BYTES) return { error: `« ${f.name} » dépasse 10 Mo.` };
    keys.push(await putFile(`flocage/${campaignId}/${link.vehicle.code.toLowerCase()}-${safeName(f.name, ext)}`, new Uint8Array(await f.arrayBuffer()), f.type));
  }

  const today = todayBrussels();
  await db
    .update(s.campaignVehicles)
    .set({
      wrapStatus: "pose",
      wrappedOn: today,
      removalOn: link.campaign.status === "active" ? link.campaign.endDate : link.removalOn,
      photoDue: addDays(today, 30),
      wrapPhotoKeys: [...link.wrapPhotoKeys, ...keys],
    })
    .where(and(eq(s.campaignVehicles.campaignId, campaignId), eq(s.campaignVehicles.vehicleId, vehicleId)));

  const remaining = await db
    .select({ v: s.campaignVehicles.vehicleId })
    .from(s.campaignVehicles)
    .where(and(eq(s.campaignVehicles.campaignId, campaignId), inArray(s.campaignVehicles.wrapStatus, ["a-planifier", "planifie"])));
  const linked = await db.select({ n: s.campaignVehicles.vehicleId }).from(s.campaignVehicles).where(eq(s.campaignVehicles.campaignId, campaignId));
  const allDone = remaining.length === 0 && linked.length >= link.campaign.vehicleCount;

  await sendEmail(
    wrapDoneInternalEmail({ brand: link.campaign.brand.name, campaignRef: link.campaign.contractRef, vehicle: `${link.vehicle.code} · ${link.vehicle.model}`, wrapper: by, photos: keys.length, allDone }, OPS_INBOX),
  );
  return { ok: true as const, allDone };
}

/** Démarre la campagne (flocages posés) : dates de campagne, dates de retrait, e-mail à la marque. */
export async function startCampaign(campaignId: string) {
  const db = await getDb();
  const c = await db.query.campaigns.findFirst({ where: eq(s.campaigns.id, campaignId), with: { brand: { with: { owner: true } } } });
  if (!c || c.status !== "en-preparation") return { error: "La campagne n'est pas prête à démarrer." };
  const fleet = await db.select({ st: s.campaignVehicles.wrapStatus }).from(s.campaignVehicles).where(eq(s.campaignVehicles.campaignId, campaignId));
  if (fleet.length < c.vehicleCount) return { error: `Il manque ${c.vehicleCount - fleet.length} véhicule(s) dans la campagne.` };
  if (fleet.some((f) => f.st !== "pose")) return { error: "Tous les flocages doivent être posés avant de démarrer." };
  // Un véhicule ne roule jamais pour deux vraies campagnes actives en même temps (un seul flocage, km non partagés).
  const [busy] = await db
    .select({ code: s.vehicles.code, ref: s.campaigns.contractRef })
    .from(s.campaignVehicles)
    .innerJoin(s.campaigns, eq(s.campaigns.id, s.campaignVehicles.campaignId))
    .innerJoin(s.vehicles, eq(s.vehicles.id, s.campaignVehicles.vehicleId))
    .where(
      and(
        inArray(s.campaignVehicles.vehicleId, db.select({ v: s.campaignVehicles.vehicleId }).from(s.campaignVehicles).where(eq(s.campaignVehicles.campaignId, campaignId))),
        ne(s.campaigns.id, campaignId),
        eq(s.campaigns.status, "active"),
        eq(s.campaigns.isTest, false),
        ne(s.campaignVehicles.wrapStatus, "retire"),
      ),
    )
    .limit(1);
  if (busy) return { error: `${busy.code} roule encore pour la campagne ${busy.ref} : terminez-la (ou retirez son flocage) avant de démarrer.` };
  const start = todayBrussels();
  const end = addDays(start, c.months * 30 - 1);
  await db.update(s.campaigns).set({ status: "active", startDate: start, endDate: end }).where(eq(s.campaigns.id, campaignId));
  await db
    .update(s.campaignVehicles)
    .set({ removalOn: end })
    .where(and(eq(s.campaignVehicles.campaignId, campaignId), ne(s.campaignVehicles.wrapStatus, "retire")));
  const n = await db.select({ v: s.campaignVehicles.vehicleId }).from(s.campaignVehicles).where(eq(s.campaignVehicles.campaignId, campaignId));
  const to = c.reportRecipients.length ? c.reportRecipients : c.brand.owner?.email ? [c.brand.owner.email] : [];
  if (to.length) await sendEmail(campaignStartedEmail({ brand: c.brand.name, contractRef: c.contractRef, start, end, vehicles: n.length }, to));
  return { ok: true as const };
}

/** Retrait du flocage en fin de campagne : le véhicule redevient disponible. */
export async function markWrapRemoved(campaignId: string, vehicleId: string) {
  const db = await getDb();
  await db
    .update(s.campaignVehicles)
    .set({ wrapStatus: "retire", removalOn: todayBrussels() })
    .where(and(eq(s.campaignVehicles.campaignId, campaignId), eq(s.campaignVehicles.vehicleId, vehicleId)));
  const stillActive = await db
    .select({ c: s.campaigns.id })
    .from(s.campaignVehicles)
    .innerJoin(s.campaigns, eq(s.campaigns.id, s.campaignVehicles.campaignId))
    .where(and(eq(s.campaignVehicles.vehicleId, vehicleId), ne(s.campaignVehicles.wrapStatus, "retire"), inArray(s.campaigns.status, ["active", "en-preparation"])));
  if (!stillActive.length) await db.update(s.vehicles).set({ status: "disponible" }).where(eq(s.vehicles.id, vehicleId));
}
