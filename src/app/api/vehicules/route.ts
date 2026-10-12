import { NextResponse } from "next/server";
import { sendEmail } from "@/lib/email/send";
import { esc } from "@/lib/email/templates";

const KINDS = ["Camionnette", "Camion de déménagement", "Fourgon"];
const KM = ["Moins de 300 km", "300 à 800 km", "Plus de 800 km"];
const PLATE_RE = /^[0-9A-Z]{1,3}-?[A-Z]{3}-?[0-9]{3}$/i;

const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

/** Un prestataire propose un véhicule : vérification puis notification à l'équipe Adsmove. */
export async function POST(req: Request) {
  let b: Record<string, unknown>;
  try {
    b = await req.json();
  } catch {
    return NextResponse.json({ ok: false, errors: { form: "Requête invalide." } }, { status: 400 });
  }

  const data = {
    kind: str(b.kind, 40),
    model: str(b.model, 80),
    plate: str(b.plate, 12).toUpperCase(),
    color: str(b.color, 30),
    zone: str(b.zone, 120),
    km: str(b.km, 30),
    trade: str(b.trade, 80),
    availableFrom: str(b.availableFrom, 10),
    photos: Number(b.photos) || 0,
    gpsConsent: b.gpsConsent === true,
  };

  const errors: Record<string, string> = {};
  if (!KINDS.includes(data.kind)) errors.kind = "Choisissez un type.";
  if (!data.model) errors.model = "Indiquez la marque et le modèle.";
  if (!PLATE_RE.test(data.plate)) errors.plate = "Plaque belge attendue, ex. 1-ABC-123.";
  if (!data.zone) errors.zone = "Indiquez votre zone de travail.";
  if (!KM.includes(data.km)) errors.km = "Choisissez une estimation.";
  if (!data.gpsConsent) errors.gpsConsent = "L'accord pour le boîtier GPS est nécessaire.";
  if (Object.keys(errors).length) return NextResponse.json({ ok: false, errors }, { status: 422 });

  // TODO (étapes suivantes) : compte prestataire Auth0, enregistrement Postgres, photos vers DigitalOcean Spaces.
  const ops = process.env.ADSMOVE_OPS_EMAIL ?? process.env.ADSMOVE_SALES_EMAIL ?? "contact@adsmove.be";
  const lines = Object.entries(data).map(([k, v]) => `${k}: ${v}`);
  await sendEmail({
    to: ops,
    subject: `Nouveau véhicule à vérifier : ${data.model} ${data.plate} (${data.zone})`,
    text: lines.join("\n"),
    html: `<pre style="font-family:monospace">${esc(lines.join("\n"))}</pre>`,
    category: "vehicle-submitted",
  });

  return NextResponse.json({ ok: true });
}
