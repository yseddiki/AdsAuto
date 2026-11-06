"use client";

import { useFormStatus } from "react-dom";

/** Bouton d'envoi avec état de chargement (une photo prise au téléphone peut mettre quelques secondes à partir). */
export function DocumentSubmit({ label, pendingLabel = "Envoi…", variant = "primary" }: { label: string; pendingLabel?: string; variant?: "primary" | "outline" }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className={`btn min-h-11 w-full px-4 text-sm font-bold disabled:opacity-60 sm:w-auto ${variant === "primary" ? "btn-primary" : "btn-outline-dark"}`}
    >
      {pending ? pendingLabel : label}
    </button>
  );
}
