"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { acceptProposalAction, type AcceptState } from "../../actions";

export function AcceptForm({ token, initial }: { token: string; initial: { company: string; vatNumber: string; address: string; signerName: string } }) {
  const [state, action, pending] = useActionState<AcceptState, FormData>(acceptProposalAction, undefined);
  // Champs contrôlés : conservés si le serveur renvoie une erreur.
  const [f, setF] = useState(initial);
  const bind = (k: keyof typeof f) => ({ value: f[k], onChange: (e: React.ChangeEvent<HTMLInputElement>) => setF((x) => ({ ...x, [k]: e.target.value })) });
  const err = (k: string) => state?.errors?.[k] && <span id={`${k}-err`} className="text-sm font-semibold text-danger">{state.errors[k]}</span>;

  return (
    <form action={action} className="flex flex-col gap-5" data-testid="accept-form" noValidate>
      <input type="hidden" name="token" value={token} />
      {state?.errors?.form && <p role="alert" className="rounded-lg bg-danger-soft p-3 text-sm font-semibold text-danger">{state.errors.form}</p>}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <label className="label sm:col-span-2">Raison sociale *<input name="company" {...bind("company")} className="field" autoComplete="organization" aria-invalid={!!state?.errors?.company} aria-describedby="company-err" />{err("company")}</label>
        <label className="label">N° d&apos;entreprise / TVA<input name="vatNumber" {...bind("vatNumber")} className="field" placeholder="BE0123.456.789" aria-invalid={!!state?.errors?.vatNumber} aria-describedby="vatNumber-err" />{err("vatNumber")}</label>
        <label className="label">Signataire *<input name="signerName" {...bind("signerName")} className="field" autoComplete="name" placeholder="Prénom Nom" aria-invalid={!!state?.errors?.signerName} aria-describedby="signerName-err" />{err("signerName")}</label>
        <label className="label sm:col-span-2">Adresse du siège *<input name="address" {...bind("address")} className="field" autoComplete="street-address" placeholder="Rue, numéro, code postal, commune" aria-invalid={!!state?.errors?.address} aria-describedby="address-err" />{err("address")}</label>
      </div>
      <label className="flex items-start gap-3 text-sm">
        <input type="checkbox" name="terms" className="mt-0.5 size-5 accent-[#16181D]" aria-invalid={!!state?.errors?.terms} aria-describedby="terms-err" />
        <span>J&apos;accepte les <Link href="/conditions-generales" target="_blank" className="font-semibold underline">conditions générales</Link> et la <Link href="/confidentialite" target="_blank" className="font-semibold underline">politique de confidentialité</Link>.</span>
      </label>
      {err("terms")}
      <button type="submit" disabled={pending} className="btn btn-lg btn-primary font-bold disabled:opacity-60" data-testid="accept-submit">
        {pending ? "Préparation du contrat…" : "Accepter et préparer le contrat"}
      </button>
      <p className="text-xs text-muted">Rien n&apos;est facturé à cette étape : vous relisez et signez le contrat, puis vous payez le premier mois.</p>
    </form>
  );
}
