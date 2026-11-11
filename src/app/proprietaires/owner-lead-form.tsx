"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { CheckIcon } from "@/components/icons";
import { LEAD_KM_RANGES, LEAD_SECTORS, LEAD_VEHICLE_TYPES, MAX_LEAD_VEHICLES } from "@/lib/owner-leads";

type Errors = Partial<Record<"fullName" | "phone" | "email" | "locality" | "vehicleType" | "vehicleCount" | "kmPerDay" | "sector" | "consent" | "form", string>>;
type Tags = { utmSource?: string; utmCampaign?: string; utmContent?: string; ref?: string };

const TAGS_KEY = "adsauto_preinscription_source";

/** Paramètres de provenance de l'URL (e-mail de prospection), gardés pour la session si le visiteur navigue. */
function readTags(): Tags {
  const q = new URLSearchParams(window.location.search);
  const fromUrl: Tags = {
    utmSource: q.get("utm_source") ?? undefined,
    utmCampaign: q.get("utm_campaign") ?? undefined,
    utmContent: q.get("utm_content") ?? undefined,
    ref: q.get("ref") ?? undefined,
  };
  try {
    if (Object.values(fromUrl).some(Boolean)) {
      sessionStorage.setItem(TAGS_KEY, JSON.stringify(fromUrl));
      return fromUrl;
    }
    const saved = sessionStorage.getItem(TAGS_KEY);
    return saved ? (JSON.parse(saved) as Tags) : {};
  } catch {
    return fromUrl;
  }
}

/** Groupe de choix en boutons radio natifs (gros boutons au doigt, lisibles sans JavaScript). */
function Choices({ name, legend, options, error }: { name: string; legend: string; options: readonly { id: string; label: string }[]; error?: string }) {
  return (
    <fieldset className="flex flex-col gap-2" aria-describedby={error ? `${name}-err` : undefined}>
      <legend className="mb-1 text-[15px] font-semibold">{legend}</legend>
      <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
        {options.map((o) => (
          <label
            key={o.id}
            className="choice choice-off flex cursor-pointer items-center justify-center text-center has-[:checked]:border-ink has-[:checked]:bg-ink has-[:checked]:text-paper has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-band"
          >
            <input type="radio" name={name} value={o.id} className="sr-only" data-testid={`lead-${name}-${o.id}`} />
            {o.label}
          </label>
        ))}
      </div>
      {error && <span id={`${name}-err`} className="text-sm font-semibold text-danger" role="alert">{error}</span>}
    </fieldset>
  );
}

export function OwnerLeadForm({ signupHref }: { signupHref: string }) {
  const [count, setCount] = useState(1);
  const [errors, setErrors] = useState<Errors>({});
  const [status, setStatus] = useState<"idle" | "sending" | "done">("idle");
  const tags = useRef<Tags>({});
  const doneRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    tags.current = readTags();
  }, []);

  useEffect(() => {
    if (status === "done") doneRef.current?.focus();
  }, [status]);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const payload = {
      fullName: fd.get("fullName"),
      company: fd.get("company"),
      phone: fd.get("phone"),
      email: fd.get("email"),
      locality: fd.get("locality"),
      vehicleType: fd.get("vehicleType"),
      vehicleCount: count,
      kmPerDay: fd.get("kmPerDay"),
      sector: fd.get("sector"),
      consent: fd.get("consent") === "on",
      website: fd.get("website"),
      ...tags.current,
    };
    setStatus("sending");
    setErrors({});
    try {
      const res = await fetch("/api/preinscription", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(payload) });
      const json = await res.json();
      if (!json.ok) {
        setErrors(json.errors ?? { form: "Une erreur est survenue." });
        setStatus("idle");
        return;
      }
      setStatus("done");
    } catch {
      setErrors({ form: "Connexion impossible. Réessayez dans un instant." });
      setStatus("idle");
    }
  }

  if (status === "done") {
    return (
      <div ref={doneRef} tabIndex={-1} className="card flex flex-col items-start gap-4 p-6 outline-none sm:p-9" data-testid="lead-done">
        <span className="inline-flex size-12 items-center justify-center rounded-[4px] bg-ok-soft text-ok"><CheckIcon size={28} /></span>
        <h3 className="h-display text-[clamp(30px,4vw,40px)]">Pré-inscription envoyée.</h3>
        <p className="max-w-xl text-lg text-muted">
          Merci&nbsp;! Vous recevez une confirmation par e-mail. Nous vous contactons pour faire connaissance et vérifier que votre véhicule correspond aux
          campagnes.
        </p>
        <p className="max-w-xl text-muted">Pour gagner du temps, créez votre espace avec la même adresse e-mail et ajoutez votre véhicule.</p>
        <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
          <a href={signupHref} className="btn btn-lg btn-primary font-bold">Créer mon espace</a>
          <a href="#simulateur" className="btn btn-lg btn-outline-dark">Estimer mes gains</a>
        </div>
      </div>
    );
  }

  const err = (k: keyof Errors) => errors[k] && <span className="font-semibold text-danger" role="alert">{errors[k]}</span>;

  return (
    <form onSubmit={onSubmit} noValidate className="card flex flex-col gap-6 p-5 sm:p-8" data-testid="lead-form">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <label className="label sm:col-span-2">
          Prénom et nom
          <input name="fullName" required autoComplete="name" className="field" aria-invalid={!!errors.fullName} data-testid="lead-fullName" />
          {err("fullName")}
        </label>
        <label className="label sm:col-span-2">
          Société <span className="font-normal text-muted">(facultatif)</span>
          <input name="company" autoComplete="organization" className="field" placeholder="ex. Déménagements Dupont" />
        </label>
        <label className="label">
          Téléphone
          <input name="phone" type="tel" inputMode="tel" required autoComplete="tel" className="field" placeholder="0470 12 34 56" aria-invalid={!!errors.phone} data-testid="lead-phone" />
          {err("phone")}
        </label>
        <label className="label">
          E-mail
          <input name="email" type="email" inputMode="email" required autoComplete="email" className="field" aria-invalid={!!errors.email} data-testid="lead-email" />
          {err("email")}
        </label>
        <label className="label sm:col-span-2">
          Commune ou code postal
          <input name="locality" required autoComplete="address-level2" className="field" placeholder="ex. Anderlecht ou 1070" aria-invalid={!!errors.locality} data-testid="lead-locality" />
          {err("locality")}
        </label>
      </div>

      <Choices name="vehicleType" legend="Type de véhicule" options={LEAD_VEHICLE_TYPES} error={errors.vehicleType} />

      <div className="flex flex-col gap-2">
        <span className="text-[15px] font-semibold" id="lead-count-label">Nombre de véhicules</span>
        <div className="flex items-center gap-2" role="group" aria-labelledby="lead-count-label">
          <button type="button" onClick={() => setCount((n) => Math.max(1, n - 1))} aria-label="Un véhicule de moins" className="size-12 rounded-[4px] border border-line bg-paper text-2xl hover:border-ink">−</button>
          <span className="min-w-14 text-center font-display text-[32px] font-bold tabular-nums" aria-live="polite" data-testid="lead-count">{count}</span>
          <button type="button" onClick={() => setCount((n) => Math.min(MAX_LEAD_VEHICLES, n + 1))} aria-label="Un véhicule de plus" className="size-12 rounded-[4px] border border-line bg-paper text-2xl hover:border-ink">+</button>
        </div>
        {err("vehicleCount")}
      </div>

      <Choices name="kmPerDay" legend="Kilomètres par jour (environ)" options={LEAD_KM_RANGES} error={errors.kmPerDay} />
      <Choices name="sector" legend="Votre secteur" options={LEAD_SECTORS} error={errors.sector} />

      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />

      <div className="flex flex-col gap-2 border-t border-line-soft pt-5">
        <label className="flex cursor-pointer items-start gap-3 text-[15px]">
          <input type="checkbox" name="consent" className="mt-1 size-5 shrink-0 accent-brand" aria-invalid={!!errors.consent} data-testid="lead-consent" />
          <span>J&apos;accepte qu&apos;Ads Auto me recontacte par téléphone ou par e-mail au sujet de mon véhicule.</span>
        </label>
        {err("consent")}
        <span className="text-[13px] text-muted">
          Vos coordonnées servent uniquement à vous recontacter au sujet de votre véhicule.{" "}
          <Link href="/confidentialite" className="underline hover:text-ink">Confidentialité</Link>
        </span>
      </div>

      {errors.form && <p className="rounded-[4px] bg-danger-soft px-3 py-2 text-sm font-semibold text-danger" role="alert">{errors.form}</p>}
      <button type="submit" disabled={status === "sending"} className="btn btn-lg btn-primary w-full font-bold disabled:opacity-60 sm:w-auto sm:self-start" data-testid="lead-submit">
        {status === "sending" ? "Envoi…" : "Envoyer ma pré-inscription"}
      </button>
      <span className="text-[13px] text-muted">
        Gratuit, sans engagement. Vous avez déjà un compte ou préférez tout faire maintenant&nbsp;?{" "}
        <a href={signupHref} className="font-semibold text-brand underline underline-offset-2">Créer directement mon espace</a>
      </span>
    </form>
  );
}
