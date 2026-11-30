import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { CITIES } from "@/lib/config";
import { nextVehicleCode } from "@/lib/data";
import { getDb, schema as s } from "@/lib/db";
import { sendEmail } from "@/lib/email/send";
import { esc } from "@/lib/email/templates";
import { sendQuietly, vehicleReceivedEmail } from "@/lib/email/lifecycle-templates";
import { putFile } from "@/lib/storage";
import { DEFAULT_SURFACE_M2, colorLabel, kindOfType, parsePlacements, placementLabels, vehicleColorOf, vehicleTypeInput, vehicleTypeLabel } from "@/lib/vehicle-options";
import { eq } from "drizzle-orm";

const KM: Record<string, number> = { "Moins de 300 km": 250, "300 à 800 km": 550, "Plus de 800 km": 900 };
const PLATE_RE = /^[0-9A-Z]{1,3}-?[A-Z]{3}-?[0-9]{3}$/i;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const PHOTO_TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

/** Un prestataire connecté propose un véhicule : il est enregistré « en vérification » et l'équipe est prévenue. */
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (user?.role !== "prestataire" || !user.providerId) {
    return NextResponse.json({ ok: false, errors: { form: "Connectez-vous à votre espace prestataire." } }, { status: 401 });
  }

  // Formulaire avec photos (multipart) ou JSON
  let b: Record<string, unknown> = {};
  let photos: File[] = [];
  try {
    if ((req.headers.get("content-type") ?? "").includes("multipart/form-data")) {
      const fd = await req.formData();
      for (const [k, v] of fd.entries()) if (typeof v === "string") b[k] = v;
      b.gpsConsent = fd.get("gpsConsent") === "true";
      b.placements = fd.getAll("placements").filter((x) => typeof x === "string");
      photos = fd.getAll("photos").filter((f): f is File => f instanceof File && f.size > 0);
    } else {
      b = await req.json();
    }
  } catch {
    return NextResponse.json({ ok: false, errors: { form: "Requête invalide." } }, { status: 400 });
  }
  if (photos.length > 4) return NextResponse.json({ ok: false, errors: { photos: "4 photos maximum." } }, { status: 422 });
  for (const f of photos) {
    if (!PHOTO_TYPES[f.type] || f.size > 10 * 1024 * 1024) return NextResponse.json({ ok: false, errors: { photos: "Photos JPG, PNG ou WebP de 10 Mo maximum." } }, { status: 422 });
  }

  const data = {
    kind: str(b.kind, 40),
    make: str(b.make, 40),
    model: str(b.model, 60),
    plate: str(b.plate, 12).toUpperCase(),
    color: str(b.color, 30),
    zone: str(b.zone, 120),
    km: str(b.km, 30),
    trade: str(b.trade, 80),
    availableFrom: str(b.availableFrom, 10),
    gpsConsent: b.gpsConsent === true,
  };

  const errors: Record<string, string> = {};
  // Saisie stricte : une ancienne valeur (« utilitaire ») n'est plus acceptée en entrée.
  const type = vehicleTypeInput(data.kind);
  if (!type) errors.kind = "Choisissez un type.";
  if (data.make.length < 2) errors.make = "Indiquez la marque.";
  if (!data.model) errors.model = "Indiquez le modèle.";
  const color = vehicleColorOf(data.color);
  if (!color) errors.color = "Choisissez une couleur.";
  // Emplacements où le propriétaire accepte un flocage : au moins 2, parmi ceux du type choisi.
  const placed = parsePlacements(b.placements, type);
  if (type && !placed.ok) errors.placements = placed.error;
  if (!PLATE_RE.test(data.plate)) errors.plate = "Plaque belge attendue, ex. 1-ABC-123.";
  if (!data.zone) errors.zone = "Indiquez votre zone de travail.";
  if (!(data.km in KM)) errors.km = "Choisissez une estimation.";
  if (data.availableFrom && !DATE_RE.test(data.availableFrom)) errors.availableFrom = "Date invalide.";
  if (!data.gpsConsent) errors.gpsConsent = "L'accord pour le suivi GPS par l'application Ads Auto pendant vos trajets est nécessaire.";
  if (Object.keys(errors).length || !type || !color || !placed.ok) return NextResponse.json({ ok: false, errors }, { status: 422 });

  const kind = kindOfType(type);
  // « Marque et modèle » reste le nom affiché partout ; la marque seule est gardée à part.
  // Le modèle ne reprend la marque que s'il commence par elle suivie d'un espace (ou lui est égal) : « Re » + « Renault Master »
  // donne « Re Renault Master », jamais une marque tronquée cachée derrière le modèle.
  const modelLc = data.model.toLowerCase();
  const makeLc = data.make.toLowerCase();
  const fullModel = modelLc === makeLc || modelLc.startsWith(`${makeLc} `) ? data.model : `${data.make} ${data.model}`;
  const city = CITIES.find((c) => data.zone.toLowerCase().includes(c.toLowerCase())) ?? data.zone.split(",")[0]!.trim();
  const db = await getDb();
  const provider = await db.query.providers.findFirst({ where: (p, { eq }) => eq(p.id, user.providerId!) });

  // Code public unique ; en cas de collision (deux envois simultanés), on réessaie.
  let created: { code: string } | undefined;
  for (let attempt = 0; attempt < 3 && !created; attempt++) {
    const code = await nextVehicleCode();
    [created] = await db
      .insert(s.vehicles)
      .values({
        code,
        providerId: user.providerId,
        kind,
        model: fullModel,
        make: data.make,
        plate: data.plate,
        color,
        placements: placed.placements,
        trade: data.trade || null,
        ownerLabel: provider ? provider.company ?? `${provider.firstName} ${provider.lastName.slice(0, 1)}.` : null,
        city,
        kmPerWeek: KM[data.km],
        surfaceM2: DEFAULT_SURFACE_M2[kind],
        status: "en-verification",
        availableFrom: data.availableFrom || null,
      })
      .onConflictDoNothing({ target: s.vehicles.code })
      .returning({ code: s.vehicles.code });
  }
  if (!created) return NextResponse.json({ ok: false, errors: { form: "Réessayez dans un instant." } }, { status: 503 });

  // Photos → DigitalOcean Spaces (ou disque local en développement)
  if (photos.length) {
    const keys: string[] = [];
    for (const [i, f] of photos.entries()) {
      keys.push(await putFile(`vehicles/${created.code}/${i + 1}.${PHOTO_TYPES[f.type]}`, new Uint8Array(await f.arrayBuffer()), f.type));
    }
    await db.update(s.vehicles).set({ photoKeys: keys }).where(eq(s.vehicles.code, created.code));
  }
  const ops = process.env.ADSMOVE_OPS_EMAIL ?? process.env.ADSMOVE_SALES_EMAIL ?? "contact@adsauto.be";
  const lines = [
    `Code: ${created.code}`,
    ...Object.entries({ ...data, kind: vehicleTypeLabel(type), color: colorLabel(color) }).map(([k, v]) => `${k}: ${v}`),
    `Emplacements acceptés: ${placementLabels(placed.placements, type).join(", ")}`,
    `Photos: ${photos.length}`,
    `Prestataire: ${user.email}`,
  ];
  await sendEmail({
    to: ops,
    subject: `Nouveau véhicule à vérifier : ${fullModel} ${data.plate} (${city})`,
    text: lines.join("\n"),
    html: `<pre style="font-family:monospace">${esc(lines.join("\n"))}</pre>`,
    category: "vehicle-submitted",
  });
  // Accusé de réception au propriétaire (une fois : à la création du véhicule).
  await sendQuietly("véhicule reçu", () =>
    vehicleReceivedEmail({
      to: provider?.email ?? user.email,
      firstName: provider?.firstName ?? "",
      model: fullModel,
      plate: data.plate,
      code: created.code,
      photos: photos.length,
    }),
  );

  return NextResponse.json({ ok: true, code: created.code });
}
