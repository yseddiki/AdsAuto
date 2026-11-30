import "server-only";
import { and, asc, desc, eq, gte, inArray, lte, sql } from "drizzle-orm";
import { getDb, schema as s } from "./db";
import type { Campaign, FleetVehicle, Objective, Provider, Vehicle } from "./types";
import { WEEKDAYS_SHORT, addDays, brusselsMidnight, daysBetween, mondayOf, todayBrussels } from "./format";
import { DEMO_MODE } from "./config";
import { untrackedMinutes } from "./trips";
import { SHOW_CARS_PUBLICLY } from "./vehicle-options";

/** Un boîtier est « en ligne » s'il a envoyé une position dans les 30 dernières minutes. */
const isOnline = (v: { gpsOnline: boolean; lastSeenAt: Date | null }) =>
  v.gpsOnline && (DEMO_MODE || (v.lastSeenAt !== null && Date.now() - v.lastSeenAt.getTime() < 30 * 60_000));

/** Même règle « en ligne », pour les fiches du back-office. */
export const isVehicleOnline = isOnline;

const PUBLIC_STATUSES = ["disponible", "en-campagne", "bientot"] as const;

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");

/* ---------------- Galerie publique ---------------- */

export async function listPublicVehicles(): Promise<Vehicle[]> {
  const db = await getDb();
  const rows = await db
    .select()
    .from(s.vehicles)
    .where(and(inArray(s.vehicles.status, [...PUBLIC_STATUSES]), eq(s.vehicles.isTest, false)))
    .orderBy(asc(s.vehicles.code));
  // Voitures masquées du site public tant que leur prix n'est pas fixé (SHOW_CARS_PUBLICLY) ; toujours visibles dans l'admin.
  const shown = SHOW_CARS_PUBLICLY ? rows : rows.filter((v) => v.kind !== "car");
  return shown.map((v) => ({
    id: v.id,
    code: v.code,
    model: v.model,
    kind: v.kind,
    trade: v.trade ?? "",
    owner: v.ownerLabel ?? "",
    city: v.city,
    kmPerWeek: v.kmPerWeek,
    surfaceM2: v.surfaceM2,
    status: v.status,
    gps: v.status !== "disponible",
    photo: v.photoKeys[0] ? `/media/${v.photoKeys[0]}` : null,
  }));
}

/* ---------------- Tableau de bord marque ---------------- */

export async function getActiveCampaignIdForBrand(brandId: string) {
  const db = await getDb();
  const rows = await db
    .select({ id: s.campaigns.id })
    .from(s.campaigns)
    .where(and(eq(s.campaigns.brandId, brandId), eq(s.campaigns.status, "active")))
    .orderBy(desc(s.campaigns.startDate))
    .limit(1);
  return rows[0]?.id ?? null;
}

export async function listActiveCampaignIds() {
  const db = await getDb();
  const rows = await db.select({ id: s.campaigns.id }).from(s.campaigns).where(eq(s.campaigns.status, "active"));
  return rows.map((r) => r.id);
}

/**
 * Vue complète d'une campagne pour la semaine contenant `day` (par défaut aujourd'hui).
 * Les objectifs « jour » sont agrégés sur la semaine (jours atteints / jours écoulés).
 */
export async function getCampaignView(campaignId: string, day = todayBrussels()): Promise<Campaign | null> {
  const db = await getDb();
  const camp = await db.query.campaigns.findFirst({ where: eq(s.campaigns.id, campaignId), with: { brand: true } });
  if (!camp) return null;

  const weekStart = mondayOf(day);
  const weekEnd = addDays(weekStart, 6);
  const lastWeekStart = addDays(weekStart, -7);

  const links = await db
    .select({ link: s.campaignVehicles, vehicle: s.vehicles, provider: s.providers })
    .from(s.campaignVehicles)
    .innerJoin(s.vehicles, eq(s.vehicles.id, s.campaignVehicles.vehicleId))
    .leftJoin(s.providers, eq(s.providers.id, s.vehicles.providerId))
    .where(eq(s.campaignVehicles.campaignId, campaignId))
    .orderBy(asc(s.vehicles.code));
  const vehicleIds = links.map((l) => l.vehicle.id);
  const codeById = new Map(links.map((l) => [l.vehicle.id, l.vehicle.code]));

  // Seuls les km roulés pendant la campagne (depuis son démarrage effectif, jusqu'à sa fin) sont montrés à la marque :
  // pas ceux d'une campagne précédente du même véhicule plus tôt dans la semaine.
  const from = camp.startDate > lastWeekStart ? camp.startDate : lastWeekStart;
  const to = camp.endDate < weekEnd ? camp.endDate : weekEnd;
  const stats = vehicleIds.length && from <= to && (camp.status === "active" || camp.status === "terminee")
    ? await db
        .select()
        .from(s.dailyStats)
        .where(and(inArray(s.dailyStats.vehicleId, vehicleIds), gte(s.dailyStats.day, from), lte(s.dailyStats.day, to)))
    : [];
  const inWeek = stats.filter((r) => r.day >= weekStart && r.day <= day);
  const lastWeek = stats.filter((r) => r.day >= lastWeekStart && r.day < weekStart && r.day <= addDays(day, -7));
  const sum = (arr: typeof stats, f: (r: (typeof stats)[number]) => number) => arr.reduce((a, r) => a + f(r), 0);
  const communes = new Set(inWeek.flatMap((r) => r.communes));

  const kmPerDay = WEEKDAYS_SHORT.map((label, i) => {
    const d = addDays(weekStart, i);
    return { day: label, km: d > day ? 0 : Math.round(sum(inWeek.filter((r) => r.day === d), (r) => r.km)) };
  });

  // Trajet du jour seulement (RGPD) : jamais les jours précédents, donc jamais où le véhicule a passé la nuit.
  // Hors ligne, la carte montre le trajet sans la dernière position (voir LiveMap).
  // Tout le tracé du jour (trajets de l'écran chauffeur compris), allégé à 400 points par véhicule.
  const fleet: FleetVehicle[] = [];
  for (const l of links) {
    let pts = await db
      .select({ lat: s.gpsPositions.lat, lng: s.gpsPositions.lng, at: s.gpsPositions.recordedAt })
      .from(s.gpsPositions)
      .where(and(eq(s.gpsPositions.vehicleId, l.vehicle.id), gte(s.gpsPositions.recordedAt, brusselsMidnight(day)), lte(s.gpsPositions.recordedAt, brusselsMidnight(addDays(day, 1)))))
      .orderBy(asc(s.gpsPositions.recordedAt))
      .limit(10_000);
    if (!pts.length && DEMO_MODE) {
      // Démo : données d'exemple datées du chargement de la base.
      pts = (
        await db
          .select({ lat: s.gpsPositions.lat, lng: s.gpsPositions.lng, at: s.gpsPositions.recordedAt })
          .from(s.gpsPositions)
          .where(eq(s.gpsPositions.vehicleId, l.vehicle.id))
          .orderBy(desc(s.gpsPositions.recordedAt))
          .limit(40)
      ).reverse();
    }
    const step = Math.max(1, Math.ceil(pts.length / 400));
    const route = pts.filter((_, i) => i % step === 0 || i === pts.length - 1).map((p) => [p.lat, p.lng] as [number, number]);
    // La marque voit une entreprise ou un prénom + initiale, pas l'identité complète du particulier.
    const driver = l.provider ? l.provider.company ?? `${l.provider.firstName} ${l.provider.lastName.slice(0, 1)}.` : l.vehicle.ownerLabel ?? "";
    fleet.push({
      vehicleId: l.vehicle.code,
      label: l.link.label,
      driver,
      online: isOnline(l.vehicle),
      location: isOnline(l.vehicle) ? l.vehicle.lastLocationLabel ?? "En circulation" : "Hors ligne",
      kmToday: Math.round(sum(inWeek.filter((r) => r.day === day && r.vehicleId === l.vehicle.id), (r) => r.km)),
      route,
    });
  }

  const objectives = await campaignObjectivesForWeek(campaignId, weekStart, day, codeById);

  const totalWeeks = Math.max(1, Math.ceil((daysBetween(camp.startDate, camp.endDate) + 1) / 7));
  const weekNumber = Math.min(totalWeeks, Math.max(1, Math.floor(daysBetween(mondayOf(camp.startDate), weekStart) / 7) + 1));

  return {
    id: camp.id,
    contractRef: camp.contractRef,
    name: camp.name,
    brand: camp.brand.name,
    brandInitials: initials(camp.brand.name),
    reportRecipients: camp.reportRecipients,
    start: camp.startDate,
    end: camp.endDate,
    weekStart,
    weekNumber,
    weekCount: totalWeeks,
    signedAt: camp.signedAt ? camp.signedAt.toISOString().slice(0, 10) : null,
    kmThisWeek: Math.round(sum(inWeek, (r) => r.km)),
    kmLastWeek: Math.round(sum(lastWeek, (r) => r.km)),
    hoursThisWeek: Math.round(sum(inWeek, (r) => r.minutesDriving) / 60),
    peakHours: Math.round(sum(inWeek, (r) => r.minutesPeak) / 60),
    communesCovered: communes.size,
    communesTargeted: camp.targetCommunes.length,
    kmPerDay,
    fleet,
    zones: camp.zones,
    objectives,
    isTest: camp.isTest,
    untrackedMinutes: await untrackedMinutes(camp.id, brusselsMidnight(weekStart), brusselsMidnight(addDays(day, 1))),
  };
}

/** Objectifs d'une campagne, avec l'avancement de la semaine (jours atteints pour les objectifs quotidiens). */
async function campaignObjectivesForWeek(campaignId: string, weekStart: string, day: string, codeById: Map<string, string>): Promise<Objective[]> {
  const db = await getDb();
  const objs = await db.select().from(s.objectives).where(eq(s.objectives.campaignId, campaignId)).orderBy(asc(s.objectives.sortOrder));
  if (!objs.length) return [];
  const prog = await db
    .select()
    .from(s.objectiveProgress)
    .where(and(inArray(s.objectiveProgress.objectiveId, objs.map((o) => o.id)), gte(s.objectiveProgress.periodStart, weekStart), lte(s.objectiveProgress.periodStart, day)));
  const daysElapsed = daysBetween(weekStart, day) + 1;

  return objs
    .filter((o) => o.period === "semaine")
    .map((o) => {
      const p = prog.find((x) => x.objectiveId === o.id && x.periodStart === weekStart);
      return { id: o.id, type: o.type, label: o.label, detail: o.detail, vehicleId: codeById.get(o.vehicleId) ?? "", target: o.target, done: p?.done ?? 0, unit: o.unit };
    })
    .concat(
      objs
        .filter((o) => o.period === "jour")
        .map((o) => {
          const reachedDays = prog.filter((x) => x.objectiveId === o.id && x.done >= o.target).length;
          return { id: o.id, type: o.type, label: `${o.label} (chaque jour)`, detail: o.detail, vehicleId: codeById.get(o.vehicleId) ?? "", target: daysElapsed, done: reachedDays, unit: "jours" };
        }),
    );
}

/* ---------------- Espace prestataire ---------------- */

export async function getProviderView(providerId: string, day = todayBrussels()): Promise<Provider | null> {
  const db = await getDb();
  const p = await db.query.providers.findFirst({ where: eq(s.providers.id, providerId) });
  if (!p) return null;

  const vs = await db.select().from(s.vehicles).where(eq(s.vehicles.providerId, providerId)).orderBy(asc(s.vehicles.createdAt));
  const vIds = vs.map((v) => v.id);

  let active: Provider["active"] = null;
  let todayObjectives: Objective[] = [];
  let weekDone = 0;
  let weekTotal = 0;
  let monthDone = 0;
  let monthTotal = 0;

  if (vIds.length) {
    const link = await db
      .select({ link: s.campaignVehicles, campaign: s.campaigns, brand: s.brands, vehicle: s.vehicles })
      .from(s.campaignVehicles)
      .innerJoin(s.campaigns, eq(s.campaigns.id, s.campaignVehicles.campaignId))
      .innerJoin(s.brands, eq(s.brands.id, s.campaigns.brandId))
      .innerJoin(s.vehicles, eq(s.vehicles.id, s.campaignVehicles.vehicleId))
      .where(and(inArray(s.campaignVehicles.vehicleId, vIds), eq(s.campaigns.status, "active")))
      // Une vraie campagne passe avant une campagne de test sur le même véhicule.
      .orderBy(asc(s.campaigns.isTest), desc(s.campaigns.startDate))
      .limit(1);

    if (link[0]) {
      const { link: l, campaign, brand, vehicle } = link[0];
      active = {
        vehicle: { model: vehicle.model, plate: vehicle.plate, wrappedOn: l.wrappedOn, removalOn: l.removalOn, gpsOnline: isOnline(vehicle) },
        campaignId: campaign.id,
        brand: brand.name,
        photoDue: l.photoDue,
        isTest: campaign.isTest,
      };

      const objs = await db
        .select()
        .from(s.objectives)
        .where(and(eq(s.objectives.campaignId, campaign.id), eq(s.objectives.vehicleId, vehicle.id), eq(s.objectives.period, "jour")))
        .orderBy(asc(s.objectives.sortOrder));
      const monthStart = `${day.slice(0, 8)}01`;
      const weekStart = mondayOf(day);
      const prog = objs.length
        ? await db
            .select()
            .from(s.objectiveProgress)
            .where(and(inArray(s.objectiveProgress.objectiveId, objs.map((o) => o.id)), gte(s.objectiveProgress.periodStart, monthStart < weekStart ? monthStart : weekStart), lte(s.objectiveProgress.periodStart, day)))
        : [];
      todayObjectives = objs.map((o) => {
        const pr = prog.find((x) => x.objectiveId === o.id && x.periodStart === day);
        return { id: o.id, type: o.type, label: o.label, detail: o.detail, vehicleId: vehicle.code, target: o.target, done: pr?.done ?? 0, unit: o.unit };
      });
      const target = new Map(objs.map((o) => [o.id, o.target]));
      const reached = (x: (typeof prog)[number]) => x.done >= (target.get(x.objectiveId) ?? Infinity);
      const weekRows = prog.filter((x) => x.periodStart >= weekStart);
      const monthRows = prog.filter((x) => x.periodStart >= monthStart);
      weekDone = weekRows.filter(reached).length;
      weekTotal = objs.length * (daysBetween(weekStart, day) + 1);
      monthDone = monthRows.filter(reached).length;
      monthTotal = objs.length * (daysBetween(monthStart, day) + 1);
    }
  }

  const offer = vIds.length
    ? await db
        .select({ offer: s.offers, brand: s.brands })
        .from(s.offers)
        .innerJoin(s.campaigns, eq(s.campaigns.id, s.offers.campaignId))
        .innerJoin(s.brands, eq(s.brands.id, s.campaigns.brandId))
        .where(and(inArray(s.offers.vehicleId, vIds), eq(s.offers.status, "proposee")))
        .orderBy(desc(s.offers.createdAt))
        .limit(1)
    : [];

  return {
    id: p.id,
    firstName: p.firstName,
    lastName: p.lastName,
    email: p.email,
    vehicles: await Promise.all(
      vs.map(async (v) => {
        const [stat] = await db.select({ km: s.dailyStats.km }).from(s.dailyStats).where(and(eq(s.dailyStats.vehicleId, v.id), eq(s.dailyStats.day, day)));
        // Positions du jour (il n'y en a que pendant une campagne : écran de conduite, Traccar ou boîtier).
        const pts = v.status !== "refuse"
          ? await db
              .select({ lat: s.gpsPositions.lat, lng: s.gpsPositions.lng })
              .from(s.gpsPositions)
              .where(and(eq(s.gpsPositions.vehicleId, v.id), gte(s.gpsPositions.recordedAt, brusselsMidnight(day))))
              .orderBy(asc(s.gpsPositions.recordedAt))
              .limit(2000)
          : [];
        return {
          id: v.id,
          code: v.code,
          model: v.model,
          plate: v.plate,
          status: v.status,
          gpsOnline: isOnline(v),
          trackingDeviceId: v.trackingDeviceId,
          trackingMode: v.trackingMode,
          lastSeenAt: v.lastSeenAt ? v.lastSeenAt.toISOString() : null,
          kmToday: Math.round((stat?.km ?? 0) * 10) / 10,
          routeToday: pts.map((p) => [p.lat, p.lng] as [number, number]),
        };
      }),
    ),
    contracts: (
      await db
        .select({ c: s.contracts, brand: s.brands.name })
        .from(s.contracts)
        .innerJoin(s.campaigns, eq(s.campaigns.id, s.contracts.campaignId))
        .innerJoin(s.brands, eq(s.brands.id, s.campaigns.brandId))
        .where(eq(s.contracts.providerId, providerId))
        .orderBy(desc(s.contracts.createdAt))
    ).map(({ c, brand }) => ({ id: c.id, reference: c.reference, status: c.status, brand, signedAt: c.signedAt ? c.signedAt.toISOString() : null })),
    active,
    todayObjectives,
    weekDone,
    weekTotal,
    monthObjectivesDone: monthDone,
    monthObjectivesTotal: monthTotal,
    pendingOffer: offer[0]
      ? { id: offer[0].offer.id, brand: offer[0].brand.name, duration: offer[0].offer.duration, area: offer[0].offer.area, objectives: offer[0].offer.objectivesSummary, monthlyAmountCents: offer[0].offer.monthlyAmountCents }
      : null,
  };
}

/** Prestataires ayant des objectifs quotidiens aujourd'hui (pour l'e-mail du matin). */
export async function listProvidersInActiveCampaigns() {
  const db = await getDb();
  const rows = await db
    .selectDistinct({ id: s.providers.id })
    .from(s.providers)
    .innerJoin(s.vehicles, eq(s.vehicles.providerId, s.providers.id))
    .innerJoin(s.objectives, and(eq(s.objectives.vehicleId, s.vehicles.id), eq(s.objectives.period, "jour")))
    .innerJoin(s.campaigns, and(eq(s.campaigns.id, s.objectives.campaignId), eq(s.campaigns.status, "active")));
  return rows.map((r) => r.id);
}

/* ---------------- Codes véhicules ---------------- */

export async function nextVehicleCode() {
  const db = await getDb();
  const rows = await db.select({ max: sql<number | null>`max(substring(${s.vehicles.code} from 2)::int)` }).from(s.vehicles);
  const n = (rows[0]?.max ?? 0) + 1;
  return `V${String(n).padStart(3, "0")}`;
}
