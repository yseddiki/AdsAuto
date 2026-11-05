import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Logo } from "@/components/site-chrome";
import { CameraIcon, CheckIcon, FileIcon } from "@/components/icons";
import { COMPANY } from "@/lib/config";
import { getWrapJobByToken } from "@/lib/wrapping";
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

  return (
    <div className="min-h-screen bg-surface">
      <header className="bg-asphalt text-surface">
        <div className="mx-auto flex max-w-[760px] items-center justify-between gap-4 px-4 py-3.5">
          <Logo size={22} />
          <span className="text-sm font-semibold text-signal">Fiche d&apos;intervention</span>
        </div>
      </header>
      <main className="mx-auto flex max-w-[760px] flex-col gap-5 px-4 py-8">
        <div className="flex flex-col gap-1">
          <span className="eyebrow text-signal-ink">{campaign.contractRef} · {vehicle.code}</span>
          <h1 className="h-display text-[clamp(30px,6vw,44px)] leading-[1.02]">Flocage {brand.name}</h1>
          {wrapper && <p className="text-muted">Pour {wrapper.name}{wrapper.company ? ` · ${wrapper.company}` : ""}</p>}
        </div>

        {(ok || done) && (
          <p role="status" className="flex items-center gap-2 rounded-xl bg-route-soft p-4 font-semibold text-route" data-testid="wrap-done">
            <CheckIcon /> Pose validée{link.wrappedOn ? ` le ${new Date(`${link.wrappedOn}T12:00:00Z`).toLocaleDateString("fr-BE")}` : ""}. Merci ! Adsmove et la marque sont prévenus.
          </p>
        )}
        {err && <p role="alert" className="rounded-xl bg-danger-soft p-4 font-semibold text-danger">{err}</p>}

        <section className="card flex flex-col gap-0 overflow-hidden rounded-[20px]" aria-label="Rendez-vous">
          {[
            ["Quand", when(link.wrapScheduledAt)],
            ["Où", link.wrapAddress ?? "À convenir avec le propriétaire"],
            ["Véhicule", `${vehicle.model}${vehicle.plate ? ` · ${vehicle.plate}` : ""}${vehicle.color ? ` · ${vehicle.color}` : ""}`],
            ["Surface", `≈ ${vehicle.surfaceM2} m²`],
            ["Travail", campaign.wrap ?? "Flocage complet"],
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

        {link.wrapNotes && (
          <section className="rounded-[20px] bg-signal-soft p-5">
            <h2 className="mb-1 font-bold">Consignes Adsmove</h2>
            <p className="whitespace-pre-line">{link.wrapNotes}</p>
          </section>
        )}

        <section className="card flex flex-col gap-3 rounded-[20px] p-5" aria-labelledby="visuals-title">
          <h2 id="visuals-title" className="font-display text-xl font-extrabold">Visuels à poser</h2>
          {campaign.artworkKeys.length === 0 ? (
            <p className="text-sm text-muted">Les visuels n&apos;ont pas encore été déposés. Adsmove vous les envoie par e-mail ({COMPANY.email}).</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {campaign.artworkKeys.map((k) => (
                <li key={k}>
                  <a href={`/fichiers/${k}?t=${encodeURIComponent(token)}`} className="flex min-h-12 items-center gap-3 rounded-xl border border-line px-4 font-semibold hover:border-asphalt" download>
                    <FileIcon /> {k.split("/").pop()}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </section>

        {!done && (
          <section className="card flex flex-col gap-4 rounded-[20px] p-5" aria-labelledby="validate-title">
            <div className="flex flex-col gap-1">
              <h2 id="validate-title" className="font-display text-xl font-extrabold">Valider la pose</h2>
              <p className="text-sm text-muted">Une fois le flocage terminé : 2 à 6 photos nettes, véhicule entier, côtés gauche et droit et arrière. Elles servent de preuve à la marque.</p>
            </div>
            <form action={completeWrapByToken} className="flex flex-col gap-4" data-testid="wrap-complete-form">
              <input type="hidden" name="token" value={token} />
              <label className="flex min-h-32 cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-line bg-surface p-5 text-center hover:border-asphalt">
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
