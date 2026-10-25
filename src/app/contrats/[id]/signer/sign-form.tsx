"use client";

import { useActionState, useState } from "react";
import { signContract, type SignState } from "../../actions";

export function SignForm({ contractId, signerName }: { contractId: string; signerName: string }) {
  const [state, action, pending] = useActionState<SignState, FormData>(signContract, undefined);
  // Champs contrôlés : React vide les formulaires après chaque envoi, même en cas d'erreur.
  const [name, setName] = useState("");
  const [accept, setAccept] = useState(false);
  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="contractId" value={contractId} />
      <label className="label">
        Tapez votre nom complet : {signerName}
        <input name="name" required autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} className="field font-display text-lg" />
      </label>
      <label className="flex items-start gap-2.5 text-sm">
        <input type="checkbox" name="accept" checked={accept} onChange={(e) => setAccept(e.target.checked)} className="mt-0.5 size-5 accent-asphalt" />
        Je déclare avoir lu et j&apos;accepte le présent contrat.
      </label>
      {state?.error && <p className="rounded-lg bg-danger-soft px-3 py-2 text-sm font-semibold text-danger" role="alert">{state.error}</p>}
      <button type="submit" disabled={pending} className="btn btn-lg btn-signal font-bold disabled:opacity-60">{pending ? "Signature…" : "Signer le contrat"}</button>
    </form>
  );
}
