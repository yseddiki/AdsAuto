/**
 * Données de démonstration (entièrement fictives).
 * Les dates sont calculées par rapport au jour du chargement, pour qu'une campagne soit toujours « en cours ».
 */
import { createHash, randomUUID } from "node:crypto";
import { deflateSync } from "node:zlib";
import { eq, sql } from "drizzle-orm";
import type { PostgresJsDatabase } from "drizzle-orm/postgres-js";
import * as s from "./schema";
import { CITIES, SPACES_CONFIGURED } from "../config";
import { addDays, daysBetween, mondayOf, todayBrussels } from "../format";
import { DEFAULT_SURFACE_M2 } from "../vehicle-options";

type DB = PostgresJsDatabase<typeof s>;

export const DEMO_SUBS = { marque: "demo|marque", prestataire: "demo|prestataire", admin: "demo|admin" } as const;

/** Clé GPS du véhicule démo V001 (pour tester /api/gps). Uniquement sur les données de démonstration. */
export const DEMO_GPS_KEY = "gps_demo_master04";
/** Identifiant Traccar Client du véhicule démo V001 (pour tester /api/traccar/osmand). */
export const DEMO_TRACKING_ID = "am-demo-karim01";

function rng(seed: number) {
  let x = seed;
  return () => {
    x = (x * 1664525 + 1013904223) % 4294967296;
    return x / 4294967296;
  };
}

const VAN_MODELS = ["Renault Master", "VW Crafter", "Ford Transit", "Mercedes Sprinter", "Peugeot Boxer", "Citroën Jumper", "Ford Transit Custom", "Opel Movano", "Fiat Ducato"];
const TRUCK_MODELS = ["Iveco Daily 20 m³", "Renault Master 22 m³", "Mercedes Sprinter 20 m³", "Iveco Daily 18 m³", "MAN TGE 20 m³"];
const TRADES = ["Plombier", "Électricien", "Livreur indépendant", "Traiteur", "Menuisier", "Jardinier", "Chauffagiste", "Coursier", "Peintre", "Carreleur"];
const FIRST = ["Karim", "Sofia", "Luc", "Nadia", "Thomas", "Inès", "Bram", "Julie", "Mehdi", "Elise", "Pieter", "Amina"];
const MOVERS = ["Déménagements Van Ost", "Move & Co", "Déménag'Express", "Transports Lemaire", "BeMove"];

const P = {
  anderlecht: [50.8333, 4.307],
  midi: [50.8357, 4.3355],
  grandPlace: [50.8467, 4.3525],
  rueNeuve: [50.853, 4.356],
  nord: [50.8603, 4.3615],
  schaerbeek: [50.8676, 4.3737],
  flagey: [50.8275, 4.372],
  ixelles: [50.833, 4.366],
  etterbeek: [50.836, 4.389],
  woluwe: [50.845, 4.43],
  uccle: [50.803, 4.337],
  forest: [50.81, 4.32],
  molenbeek: [50.855, 4.33],
  laeken: [50.88, 4.348],
  louise: [50.8275, 4.358],
  cinquantenaire: [50.8402, 4.393],
  e40: [50.865, 4.42],
} as const satisfies Record<string, [number, number]>;

const BXL_COMMUNES = [
  "Bruxelles-Ville", "Anderlecht", "Schaerbeek", "Ixelles", "Etterbeek", "Molenbeek", "Saint-Gilles", "Forest", "Uccle", "Laeken",
  "Woluwe-Saint-Lambert", "Woluwe-Saint-Pierre", "Evere", "Jette", "Koekelberg", "Saint-Josse", "Auderghem", "Watermael-Boitsfort", "Berchem-Sainte-Agathe",
];

/* ---------- Documents de démonstration ---------- */

function crc32(buf: Uint8Array) {
  let c = ~0;
  for (const byte of buf) {
    c ^= byte;
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return ~c >>> 0;
}

/** Petit PNG généré en mémoire (fond béton, bande bleue « B », cadre bordeaux) : aucune vraie pièce d'identité. */
export function demoDocumentPng(w = 320, h = 200) {
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (w * 3 + 1)] = 0;
    for (let x = 0; x < w; x++) {
      const border = x < 6 || y < 6 || x >= w - 6 || y >= h - 6;
      const band = !border && x < 40;
      const line = !border && !band && x > 60 && x < w - 30 && (y % 34 > 24 && y % 34 < 30);
      const [r, g, b] = border ? [0xa3, 0x19, 0x2f] : band ? [0x1d, 0x3c, 0x8f] : line ? [0xcf, 0xd1, 0xcb] : [0xe6, 0xe7, 0xe2];
      const o = y * (w * 3 + 1) + 1 + x * 3;
      raw[o] = r!;
      raw[o + 1] = g!;
      raw[o + 2] = b!;
    }
  }
  const chunk = (type: string, data: Buffer) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    const td = Buffer.concat([Buffer.from(type, "ascii"), data]);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(td));
    return Buffer.concat([len, td, crc]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr.set([8, 2, 0, 0, 0], 8); // 8 bits, RVB
  return new Uint8Array(
    Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk("IHDR", ihdr), chunk("IDAT", deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]),
  );
}

/**
 * Écrit un fichier de démonstration dans le stockage configuré (voir src/lib/storage.ts).
 * Pas d'appel à getDb() ici : le chargement de la démo a lieu pendant la connexion à la base.
 * Renvoie null si le fichier n'a pas pu être écrit (le document reste alors sans fichier).
 */
async function writeDemoFile(tx: Pick<DB, "insert">, key: string, body: Uint8Array, contentType: string) {
  const forced = process.env.FILE_STORAGE;
  const backend = forced === "spaces" || forced === "database" || forced === "disk" ? forced : SPACES_CONFIGURED ? "spaces" : process.env.DATABASE_URL ? "database" : "disk";
  try {
    if (backend === "database") {
      await tx.insert(s.storedFiles).values({ key, contentType, size: body.byteLength, data: body }).onConflictDoNothing();
    } else if (backend === "disk") {
      const fs = await import("node:fs/promises");
      const path = await import("node:path");
      const p = path.join(process.cwd(), ".data", "uploads", key);
      await fs.mkdir(path.dirname(p), { recursive: true });
      await fs.writeFile(p, body);
    } else {
      const { putFile } = await import("../storage");
      await putFile(key, body, contentType);
    }
    return key;
  } catch (err) {
    console.warn("[seed] fichier de démonstration non écrit :", err instanceof Error ? err.message : err);
    return null;
  }
}

export async function isEmpty(db: DB) {
  const rows = await db.select({ n: sql<number>`count(*)::int` }).from(s.vehicles);
  return (rows[0]?.n ?? 0) === 0;
}

export async function seedDemoIfEmpty(db: DB) {
  if (await isEmpty(db)) await seedDemo(db);
}

export async function seedDemo(db: DB, now = new Date()) {
  const r = rng(42);
  const pick = <T,>(arr: readonly T[]) => arr[Math.floor(r() * arr.length)];
  const today = todayBrussels(now);
  const start = addDays(mondayOf(today), -35); // 6e semaine de campagne
  const end = addDays(start, 13 * 7 - 1);
  const year = start.slice(0, 4);

  await db.transaction(async (tx) => {
    /* Comptes démo */
    const [uBrand, uProv, uAdmin] = await tx
      .insert(s.users)
      .values([
        { authSub: DEMO_SUBS.marque, email: "demo-marque@adsauto.be", name: "Démo Brasserie Nova", role: "marque" },
        { authSub: DEMO_SUBS.prestataire, email: "demo-prestataire@adsauto.be", name: "Karim D.", role: "prestataire" },
        { authSub: DEMO_SUBS.admin, email: "demo-admin@adsauto.be", name: "Admin démo", role: "admin" },
      ])
      .returning();

    const [brand] = await tx.insert(s.brands).values({ ownerUserId: uBrand.id, name: "Brasserie Nova" }).returning();
    const [lumen] = await tx.insert(s.brands).values({ name: "Café Lumen" }).returning();

    const provRows = await tx
      .insert(s.providers)
      .values([
        { userId: uProv.id, firstName: "Karim", lastName: "D.", email: "demo-prestataire@adsauto.be" },
        { firstName: "Sofia", lastName: "M.", email: "sofia@example.com" },
        { firstName: "Paul", lastName: "Van Ost", email: "contact@vanost.example", company: "Déménagements Van Ost" },
        { firstName: "Luc", lastName: "P.", email: "luc@example.com" },
        { firstName: "Nadia", lastName: "B.", email: "nadia@example.com" },
        { firstName: "Thomas", lastName: "V.", email: "thomas@example.com" },
      ])
      .returning();
    const [karim, sofia, vanost, luc, nadia, thomas] = provRows;

    /* 48 véhicules ; les 6 de la flotte de campagne sont fixés */
    const fleetDef: Record<string, Partial<typeof s.vehicles.$inferInsert>> = {
      V001: { model: "Renault Master", kind: "van", trade: "Plombier", ownerLabel: "Karim D.", providerId: karim.id, plate: "1-ABC-123", city: "Bruxelles", status: "en-campagne" },
      V002: { model: "Iveco Daily 20 m³", kind: "truck", trade: "Agence de déménagement", ownerLabel: "Déménagements Van Ost", providerId: vanost.id, city: "Bruxelles", status: "en-campagne" },
      V003: { model: "VW Crafter", kind: "van", trade: "Livreur indépendant", ownerLabel: "Sofia M.", providerId: sofia.id, city: "Bruxelles", status: "en-campagne" },
      V005: { model: "Ford Transit", kind: "van", trade: "Électricien", ownerLabel: "Luc P.", providerId: luc.id, city: "Bruxelles", status: "en-campagne" },
      V007: { model: "Mercedes Sprinter", kind: "van", trade: "Traiteur", ownerLabel: "Thomas V.", providerId: thomas.id, city: "Bruxelles", status: "en-campagne" },
      V009: { model: "Peugeot Boxer", kind: "van", trade: "Menuisier", ownerLabel: "Nadia B.", providerId: nadia.id, city: "Bruxelles", status: "en-campagne" },
    };
    const vehicleValues: (typeof s.vehicles.$inferInsert)[] = [];
    for (let i = 0; i < 72; i++) {
      const code = `V${String(i + 1).padStart(3, "0")}`;
      const kind = i % 4 === 1 ? "truck" : "van";
      const roll = r();
      const status = roll < 0.78 ? "disponible" : roll < 0.93 ? "en-campagne" : "bientot";
      const km = kind === "truck" ? 700 + Math.round(r() * 600) : 350 + Math.round(r() * 700);
      vehicleValues.push({
        code,
        kind,
        model: kind === "truck" ? pick(TRUCK_MODELS) : pick(VAN_MODELS),
        trade: kind === "truck" ? "Agence de déménagement" : pick(TRADES),
        ownerLabel: kind === "truck" ? pick(MOVERS) : `${pick(FIRST)} ${String.fromCharCode(65 + Math.floor(r() * 26))}.`,
        city: i < 24 ? (i % 2 === 0 ? "Bruxelles" : pick(CITIES)) : pick(CITIES),
        kmPerWeek: Math.round(km / 10) * 10,
        surfaceM2: kind === "truck" ? 18 + Math.round(r() * 4) : 6 + Math.round(r() * 3),
        status,
        color: "blanc",
        // Emplacements de flocage acceptés : flancs et arrière partout, capot ou vitre arrière sur une partie (sans tirage aléatoire).
        placements: [...(i % 3 === 0 ? ["capot"] : []), "flanc-gauche", "flanc-droit", "arriere", ...(kind === "van" && i % 5 === 0 ? ["vitre-arriere"] : [])],
        ...fleetDef[code],
      });
    }
    // Quelques voitures (toute marque acceptée). Ajoutées après la boucle pour ne pas décaler le tirage des autres véhicules.
    const demoCars = [
      { code: "V073", make: "Renault", model: "Renault Clio", ownerLabel: "Inès R.", city: "Bruxelles", kmPerWeek: 280, color: "gris", placements: ["flanc-gauche", "flanc-droit", "arriere"] },
      { code: "V074", make: "Volkswagen", model: "Volkswagen Golf", ownerLabel: "Mehdi A.", city: "Liège", kmPerWeek: 340, color: "noir", placements: ["capot", "flanc-gauche", "flanc-droit", "arriere", "vitre-arriere"] },
      { code: "V075", make: "Toyota", model: "Toyota Yaris", ownerLabel: "Lotte D.", city: "Gand", kmPerWeek: 220, color: "rouge", placements: ["flanc-gauche", "flanc-droit"] },
    ];
    for (const c of demoCars) vehicleValues.push({ ...c, kind: "car", trade: "Particulier", surfaceM2: DEFAULT_SURFACE_M2.car, status: "disponible" });
    const vRows = await tx.insert(s.vehicles).values(vehicleValues).returning();
    const byCode = Object.fromEntries(vRows.map((v) => [v.code, v]));

    /* Campagne active */
    const [camp] = await tx
      .insert(s.campaigns)
      .values({
        brandId: brand.id,
        name: "Campagne Automne Bruxelles",
        contractRef: `AM-${year}-014`,
        status: "active",
        startDate: start,
        endDate: end,
        signedAt: new Date(`${addDays(start, -4)}T10:12:00Z`),
        reportRecipients: ["demo-marque@adsauto.be"],
        plan: "essentiel",
        vehicleCount: 6,
        months: 3,
        monthlyPriceCents: 24900,
        cities: ["Bruxelles"],
        vehicleMix: "Mixte",
        wrap: "Flocage complet",
        paymentStatus: "paye",
        paidAt: new Date(`${addDays(start, -3)}T09:00:00Z`),
        targetCommunes: BXL_COMMUNES,
        zones: [
          { name: "Bruxelles-Centre", center: P.grandPlace, radiusM: 900 },
          { name: "Ixelles", center: P.ixelles, radiusM: 800 },
          { name: "Schaerbeek", center: P.schaerbeek, radiusM: 700 },
        ],
      })
      .returning();

    const fleet: { code: string; label: string; online: boolean; location: string; route: [number, number][]; base: number }[] = [
      { code: "V001", label: "Master #04", online: true, location: "Rue de la Loi", base: 140, route: [P.anderlecht, P.midi, P.grandPlace, P.rueNeuve, P.nord, P.schaerbeek] },
      { code: "V003", label: "Crafter #02", online: true, location: "Place Flagey", base: 100, route: [P.louise, P.flagey, P.ixelles, P.etterbeek, P.flagey] },
      { code: "V002", label: "Iveco 20 m³", online: true, location: "E40 → Gand", base: 210, route: [P.woluwe, P.e40, P.schaerbeek, P.nord, P.molenbeek] },
      { code: "V005", label: "Transit #07", online: true, location: "Anderlecht", base: 90, route: [P.forest, P.anderlecht, P.molenbeek, P.laeken] },
      { code: "V009", label: "Boxer #09", online: false, location: "Hors ligne", base: 60, route: [P.uccle, P.forest] },
      { code: "V007", label: "Sprinter #05", online: true, location: "Cinquantenaire", base: 115, route: [P.cinquantenaire, P.etterbeek, P.ixelles, P.louise, P.grandPlace] },
    ];

    await tx.insert(s.campaignVehicles).values(
      fleet.map((f) => ({ campaignId: camp.id, vehicleId: byCode[f.code].id, label: f.label, wrapStatus: "pose" as const, wrappedOn: addDays(start, 1), removalOn: end, photoDue: addDays(today, 3) })),
    );

    for (const f of fleet) {
      await tx
        .update(s.vehicles)
        .set({
          gpsOnline: f.online,
          lastSeenAt: f.online ? now : new Date(now.getTime() - 2 * 3600_000),
          lastLocationLabel: f.location,
          gpsDeviceKeyHash: f.code === "V001" ? createHash("sha256").update(DEMO_GPS_KEY).digest("hex") : null,
          trackingMode: f.code === "V002" ? "boitier" : "app",
          trackingDeviceId: f.code === "V001" ? DEMO_TRACKING_ID : `am-demo-${f.code.toLowerCase()}`,
        })
        .where(eq(s.vehicles.id, byCode[f.code].id));
    }

    /* Positions GPS : le trajet du jour de chaque véhicule */
    const positions = fleet.flatMap((f) =>
      f.route.map((p, i) => ({ vehicleId: byCode[f.code].id, lat: p[0], lng: p[1], speedKmh: 25 + Math.round(r() * 25), recordedAt: new Date(now.getTime() - (f.route.length - i) * 600_000) })),
    );
    await tx.insert(s.gpsPositions).values(positions);

    /* Statistiques quotidiennes, du début à la fin de la campagne */
    const stats: (typeof s.dailyStats.$inferInsert)[] = [];
    const nDays = daysBetween(start, end) + 1;
    for (const f of fleet) {
      for (let d = 0; d < nDays; d++) {
        const day = addDays(start, d);
        const dow = d % 7;
        const factor = dow === 6 ? 0.4 : dow === 5 ? 0.65 : 1;
        const km = Math.round(f.base * factor * (0.8 + r() * 0.45));
        const minutes = Math.round((km / 24) * 60);
        const communes = BXL_COMMUNES.filter(() => r() < 0.35);
        stats.push({ vehicleId: byCode[f.code].id, day, km, minutesDriving: minutes, minutesPeak: Math.round(minutes * 0.24), communes });
      }
    }
    for (let i = 0; i < stats.length; i += 500) await tx.insert(s.dailyStats).values(stats.slice(i, i + 500));

    /* Objectifs du contrat */
    const weekly = await tx
      .insert(s.objectives)
      .values([
        { campaignId: camp.id, vehicleId: byCode.V001.id, type: "trajet", period: "semaine", label: "Trajet Anderlecht → Schaerbeek, 1×/jour", target: 5, unit: "jours", sortOrder: 1 },
        { campaignId: camp.id, vehicleId: byCode.V003.id, type: "stationnement", period: "semaine", label: "Stationner 2 h/jour place Flagey", target: 600, unit: "min", sortOrder: 2 },
        { campaignId: camp.id, vehicleId: byCode.V002.id, type: "trajet", period: "semaine", label: "Trajet Bruxelles → Gand, 3×/semaine", target: 3, unit: "trajets", sortOrder: 3 },
        { campaignId: camp.id, vehicleId: byCode.V005.id, type: "km", period: "semaine", label: "600 km / semaine dans les 19 communes", target: 600, unit: "km", sortOrder: 4 },
        { campaignId: camp.id, vehicleId: byCode.V009.id, type: "passages", period: "semaine", label: "3 passages/jour devant le magasin d'Ixelles", target: 15, unit: "passages", sortOrder: 5 },
        { campaignId: camp.id, vehicleId: byCode.V007.id, type: "km", period: "semaine", label: "500 km / semaine, centre-ville", target: 500, unit: "km", sortOrder: 6 },
      ])
      .returning();
    const daily = await tx
      .insert(s.objectives)
      .values([
        { campaignId: camp.id, vehicleId: byCode.V001.id, type: "trajet", period: "jour", label: "Trajet Anderlecht → Schaerbeek", detail: "Avant 12 h, par le boulevard du Midi", target: 1, unit: "trajet", sortOrder: 1 },
        { campaignId: camp.id, vehicleId: byCode.V001.id, type: "stationnement", period: "jour", label: "Stationner 2 h place Flagey", detail: "Côté rue, visuel vers la place", target: 120, unit: "min", sortOrder: 2 },
        { campaignId: camp.id, vehicleId: byCode.V001.id, type: "km", period: "jour", label: "Rouler 120 km dans Bruxelles", detail: "Vos tournées habituelles suffisent", target: 120, unit: "km", sortOrder: 3 },
        { campaignId: camp.id, vehicleId: byCode.V001.id, type: "passages", period: "jour", label: "3 passages rue Neuve", detail: "Entre 10 h et 18 h", target: 3, unit: "passages", sortOrder: 4 },
      ])
      .returning();

    /* Avancement : semaines passées presque toutes au vert, semaine/jour en cours partiels */
    const thisMonday = mondayOf(today);
    const current = [5, 620, 2, 482, 5, 512];
    const progress: (typeof s.objectiveProgress.$inferInsert)[] = [];
    for (let w = start; w <= thisMonday; w = addDays(w, 7)) {
      weekly.forEach((o, i) => {
        const done = w === thisMonday ? current[i] : r() < 0.85 ? o.target + Math.round(r() * o.target * 0.1) : Math.round(o.target * (0.6 + r() * 0.3));
        progress.push({ objectiveId: o.id, periodStart: w, done, reachedAt: done >= o.target ? new Date(`${addDays(w, 4)}T15:00:00Z`) : null });
      });
    }
    const todayDone = [1, 135, 98, 2];
    for (let d = start; d <= today; d = addDays(d, 1)) {
      daily.forEach((o, i) => {
        const done = d === today ? todayDone[i] : r() < 0.92 ? o.target + (o.unit === "km" ? Math.round(r() * 30) : 0) : Math.round(o.target * 0.7);
        progress.push({ objectiveId: o.id, periodStart: d, done, reachedAt: done >= o.target ? new Date(`${d}T14:00:00Z`) : null });
      });
    }
    for (let i = 0; i < progress.length; i += 500) await tx.insert(s.objectiveProgress).values(progress.slice(i, i + 500));

    /* Campagne proposée au prestataire démo */
    const [lumenCamp] = await tx
      .insert(s.campaigns)
      .values({ brandId: lumen.id, name: "Lancement Café Lumen", contractRef: `AM-${year}-021`, status: "en-preparation", startDate: addDays(end, 1), endDate: addDays(end, 91), plan: "essentiel", vehicleCount: 4, months: 3, monthlyPriceCents: 24900, cities: ["Bruxelles", "Louvain"], paymentStatus: "paye" })
      .returning();
    await tx.insert(s.offers).values({
      campaignId: lumenCamp.id,
      vehicleId: byCode.V001.id,
      duration: "3 mois",
      area: "Bruxelles & Louvain",
      objectivesSummary: "2 trajets Bruxelles → Louvain par semaine, 500 km / semaine",
    });

    /* Conventions acceptées de la flotte Brasserie Nova (rémunération des propriétaires) */
    await tx.insert(s.offers).values(
      fleet.map((f, i) => ({
        campaignId: camp.id,
        vehicleId: byCode[f.code].id,
        status: "acceptee" as const,
        duration: "3 mois",
        area: "Bruxelles",
        objectivesSummary: "Circulation habituelle dans les 19 communes",
        monthlyAmountCents: [12000, 11000, 16000, 10000, 9000, 11000][i],
        respondedAt: new Date(`${start}T10:00:00Z`),
      })),
    );

    /* Documents des propriétaires (back-office « Propriétaires ») : aucun vrai document, une image d'exemple générée. */
    const png = demoDocumentPng();
    const ago = (days: number) => new Date(now.getTime() - days * 86_400_000);
    const sample = async (providerId: string) => writeDemoFile(tx, `docs/${providerId}/${randomUUID()}.png`, png, "image/png");
    const verifiedId = (providerId: string, days: number) => ({
      providerId, kind: "piece-identite" as const, status: "verifie" as const, fileKey: null, contentType: "image/png", size: png.byteLength,
      uploadedAt: ago(days + 1), reviewedAt: ago(days), reviewedBy: uAdmin.id, fileDeletedAt: ago(days),
    });
    // Documents de véhicule vérifiés sans fichier : exemple seulement (en vrai, le fichier est gardé pendant la collaboration).
    const verifiedVehicleDoc = (providerId: string, vehicleId: string, kind: "certificat-immatriculation" | "assurance", days: number) => ({
      providerId, vehicleId, kind, status: "verifie" as const, fileKey: null, contentType: "image/png", size: png.byteLength,
      uploadedAt: ago(days + 1), reviewedAt: ago(days), reviewedBy: uAdmin.id, fileDeletedAt: ago(days),
    });
    const karimReg = await sample(karim.id);
    const sofiaId = await sample(sofia.id);
    const sofiaIns = await sample(sofia.id);
    await tx.insert(s.providerDocuments).values([
      // Karim (compte démo prestataire) : identité vérifiée, certificat en vérification, assurance à envoyer.
      verifiedId(karim.id, 40),
      { providerId: karim.id, vehicleId: byCode.V001.id, kind: "certificat-immatriculation", status: karimReg ? "a-verifier" : "verifie", fileKey: karimReg, contentType: "image/png", size: png.byteLength, uploadedAt: ago(1), ...(karimReg ? {} : { reviewedAt: ago(1), reviewedBy: uAdmin.id }) },
      // Sofia : tout est à vérifier (pièce d'identité supprimée dès la décision).
      { providerId: sofia.id, kind: "piece-identite", status: sofiaId ? "a-verifier" : "verifie", fileKey: sofiaId, contentType: "image/png", size: png.byteLength, uploadedAt: ago(2), ...(sofiaId ? {} : { reviewedAt: ago(1), reviewedBy: uAdmin.id, fileDeletedAt: ago(1) }) },
      { providerId: sofia.id, vehicleId: byCode.V003.id, kind: "assurance", status: sofiaIns ? "a-verifier" : "verifie", fileKey: sofiaIns, contentType: "image/png", size: png.byteLength, uploadedAt: ago(2), ...(sofiaIns ? {} : { reviewedAt: ago(1), reviewedBy: uAdmin.id }) },
      // Déménagements Van Ost : dossier complet.
      verifiedId(vanost.id, 50),
      verifiedVehicleDoc(vanost.id, byCode.V002.id, "certificat-immatriculation", 50),
      verifiedVehicleDoc(vanost.id, byCode.V002.id, "assurance", 50),
      // Luc : pièce d'identité refusée (numéro de registre national lisible), fichier supprimé.
      { providerId: luc.id, kind: "piece-identite", status: "refuse", fileKey: null, contentType: "image/jpeg", size: 412_000, uploadedAt: ago(4), reviewedAt: ago(3), reviewedBy: uAdmin.id, refusalReason: "Numéro de registre national lisible : masquez-le et renvoyez le document.", fileDeletedAt: ago(3) },
    ]);

    /* Outil de vente : floqueurs, prospects, proposition */
    await tx.insert(s.wrappers).values([
      { name: "Yannick Peeters", company: "Wrap & Co Bruxelles", email: "atelier@wrapco.example", phone: "+32 470 12 34 56", cities: ["Bruxelles", "Louvain"], defaultCostCents: 45000, notes: "Atelier à Anderlecht, 2 véhicules par jour" },
      { name: "Sarah Lambert", company: "Covering Wallonie", email: "sarah@covering-wallonie.example", phone: "+32 471 98 76 54", cities: ["Liège", "Namur", "Charleroi"], defaultCostCents: 42000, notes: "Se déplace chez le propriétaire" },
    ]);
    const pros = await tx
      .insert(s.prospects)
      .values([
        { company: "Boulangerie Dewaele", sector: "Commerce de détail", city: "Bruxelles", contactName: "Marc Dewaele", contactRole: "Gérant", phone: "+32 2 511 22 33", email: "marc@dewaele.example", status: "a-contacter", source: "prospection", nextAction: "Premier appel", nextActionOn: today, notes: "3 boutiques (Ixelles, Uccle, Etterbeek). Ouvre une 4e au printemps." },
        { company: "FitZone Gyms", sector: "Sport & bien-être", city: "Anvers", contactName: "Lotte Janssens", contactRole: "Marketing manager", email: "lotte@fitzone.example", status: "contacte", source: "salon", budgetCents: 200000, nextAction: "Relancer après le salon", nextActionOn: addDays(today, -1) },
        { company: "Immo Horizon", sector: "Immobilier", city: "Namur", contactName: "Julien Masson", email: "julien@immohorizon.example", phone: "+32 81 22 33 44", status: "rdv", source: "recommandation", budgetCents: 120000, nextAction: "Rendez-vous à l'agence", nextActionOn: addDays(today, 2) },
        { company: "Pizzeria Bella Vita", sector: "Restauration & cafés", city: "Bruxelles", contactName: "Giulia Rossi", email: "giulia@bellavita.example", status: "proposition", source: "prospection", budgetCents: 80000, nextAction: "Relancer la proposition", nextActionOn: today },
        { company: "Brasserie Nova", sector: "Brasserie & boissons", city: "Bruxelles", contactName: "Démo Brasserie Nova", status: "gagne", source: "entrant", brandId: brand.id },
      ])
      .returning();
    await tx.insert(s.prospectActivities).values([
      { prospectId: pros[1]!.id, kind: "rdv", body: "Rencontrée au salon Retail Belgium. Intéressée pour l'ouverture de 2 clubs à Anvers.", createdAt: new Date(now.getTime() - 3 * 86_400_000) },
      { prospectId: pros[2]!.id, kind: "appel", body: "Veut être vu autour de ses 3 biens en vente à Namur. Rendez-vous fixé.", createdAt: new Date(now.getTime() - 2 * 86_400_000) },
      { prospectId: pros[3]!.id, kind: "email", body: "Proposition PROP envoyée : 3 camionnettes, 3 mois, livraisons du soir.", createdAt: new Date(now.getTime() - 86_400_000) },
    ]);
    await tx.insert(s.proposals).values({
      token: "demo-proposition-bellavita-01",
      reference: `PROP-${today.slice(0, 4)}-001`,
      prospectId: pros[3]!.id,
      status: "vue",
      company: "Pizzeria Bella Vita",
      contactName: "Giulia Rossi",
      email: "giulia@bellavita.example",
      title: "Bella Vita, vue dans tout Bruxelles chaque soir",
      message: "Bonjour Giulia,\n\nComme convenu, trois camionnettes qui roulent dans Ixelles, Saint-Gilles et le centre aux heures des commandes du soir. Vos clients voient votre nom juste avant de choisir leur dîner.",
      plan: "essentiel",
      vehicleCount: 3,
      months: 3,
      monthlyPriceCents: 22900,
      cities: ["Bruxelles"],
      vehicleMix: "Camionnettes",
      wrap: "Panneaux latéraux",
      vehicleCodes: vRows.filter((v) => v.status === "disponible" && v.city === "Bruxelles" && v.kind === "van").slice(0, 3).map((v) => v.code),
      validUntil: addDays(today, 12),
      sentAt: new Date(now.getTime() - 86_400_000),
      viewedAt: new Date(now.getTime() - 3 * 3_600_000),
      viewCount: 2,
    });
  });
}
