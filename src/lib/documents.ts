import "server-only";
import { randomUUID } from "node:crypto";
import { and, asc, desc, eq, inArray, isNotNull, isNull, lt, or, sql } from "drizzle-orm";
import { getDb, schema as s } from "./db";
import { deleteFile, getFile, putFile } from "./storage";
import { sendEmail } from "./email/send";
import { documentReviewedEmail } from "./email/document-templates";

/**
 * Documents des propriétaires : pièce d'identité, certificat d'immatriculation, attestation d'assurance.
 * But : vérifier que la personne est bien le titulaire (ou l'utilisateur autorisé) du véhicule et qu'il est assuré.
 *
 * RGPD / droit belge :
 * - la pièce d'identité n'est gardée que le temps de la vérification : fichier supprimé dès la décision
 *   (vérifiée ou refusée), ou 30 jours après l'envoi sans décision (purge quotidienne) ;
 * - le numéro de registre national ne doit pas nous parvenir (loi du 8 août 1983) : le propriétaire le masque ;
 * - certificat et assurance : gardés pendant la collaboration, le propriétaire peut les remplacer ou les supprimer ;
 * - fichiers servis uniquement à Ads Auto (admin) et au propriétaire lui-même (/documents/<id>), jamais aux marques.
 */

export type DocKind = (typeof s.documentKindEnum.enumValues)[number];
export type DocStatus = (typeof s.documentStatusEnum.enumValues)[number];
export type DocState = DocStatus | "a-envoyer";
export type ProviderDocument = typeof s.providerDocuments.$inferSelect;

export const DOC_KINDS: Record<DocKind, { label: string; scope: "personne" | "vehicule"; hint: string }> = {
  "piece-identite": {
    label: "Pièce d'identité",
    scope: "personne",
    hint: "Carte d'identité, passeport ou titre de séjour : pour vérifier que vous êtes bien la personne qui inscrit le véhicule.",
  },
  "certificat-immatriculation": {
    label: "Certificat d'immatriculation",
    scope: "vehicule",
    hint: "La carte grise du véhicule (les deux volets) : elle montre que vous en êtes le titulaire ou l'utilisateur.",
  },
  assurance: {
    label: "Attestation d'assurance",
    scope: "vehicule",
    hint: "La carte verte ou l'attestation de votre assureur, en cours de validité.",
  },
};
export const DOC_KIND_IDS = Object.keys(DOC_KINDS) as DocKind[];
export const isDocKind = (v: unknown): v is DocKind => typeof v === "string" && v in DOC_KINDS;

/** Libellés côté propriétaire. */
export const DOC_STATE: Record<DocState, { label: string; cls: string }> = {
  "a-envoyer": { label: "À envoyer", cls: "bg-brand-soft text-brand" },
  "a-verifier": { label: "En vérification", cls: "bg-band-soft text-band" },
  verifie: { label: "Vérifié", cls: "bg-ok-soft text-ok" },
  refuse: { label: "Refusé", cls: "bg-danger-soft text-danger" },
};
/** Libellés côté Ads Auto. */
export const DOC_STATE_ADMIN: Record<DocState, { label: string; cls: string }> = {
  "a-envoyer": { label: "Manquant", cls: "bg-line-soft text-muted" },
  "a-verifier": { label: "À vérifier", cls: "bg-danger-soft text-danger" },
  verifie: { label: "Vérifié", cls: "bg-ok-soft text-ok" },
  refuse: { label: "Refusé", cls: "bg-line-soft text-muted" },
};

/** Types acceptés → extension. Le type réel est lu dans les premiers octets du fichier. */
export const DOC_TYPES = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "application/pdf": "pdf" } as const;
export type DocType = keyof typeof DOC_TYPES;
export const MAX_DOC_BYTES = 10 * 1024 * 1024;
/** Pièce d'identité jamais vérifiée : fichier supprimé après ce délai. */
export const ID_RETENTION_DAYS = 30;
export const AUTO_DELETED_REASON = `Non vérifiée dans les ${ID_RETENTION_DAYS} jours : supprimée automatiquement. Merci de l'envoyer à nouveau.`;

/** Signature du fichier (« magic numbers ») : on ne se fie pas au type déclaré par le navigateur. */
export function sniffDocumentType(b: Uint8Array): DocType | null {
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b.length >= 8 && [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((x, i) => b[i] === x)) return "image/png";
  const ascii = (from: number, to: number) => String.fromCharCode(...b.subarray(from, to));
  if (b.length >= 12 && ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return "image/webp";
  if (b.length >= 5 && ascii(0, 5) === "%PDF-") return "application/pdf";
  return null;
}

const isDocType = (t: string): t is DocType => t in DOC_TYPES;

/** Document courant d'un emplacement (le plus récent). */
function pick(docs: ProviderDocument[], kind: DocKind, vehicleId: string | null) {
  return docs
    .filter((d) => d.kind === kind && (d.vehicleId ?? null) === vehicleId)
    .sort((a, b) => b.uploadedAt.getTime() - a.uploadedAt.getTime())[0] ?? null;
}

/* ---------- Lecture ---------- */

export async function listProviderDocuments(providerId: string) {
  const db = await getDb();
  return db.select().from(s.providerDocuments).where(eq(s.providerDocuments.providerId, providerId)).orderBy(desc(s.providerDocuments.uploadedAt));
}

export type SlotVehicle = { id: string; code: string; model: string; plate: string | null; status: string };
export type DocSlot = { kind: DocKind; vehicle: SlotVehicle | null; doc: ProviderDocument | null; state: DocState };

/** Documents attendus : la pièce d'identité, puis certificat et assurance de chaque véhicule (sauf refusé). */
export function documentSlots(vehicles: SlotVehicle[], docs: ProviderDocument[]): DocSlot[] {
  const slot = (kind: DocKind, vehicle: SlotVehicle | null): DocSlot => {
    const doc = pick(docs, kind, vehicle?.id ?? null);
    return { kind, vehicle, doc, state: doc?.status ?? "a-envoyer" };
  };
  return [
    slot("piece-identite", null),
    ...vehicles.filter((v) => v.status !== "refuse").flatMap((v) => [slot("certificat-immatriculation", v), slot("assurance", v)]),
  ];
}

export function summarize(slots: DocSlot[]) {
  return {
    total: slots.length,
    verified: slots.filter((x) => x.state === "verifie").length,
    toReview: slots.filter((x) => x.state === "a-verifier").length,
    refused: slots.filter((x) => x.state === "refuse").length,
    missing: slots.filter((x) => x.state === "a-envoyer").length,
  };
}

export type VehicleDocStates = { identity: DocState; registration: DocState; insurance: DocState; allVerified: boolean };

/** État des 3 documents utiles à chaque véhicule (identité du propriétaire + documents du véhicule). */
export async function docStatesForVehicles(rows: { id: string; providerId: string | null }[]) {
  const out = new Map<string, VehicleDocStates>();
  if (!rows.length) return out;
  const db = await getDb();
  const providerIds = [...new Set(rows.map((r) => r.providerId).filter((x): x is string => Boolean(x)))];
  const docs = await db
    .select()
    .from(s.providerDocuments)
    .where(
      or(
        inArray(s.providerDocuments.vehicleId, rows.map((r) => r.id)),
        providerIds.length ? and(isNull(s.providerDocuments.vehicleId), inArray(s.providerDocuments.providerId, providerIds)) : sql`false`,
      ),
    );
  for (const r of rows) {
    const identity = r.providerId ? pick(docs.filter((d) => d.providerId === r.providerId), "piece-identite", null)?.status ?? "a-envoyer" : "a-envoyer";
    const registration = pick(docs, "certificat-immatriculation", r.id)?.status ?? "a-envoyer";
    const insurance = pick(docs, "assurance", r.id)?.status ?? "a-envoyer";
    out.set(r.id, { identity, registration, insurance, allVerified: [identity, registration, insurance].every((x) => x === "verifie") });
  }
  return out;
}

/** Documents en attente de décision (pastille du back-office). */
export async function countDocumentsToReview() {
  const db = await getDb();
  const [row] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(s.providerDocuments)
    .where(and(eq(s.providerDocuments.status, "a-verifier"), isNotNull(s.providerDocuments.fileKey)));
  return row?.n ?? 0;
}

/** Liste des propriétaires pour le back-office, avec le nombre de véhicules et l'état de leurs documents. */
export async function listProvidersForAdmin() {
  const db = await getDb();
  const [providers, vehicles, docs] = await Promise.all([
    db.select({ p: s.providers, accountEmail: s.users.email }).from(s.providers).leftJoin(s.users, eq(s.users.id, s.providers.userId)).orderBy(asc(s.providers.lastName), asc(s.providers.firstName)),
    db.select({ id: s.vehicles.id, code: s.vehicles.code, model: s.vehicles.model, plate: s.vehicles.plate, status: s.vehicles.status, providerId: s.vehicles.providerId }).from(s.vehicles).where(isNotNull(s.vehicles.providerId)),
    db.select().from(s.providerDocuments),
  ]);
  return providers.map(({ p, accountEmail }) => {
    const vs = vehicles.filter((v) => v.providerId === p.id);
    const slots = documentSlots(vs, docs.filter((d) => d.providerId === p.id));
    return { provider: p, hasAccount: Boolean(p.userId), accountEmail, vehicles: vs, slots, summary: summarize(slots) };
  });
}

/** Adresse e-mail des administrateurs qui ont traité les documents (affichage « vérifié par »). */
export async function reviewerEmails(docs: ProviderDocument[]) {
  const ids = [...new Set(docs.map((d) => d.reviewedBy).filter((x): x is string => Boolean(x)))];
  if (!ids.length) return new Map<string, string>();
  const db = await getDb();
  const rows = await db.select({ id: s.users.id, email: s.users.email }).from(s.users).where(inArray(s.users.id, ids));
  return new Map(rows.map((r) => [r.id, r.email]));
}

/** Fiche propriétaire du back-office : véhicules, documents attendus et leur état. */
export async function providerDocumentsForAdmin(providerId: string) {
  const db = await getDb();
  const [vehicles, docs] = await Promise.all([
    db
      .select({ id: s.vehicles.id, code: s.vehicles.code, model: s.vehicles.model, plate: s.vehicles.plate, status: s.vehicles.status })
      .from(s.vehicles)
      .where(eq(s.vehicles.providerId, providerId))
      .orderBy(asc(s.vehicles.code)),
    listProviderDocuments(providerId),
  ]);
  const slots = documentSlots(vehicles, docs);
  return { vehicles, slots, summary: summarize(slots), reviewers: await reviewerEmails(docs) };
}

/* ---------- Envoi par le propriétaire ---------- */

export type DocResult = { ok: true; id: string } | { error: string };

export async function uploadDocument(input: { providerId: string; kind: unknown; vehicleId: string | null; file: unknown }): Promise<DocResult> {
  const { providerId, kind, file } = input;
  if (!isDocKind(kind)) return { error: "Type de document inconnu." };
  const db = await getDb();

  let vehicleId: string | null = null;
  if (DOC_KINDS[kind].scope === "vehicule") {
    if (!input.vehicleId || !/^[0-9a-f-]{36}$/i.test(input.vehicleId)) return { error: "Choisissez le véhicule concerné." };
    const v = await db.query.vehicles.findFirst({ where: and(eq(s.vehicles.id, input.vehicleId), eq(s.vehicles.providerId, providerId)), columns: { id: true } });
    if (!v) return { error: "Véhicule introuvable." };
    vehicleId = v.id;
  }

  if (!(file instanceof File) || file.size === 0) return { error: "Choisissez un fichier (photo ou PDF)." };
  if (file.size > MAX_DOC_BYTES) return { error: "Le fichier dépasse 10 Mo : reprenez la photo en qualité normale ou envoyez un PDF plus léger." };
  if (!isDocType(file.type)) return { error: "Format non accepté : photo JPG, PNG ou WEBP, ou PDF." };
  const bytes = new Uint8Array(await file.arrayBuffer());
  const type = sniffDocumentType(bytes);
  if (!type) return { error: "Le fichier ne ressemble pas à une photo ou à un PDF valide." };

  const existing = await db
    .select()
    .from(s.providerDocuments)
    .where(
      and(
        eq(s.providerDocuments.providerId, providerId),
        eq(s.providerDocuments.kind, kind),
        vehicleId ? eq(s.providerDocuments.vehicleId, vehicleId) : isNull(s.providerDocuments.vehicleId),
      ),
    )
    .orderBy(desc(s.providerDocuments.uploadedAt));
  if (kind === "piece-identite" && existing[0]?.status === "verifie") return { error: "Votre pièce d'identité est déjà vérifiée : inutile de la renvoyer." };

  // Clé non devinable, sans nom de fichier d'origine (il contient souvent le nom de la personne).
  const key = await putFile(`docs/${providerId}/${randomUUID()}.${DOC_TYPES[type]}`, bytes, type);
  const values = {
    status: "a-verifier" as const,
    fileKey: key,
    contentType: type,
    size: bytes.byteLength,
    uploadedAt: new Date(),
    reviewedAt: null,
    reviewedBy: null,
    refusalReason: null,
    fileDeletedAt: null,
  };
  let id: string;
  const [current, ...older] = existing;
  if (current) {
    await db.update(s.providerDocuments).set(values).where(eq(s.providerDocuments.id, current.id));
    id = current.id;
  } else {
    const [row] = await db.insert(s.providerDocuments).values({ providerId, vehicleId, kind, ...values }).returning({ id: s.providerDocuments.id });
    id = row!.id;
  }
  // Remplacement : l'ancien fichier (et d'éventuels doublons) disparaissent.
  for (const old of existing) if (old.fileKey) await removeFileQuietly(old.fileKey);
  if (older.length) await db.delete(s.providerDocuments).where(inArray(s.providerDocuments.id, older.map((d) => d.id)));
  return { ok: true, id };
}

/** Le propriétaire supprime un de ses documents (fichier et ligne). */
export async function deleteDocumentByOwner(providerId: string, docId: string): Promise<{ ok: true } | { error: string }> {
  if (!/^[0-9a-f-]{36}$/i.test(docId)) return { error: "Document introuvable." };
  const db = await getDb();
  const doc = await db.query.providerDocuments.findFirst({ where: and(eq(s.providerDocuments.id, docId), eq(s.providerDocuments.providerId, providerId)) });
  if (!doc) return { error: "Document introuvable." };
  // Pièce d'identité vérifiée : il n'y a plus de fichier, seulement la trace du contrôle.
  if (doc.kind === "piece-identite" && !doc.fileKey) return { error: "Il n'y a plus de fichier à supprimer : nous ne gardons que la date de vérification." };
  if (doc.fileKey && !(await removeFileQuietly(doc.fileKey))) return { error: "Suppression impossible pour le moment : réessayez dans un instant." };
  await db.delete(s.providerDocuments).where(eq(s.providerDocuments.id, doc.id));
  return { ok: true };
}

async function removeFileQuietly(key: string) {
  try {
    await deleteFile(key);
    return true;
  } catch (err) {
    console.error(`[documents] suppression du fichier ${key} impossible (nouvel essai à la purge quotidienne) :`, err);
    return false;
  }
}

/* ---------- Vérification par Ads Auto ---------- */

export async function reviewDocument(input: { docId: string; reviewerId: string; decision: "verifie" | "refuse"; reason?: string | null }) {
  const { docId, reviewerId, decision } = input;
  if (!/^[0-9a-f-]{36}$/i.test(docId)) return { error: "Document introuvable." };
  const reason = (input.reason ?? "").trim().slice(0, 500);
  if (decision === "refuse" && reason.length < 3) return { error: "Indiquez le motif du refus : il est envoyé au propriétaire." };
  const db = await getDb();
  const doc = await db.query.providerDocuments.findFirst({ where: eq(s.providerDocuments.id, docId), with: { provider: true, vehicle: true } });
  if (!doc) return { error: "Document introuvable." };
  if (doc.status !== "a-verifier" || !doc.fileKey) return { error: "Ce document a déjà été traité." };

  // On « réserve » la décision (pas de double traitement), puis on supprime le fichier si nécessaire.
  const now = new Date();
  const claimed = await db
    .update(s.providerDocuments)
    .set({ status: decision, reviewedAt: now, reviewedBy: reviewerId, refusalReason: decision === "refuse" ? reason : null })
    .where(and(eq(s.providerDocuments.id, doc.id), eq(s.providerDocuments.status, "a-verifier")))
    .returning({ id: s.providerDocuments.id });
  if (!claimed.length) return { error: "Ce document a déjà été traité." };

  // Pièce d'identité : supprimée dès la décision. Document refusé : inutile de le garder.
  const removeNow = decision === "refuse" || doc.kind === "piece-identite";
  let fileDeleted = false;
  if (removeNow && (await removeFileQuietly(doc.fileKey))) {
    await db.update(s.providerDocuments).set({ fileKey: null, fileDeletedAt: new Date() }).where(eq(s.providerDocuments.id, doc.id));
    fileDeleted = true;
  }

  const mail = await sendEmail(
    documentReviewedEmail({
      to: doc.provider.email,
      firstName: doc.provider.firstName,
      kind: DOC_KINDS[doc.kind].label,
      vehicle: doc.vehicle ? `${doc.vehicle.model}${doc.vehicle.plate ? ` · ${doc.vehicle.plate}` : ""}` : null,
      decision,
      reason: decision === "refuse" ? reason : null,
      fileDeleted: removeNow,
    }),
  );
  return { ok: true as const, fileDeleted, emailed: mail.sent, dryRun: mail.dryRun };
}

/* ---------- Purge quotidienne (cron) ---------- */

/**
 * - pièces d'identité restées sans décision plus de 30 jours : fichier supprimé, document marqué « refusé » avec le motif ;
 * - fichiers qui auraient dû disparaître (identité décidée, document refusé) mais dont la suppression avait échoué.
 */
export async function purgeExpiredDocuments(now = new Date()) {
  const db = await getDb();
  const cutoff = new Date(now.getTime() - ID_RETENTION_DAYS * 86_400_000);
  const d = s.providerDocuments;

  const expired = await db
    .select({ id: d.id, fileKey: d.fileKey })
    .from(d)
    .where(and(eq(d.kind, "piece-identite"), eq(d.status, "a-verifier"), lt(d.uploadedAt, cutoff)));
  let identityExpired = 0;
  for (const doc of expired) {
    if (doc.fileKey && !(await removeFileQuietly(doc.fileKey))) continue;
    await db.update(d).set({ status: "refuse", refusalReason: AUTO_DELETED_REASON, fileKey: null, fileDeletedAt: now }).where(eq(d.id, doc.id));
    identityExpired++;
  }

  const leftovers = await db
    .select({ id: d.id, fileKey: d.fileKey })
    .from(d)
    .where(and(isNotNull(d.fileKey), or(eq(d.status, "refuse"), and(eq(d.kind, "piece-identite"), eq(d.status, "verifie")))));
  let filesCleaned = 0;
  for (const doc of leftovers) {
    if (!(await removeFileQuietly(doc.fileKey!))) continue;
    await db.update(d).set({ fileKey: null, fileDeletedAt: now }).where(eq(d.id, doc.id));
    filesCleaned++;
  }
  return { identityExpired, filesCleaned, before: cutoff.toISOString() };
}

/* ---------- Accès au fichier ---------- */

/** Fichier d'un document, si l'utilisateur y a droit : Ads Auto (admin) ou le propriétaire du document. */
export async function getDocumentFileFor(docId: string, user: { role: string | null; providerId: string | null } | null) {
  if (!user || !/^[0-9a-f-]{36}$/i.test(docId)) return null;
  if (user.role !== "admin" && !(user.role === "prestataire" && user.providerId)) return null;
  const db = await getDb();
  const doc = await db.query.providerDocuments.findFirst({ where: eq(s.providerDocuments.id, docId) });
  if (!doc?.fileKey) return null;
  if (user.role !== "admin" && doc.providerId !== user.providerId) return null;
  const bytes = await getFile(doc.fileKey);
  if (!bytes) return null;
  return { bytes, contentType: doc.contentType, ext: DOC_TYPES[doc.contentType as DocType] ?? "bin", kind: doc.kind };
}
