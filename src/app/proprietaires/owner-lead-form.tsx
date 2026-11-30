"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { CheckIcon } from "@/components/icons";
import { PlacementPicker } from "@/components/placement-picker";
import { LEAD_KM_RANGES, LEAD_SECTORS, LEAD_VEHICLE_TYPES, MAX_LEAD_VEHICLES } from "@/lib/owner-leads";
import { readSourceTags, type SourceTags } from "@/lib/utm";
import { MIN_PLACEMENTS, VEHICLE_COLORS, VEHICLE_MAKES, placementsFor, vehicleTypeOf, type PlacementId, type VehicleTypeId } from "@/lib/vehicle-options";

type Field =
  | "vehicleType" | "vehicleMake" | "vehicleModel" | "vehicleColor" | "kmPerDay"
  | "placements"
  | "fullName" | "phone" | "email" | "locality" | "vehicleCount" | "sector" | "consent";
type Errors = Partial<Record<Field | "form", string>>;

/** Les 3 étapes et leurs champs : une erreur (du navigateur ou du serveur) ramène à la première étape concernée. */
const STEPS: { title: string; fields: Field[] }[] = [
  { title: "Votre véhicule", fields: ["vehicleType", "vehicleMake", "vehicleModel", "vehicleColor", "kmPerDay"] },
  { title: "Emplacements", fields: ["placements"] },
  { title: "Vos coordonnées", fields: ["fullName", "phone", "email", "locality", "vehicleCount", "sector", "consent"] },
];

const MODEL_EXAMPLE: Record<VehicleTypeId, string> = { voiture: "ex. Clio", camionnette: "ex. Master", camion: "ex. Daily 20 m³" };

/** Groupe de choix en boutons radio natifs (gros boutons au doigt). */
function Choices({ name, legend, options, error, onChange, cols = "grid-cols-2" }: { name: string; legend: string; options: readonly { id: string; label: string }[]; error?: string; onChange?: (id: string) => void; cols?: string }) {
  return (
    <fieldset className="flex min-w-0 flex-col gap-2" aria-describedby={error ? `${name}-err` : undefined}>
      <legend className="mb-1 text-[15px] font-semibold">{legend}</legend>
      <div className={`grid gap-2 sm:flex sm:flex-wrap ${cols}`}>
        {options.map((o) => (
          <label
            key={o.id}
            className="choice choice-off flex cursor-pointer items-center justify-center px-2 text-center has-[:checked]:border-ink has-[:checked]:bg-ink has-[:checked]:text-paper has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-band sm:px-4"
          >
            <input type="radio" name={name} value={o.id} className="sr-only" onChange={onChange ? () => onChange(o.id) : undefined} data-testid={`lead-${name}-${o.id}`} />
            {o.label}
          </label>
        ))}
      </div>
      {error && <span id={`${name}-err`} className="text-sm font-semibold text-danger" role="alert">{error}</span>}
    </fieldset>
  );
}

export function OwnerLeadForm({ signupHref }: { signupHref: string }) {
  const [step, setStep] = useState(0);
  const [type, setType] = useState<VehicleTypeId | null>(null);
  const [placements, setPlacements] = useState<PlacementId[]>([]);
  const [count, setCount] = useState(1);
  const [errors, setErrors] = useState<Errors>({});
  const [status, setStatus] = useState<"idle" | "sending" | "done">("idle");
  const tags = useRef<SourceTags>({});
  const doneRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const stepRef = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);

  useEffect(() => {
    tags.current = readSourceTags();
  }, []);

  useEffect(() => {
    if (status === "done") doneRef.current?.focus();
  }, [status]);

  // Changement d'étape : le titre de l'étape reçoit le focus (lecteurs d'écran) et revient à l'écran. Pas au premier affichage.
  useEffect(() => {
    if (!moved.current) return;
    stepRef.current?.focus({ preventScroll: true });
    formRef.current?.scrollIntoView({ block: "start" });
  }, [step]);

  const goTo = (n: number) => {
    moved.current = true;
    setStep(n);
  };

  /** Changer de type garde les emplacements qui existent encore sur le nouveau schéma. */
  function chooseType(id: string) {
    const next = vehicleTypeOf(id);
    if (!next) return;
    setType(next);
    setPlacements((cur) => placementsFor(next).map((p) => p.id).filter((p) => cur.includes(p)));
  }

  /** Nouvelle sélection : l'ancien message « au moins 2 » ne doit pas rester affiché à côté d'un compteur correct. */
  function pickPlacements(next: PlacementId[]) {
    setPlacements(next);
    setErrors(({ placements: _old, ...rest }) => rest);
  }

  /** Contrôle rapide d'une étape dans le navigateur (le serveur revalide tout à l'envoi). */
  function checkStep(n: number, fd: FormData): Errors {
    const e: Errors = {};
    const text = (k: string) => String(fd.get(k) ?? "").trim();
    if (n === 0) {
      if (!type) e.vehicleType = "Choisissez un type de véhicule.";
      if (text("vehicleMake").length < 2) e.vehicleMake = "Indiquez la marque du véhicule.";
      if (!text("vehicleModel")) e.vehicleModel = "Indiquez le modèle.";
      if (!fd.get("vehicleColor")) e.vehicleColor = "Choisissez une couleur.";
      if (!fd.get("kmPerDay")) e.kmPerDay = "Choisissez une fourchette de kilomètres.";
    }
    if (n === 1 && placements.length < MIN_PLACEMENTS) e.placements = `Choisissez au moins ${MIN_PLACEMENTS} emplacements.`;
    return e;
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    // Étapes 1 et 2 : « Continuer » (ou la touche Entrée) passe à la suite si l'étape est complète.
    if (step < STEPS.length - 1) {
      const found = checkStep(step, fd);
      setErrors(found);
      if (!Object.keys(found).length) goTo(step + 1);
      return;
    }
    const payload = {
      fullName: fd.get("fullName"),
      company: fd.get("company"),
      phone: fd.get("phone"),
      email: fd.get("email"),
      locality: fd.get("locality"),
      vehicleType: type,
      vehicleMake: fd.get("vehicleMake"),
      vehicleModel: fd.get("vehicleModel"),
      vehicleColor: fd.get("vehicleColor"),
      placements,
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
        const got: Errors = json.errors ?? { form: "Une erreur est survenue." };
        setErrors(got);
        setStatus("idle");
        // Retour à la première étape qui contient une erreur ; la saisie est conservée (les 3 étapes restent dans la page).
        const back = STEPS.findIndex((s) => s.fields.some((f) => got[f]));
        if (back >= 0 && back !== step) goTo(back);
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
          {/* Le simulateur ne couvre que les camionnettes et les camions. */}
          {type !== "voiture" && <a href="#simulateur" className="btn btn-lg btn-outline-dark">Estimer mes gains</a>}
        </div>
      </div>
    );
  }

  const err = (k: keyof Errors) => errors[k] && <span className="font-semibold text-danger" role="alert">{errors[k]}</span>;
  const last = step === STEPS.length - 1;

  return (
    <form ref={formRef} onSubmit={onSubmit} noValidate className="card flex scroll-mt-4 flex-col gap-6 p-5 sm:p-8" data-testid="lead-form" data-step={step + 1}>
      {/* Progression */}
      <div className="flex flex-col gap-2">
        <div
          role="progressbar"
          aria-valuemin={1}
          aria-valuemax={STEPS.length}
          aria-valuenow={step + 1}
          aria-valuetext={`Étape ${step + 1} sur ${STEPS.length} : ${STEPS[step]!.title}`}
          className="grid grid-cols-3 gap-1.5"
          data-testid="lead-progress"
        >
          {STEPS.map((s, i) => <span key={s.title} className={`h-1.5 rounded-[2px] ${i <= step ? "bg-brand" : "bg-line-soft"}`} />)}
        </div>
        <span className="text-[13px] font-semibold text-muted">Étape {step + 1} sur {STEPS.length}</span>
        <h3 ref={stepRef} tabIndex={-1} className="font-display text-[28px] leading-none font-extrabold outline-none" data-testid="lead-step-title">{STEPS[step]!.title}</h3>
      </div>

      {/* 1. Votre véhicule */}
      <div className="flex flex-col gap-6" hidden={step !== 0} data-testid="lead-step-1">
        <Choices name="vehicleType" legend="Type de véhicule" options={LEAD_VEHICLE_TYPES} error={errors.vehicleType} onChange={chooseType} cols="grid-cols-3" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="label">
            Marque
            <input name="vehicleMake" list="lead-makes" autoComplete="off" maxLength={40} className="field" placeholder="ex. Renault" aria-invalid={!!errors.vehicleMake} data-testid="lead-vehicleMake" />
            <span className="text-[13px] font-normal text-muted">Toutes les marques sont acceptées.</span>
            {err("vehicleMake")}
          </label>
          <label className="label">
            Modèle
            <input name="vehicleModel" autoComplete="off" maxLength={60} className="field" placeholder={MODEL_EXAMPLE[type ?? "voiture"]} aria-invalid={!!errors.vehicleModel} data-testid="lead-vehicleModel" />
            {err("vehicleModel")}
          </label>
          <datalist id="lead-makes">{VEHICLE_MAKES.map((m) => <option key={m} value={m} />)}</datalist>
        </div>
        <fieldset className="flex min-w-0 flex-col gap-2" aria-describedby={errors.vehicleColor ? "vehicleColor-err" : undefined}>
          <legend className="mb-1 text-[15px] font-semibold">Couleur de la carrosserie</legend>
          <div className="grid grid-cols-3 gap-2">
            {VEHICLE_COLORS.map((c) => (
              <label
                key={c.id}
                className="choice choice-off flex cursor-pointer items-center gap-2 px-2.5 has-[:checked]:border-ink has-[:checked]:bg-ink has-[:checked]:text-paper has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-band"
              >
                <input type="radio" name="vehicleColor" value={c.id} className="sr-only" data-testid={`lead-vehicleColor-${c.id}`} />
                <span aria-hidden="true" className={`size-5 shrink-0 rounded-[3px] border border-line ${c.hex ? "" : "border-dashed bg-paper"}`} style={c.hex ? { backgroundColor: c.hex } : undefined} />
                {c.label}
              </label>
            ))}
          </div>
          {errors.vehicleColor && <span id="vehicleColor-err" className="text-sm font-semibold text-danger" role="alert">{errors.vehicleColor}</span>}
        </fieldset>
        <Choices name="kmPerDay" legend="Kilomètres par jour (environ)" options={LEAD_KM_RANGES} error={errors.kmPerDay} />
      </div>

      {/* 2. Emplacements */}
      <div className="flex flex-col gap-4" hidden={step !== 1} data-testid="lead-step-2">
        <p className="text-[15px] text-muted">
          Touchez le schéma ou cochez la liste. Vous décidez de ce qui peut être floqué&nbsp;; les marques choisissent parmi ces emplacements.
        </p>
        {type && <PlacementPicker type={type} value={placements} onChange={pickPlacements} error={errors.placements} idPrefix="lead-placements" />}
      </div>

      {/* 3. Vos coordonnées */}
      <div className="flex flex-col gap-6" hidden={step !== 2} data-testid="lead-step-3">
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

        <Choices name="sector" legend="Votre activité" options={LEAD_SECTORS} error={errors.sector} />

        <div className="flex flex-col gap-2">
          <span className="text-[15px] font-semibold" id="lead-count-label">Nombre de véhicules</span>
          <div className="flex items-center gap-2" role="group" aria-labelledby="lead-count-label">
            <button type="button" onClick={() => setCount((n) => Math.max(1, n - 1))} aria-label="Un véhicule de moins" className="size-12 rounded-[4px] border border-line bg-paper text-2xl hover:border-ink">−</button>
            <span className="min-w-14 text-center font-display text-[32px] font-bold tabular-nums" aria-live="polite" data-testid="lead-count">{count}</span>
            <button type="button" onClick={() => setCount((n) => Math.min(MAX_LEAD_VEHICLES, n + 1))} aria-label="Un véhicule de plus" className="size-12 rounded-[4px] border border-line bg-paper text-2xl hover:border-ink">+</button>
          </div>
          <span className="text-[13px] text-muted">Plusieurs véhicules&nbsp;? Vous venez de décrire le premier, nous verrons les autres ensemble.</span>
          {err("vehicleCount")}
        </div>

        <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />

        <div className="flex flex-col gap-2 border-t border-line-soft pt-5">
          <label className="flex min-h-11 cursor-pointer items-start gap-3 text-[15px]">
            <input type="checkbox" name="consent" className="mt-1 size-5 shrink-0 accent-brand" aria-invalid={!!errors.consent} data-testid="lead-consent" />
            <span>J&apos;accepte qu&apos;Ads Auto me recontacte par téléphone ou par e-mail au sujet de mon véhicule.</span>
          </label>
          {err("consent")}
          <span className="text-[13px] text-muted">
            Vos coordonnées servent uniquement à vous recontacter au sujet de votre véhicule.{" "}
            <Link href="/confidentialite" className="underline hover:text-ink">Confidentialité</Link>
          </span>
        </div>
      </div>

      {errors.form && <p className="rounded-[4px] bg-danger-soft px-3 py-2 text-sm font-semibold text-danger" role="alert">{errors.form}</p>}
      <div className="flex flex-col-reverse gap-3 sm:flex-row">
        {step > 0 && (
          <button type="button" onClick={() => { setErrors({}); goTo(step - 1); }} className="btn btn-lg btn-outline-dark w-full sm:w-auto" data-testid="lead-back">
            Retour
          </button>
        )}
        <button type="submit" disabled={status === "sending"} className="btn btn-lg btn-primary w-full font-bold disabled:opacity-60 sm:w-auto" data-testid={last ? "lead-submit" : "lead-next"}>
          {last ? (status === "sending" ? "Envoi…" : "Envoyer ma pré-inscription") : "Continuer"}
        </button>
      </div>
      <span className="text-[13px] text-muted">
        Gratuit, sans engagement. Vous avez déjà un compte ou préférez tout faire maintenant&nbsp;?{" "}
        <a href={signupHref} className="font-semibold text-brand underline underline-offset-2">Créer directement mon espace</a>
      </span>
    </form>
  );
}
