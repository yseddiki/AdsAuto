import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Logo } from "@/components/site-chrome";
import { CameraIcon, CheckIcon, FileIcon } from "@/components/icons";
import { COMPANY } from "@/lib/config";
import { getWrapJobByToken, wrapWork } from "@/lib/wrapping";
import { colorLabel, kindLabel, wrapPlacementInstruction } from "@/lib/vehicle-options";
import { completeWrapByToken } from "../actions";
import { SubmitButton } from "./submit-button";

export const metadata: Metadata = { title: "Fiche d'intervention flocage", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const when = (d: Date | null) =>
  d ? d.toLocaleString("fr-BE", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Brussels" }) : "À convenir";

export default async function WrapJobPage({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<{ ok?: string; err?: string }> }) {
  const { token } = await params;
  const { ok, err } = await searchParams;
  const job = await getWrapJobByToken(token);
  if (!job) notFound();
  const { link, campaign, brand, vehicle, provider, wrapper } = job;
  const done = link.wrapStatus === "pose" || link.wrapStatus === "retire";
  // Emplacements acceptés par le propriétaire : le floqueur ne pose nulle part ailleurs.
  const placed = wrapPlacementInstruction(vehicle.placements, vehicle.kind);

  return (
    <div className="min-h-screen bg-concrete">
      <header className="bg-ink text-paper">
        <div className="mx-auto flex max-w-[760px] items-center justify-between gap-4 px-4 py-3.5">
          <Logo width={116} />
          <span className="text-sm font-semibold text-paper">Fiche d&apos;intervention</span>
        </div>
      </header>
      <main className="mx-auto flex max-w-[760px] flex-col gap-5 px-4 py-8">
        <div className="flex flex-col gap-1">
          <span className="eyebrow text-brand">{campaign.contractRef} · {vehicle.code}</span>
          <h1 className="h-display text-[clamp(30px,6vw,44px)] leading-[1.02]">Flocage {brand.name}</h1>
          {wrapper && <p className="text-muted">Pour {wrapper.name}{wrapper.company ? ` · ${wrapper.company}` : ""}</p>}
        </div>

        {(ok || done) && (
          <p role="status" className="flex items-center gap-2 rounded-lg bg-ok-soft p-4 font-semibold text-ok" data-testid="wrap-done">
            <CheckIcon /> Pose validée{link.wrappedOn ? ` le ${new Date(`${link.wrappedOn}T12:00:00Z`).toLocaleDateString("fr-BE")}` : ""}. Merci ! Ads Auto et la marque sont prévenus.
          </p>
        )}
        {err && <p role="alert" className="rounded-lg bg-danger-soft p-4 font-semibold text-danger">{err}</p>}

        <section className="card flex flex-col gap-0 overflow-hidden rounded-lg" aria-label="Rendez-vous">
          {[
            ["Quand", when(link.wrapScheduledAt)],
            ["Où", link.wrapAddress ?? "À convenir avec le propriétaire"],
            ["Véhicule", `${kindLabel(vehicle.kind)} · ${vehicle.model}${vehicle.plate ? ` · ${vehicle.plate}` : ""}${vehicle.color ? ` · ${colorLabel(vehicle.color)}` : ""}`],
            ["Surface", `≈ ${vehicle.surfaceM2} m²`],
            ["Travail", wrapWork(campaign.wrap, placed.restricted)],
            ["Propriétaire", provider ? `${provider.firstName} ${provider.lastName}` : vehicle.ownerLabel ?? "—"],
          ].map(([k, v]) => (
            <div key={k} className="grid grid-cols-[110px_1fr] gap-3 border-b border-line-soft px-5 py-3.5 last:border-0">
              <span className="text-sm text-muted">{k}</span>
              <span className="font-semibold">{v}</span>
            </div>
          ))}
          {provider?.phone && (
            <div className="px-5 pb-4">
              <a href={`tel:${provider.phone}`} className="btn btn-dark w-full sm:w-auto">Appeler le propriétaire · {provider.phone}</a>
            </div>
          )}
        </section>

        <section
          className={`rounded-lg border-l-4 p-5 ${placed.restricted ? "border-brand bg-brand-soft" : "border-danger bg-danger-soft"}`}
          aria-labelledby="placements-title"
          data-testid="wrap-placements"
        >
          <h2 id="placements-title" className="mb-1 font-bold">Emplacements autorisés par le propriétaire</h2>
          <p className="font-semibold">{placed.text}</p>
          {placed.restricted && <p className="mt-1 text-sm">Le propriétaire n&apos;a pas accepté d&apos;autre emplacement : rien ne doit être posé ailleurs.</p>}
        </section>

        {link.wrapNotes && (
          <section className="rounded-lg bg-brand-soft p-5">
            <h2 className="mb-1 font-bold">Consignes Ads Auto</h2>
            <p className="whitespace-pre-line">{link.wrapNotes}</p>
          </section>
        )}

        <section className="card flex flex-col gap-3 rounded-lg p-5" aria-labelledby="visuals-title">
          <h2 id="visuals-title" className="font-display text-xl font-extrabold">Visuels à poser</h2>
          {campaign.artworkKeys.length === 0 ? (
            <p className="text-sm text-muted">Les visuels n&apos;ont pas encore été déposés. Ads Auto vous les envoie par e-mail ({COMPANY.email}).</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {campaign.artworkKeys.map((k) => (
                <li key={k}>
                  <a href={`/fichiers/${k}?t=${encodeURIComponent(token)}`} className="flex min-h-12 items-center gap-3 rounded-lg border border-line px-4 font-semibold hover:border-ink" download>
                    <FileIcon /> {k.split("/").pop()}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </section>

        {!done && (
          <section className="card flex flex-col gap-4 rounded-lg p-5" aria-labelledby="validate-title">
            <div className="flex flex-col gap-1">
              <h2 id="validate-title" className="font-display text-xl font-extrabold">Valider la pose</h2>
              <p className="text-sm text-muted">Une fois le flocage terminé : 2 à 6 photos nettes, véhicule entier, côtés gauche et droit et arrière. Elles servent de preuve à la marque.</p>
            </div>
            <form action={completeWrapByToken} className="flex flex-col gap-4" data-testid="wrap-complete-form">
              <input type="hidden" name="token" value={token} />
              <label className="flex min-h-32 cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-line bg-concrete p-5 text-center hover:border-ink">
                <CameraIcon />
                <span className="font-semibold">Prendre ou choisir les photos</span>
                <span className="text-xs text-muted">JPG, PNG ou WEBP · 10 Mo max par photo</span>
                <input type="file" name="photos" accept="image/jpeg,image/png,image/webp" capture="environment" multiple required className="w-full max-w-xs text-sm" data-testid="wrap-photos" />
              </label>
              <SubmitButton />
            </form>
          </section>
        )}

        <p className="text-center text-xs text-muted">Une question ? <a href={`mailto:${COMPANY.email}?subject=${encodeURIComponent(`Flocage ${campaign.contractRef} ${vehicle.code}`)}`} className="underline">{COMPANY.email}</a> · Ce lien est personnel.</p>
      </main>
    </div>
  );
}
