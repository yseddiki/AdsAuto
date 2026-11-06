"use client";

import { useFormStatus } from "react-dom";

/** Bouton d'envoi avec état de chargement (l'envoi des photos peut prendre quelques secondes sur mobile). */
export function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className="btn btn-lg btn-primary w-full font-bold disabled:opacity-60" data-testid="wrap-submit">
      {pending ? "Envoi des photos…" : "Flocage posé : envoyer les photos"}
    </button>
  );
}
