"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { completeSignup, type SignupState } from "../actions";

export function SignupForm({ next = "", initialKind = "marque" }: { next?: string; initialKind?: "marque" | "prestataire" }) {
  const [kind, setKind] = useState<"marque" | "prestataire">(initialKind);
  const [state, action, pending] = useActionState<SignupState, FormData>(completeSignup, undefined);
  // Champs contrôlés : React vide les formulaires après chaque envoi, même en cas d'erreur.
  const [f, setF] = useState({ company: "", firstName: "", lastName: "", providerCompany: "", phone: "" });
  const bind = (k: keyof typeof f) => ({ value: f[k], onChange: (e: React.ChangeEvent<HTMLInputElement>) => setF((x) => ({ ...x, [k]: e.target.value })) });
  const err = (k: string) => state?.errors?.[k] && <span className="font-semibold text-danger">{state.errors[k]}</span>;

  return (
    <form action={action} className="flex flex-col gap-5" data-testid="signup-form">
      <input type="hidden" name="next" value={next} />
      <fieldset className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <legend className="mb-2 text-sm font-semibold">Je suis…</legend>
        {(
          [
            ["marque", "Une marque", "Je veux afficher ma marque sur des véhicules"],
            ["prestataire", "Un prestataire", "J'ai une camionnette ou un camion qui roule"],
          ] as const
        ).map(([id, title, hint]) => (
          <label key={id} className={`flex cursor-pointer flex-col gap-1 rounded-lg border-2 p-4 ${kind === id ? "border-brand bg-brand-soft" : "border-line hover:border-ink"}`}>
            <input type="radio" name="kind" value={id} checked={kind === id} onChange={() => setKind(id)} className="sr-only" />
            <strong>{title}</strong>
            <span className="text-sm text-muted">{hint}</span>
          </label>
        ))}
      </fieldset>
      {err("kind")}

      {kind === "marque" ? (
        <label className="label">Nom de l&apos;entreprise<input name="company" {...bind("company")} className="field" autoComplete="organization" />{err("company")}</label>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="label">Prénom<input name="firstName" {...bind("firstName")} className="field" autoComplete="given-name" />{err("firstName")}</label>
          <label className="label">Nom<input name="lastName" {...bind("lastName")} className="field" autoComplete="family-name" />{err("lastName")}</label>
          <label className="label sm:col-span-2">Entreprise (facultatif)<input name="company" {...bind("providerCompany")} className="field" placeholder="ex. Déménagements Dupont" /></label>
        </div>
      )}
      <label className="label">Téléphone<input name="phone" type="tel" {...bind("phone")} className="field" autoComplete="tel" /></label>
      <button type="submit" disabled={pending} className="btn btn-lg btn-primary self-start font-bold disabled:opacity-60">
        {pending ? "Création…" : "Ouvrir mon espace"}
      </button>
      <p className="text-[13px] text-muted">
        En ouvrant votre espace, vous acceptez les <Link href="/conditions-generales" className="link">conditions générales</Link>. Vos données sont traitées selon notre{" "}
        <Link href="/confidentialite" className="link">politique de confidentialité</Link>.
      </p>
    </form>
  );
}
