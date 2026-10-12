"use client";

import { useActionState } from "react";
import { generateGpsKey, type GpsKeyState } from "../actions";

/** Génère la clé du boîtier GPS d'un véhicule ; elle n'est affichée qu'une seule fois. */
export function GpsKeyForm({ vehicleId, hasKey }: { vehicleId: string; hasKey: boolean }) {
  const [state, action, pending] = useActionState<GpsKeyState, FormData>(generateGpsKey, undefined);
  if (state?.key) {
    return (
      <div className="flex flex-col gap-1 rounded-lg bg-signal-soft p-2 text-xs">
        <span className="font-semibold">Clé à copier dans le boîtier (affichée une seule fois) :</span>
        <code className="break-all select-all">{state.key}</code>
      </div>
    );
  }
  return (
    <form action={action}>
      <input type="hidden" name="vehicleId" value={vehicleId} />
      <button type="submit" disabled={pending} className="text-sm font-semibold text-signal-ink underline disabled:opacity-60">
        {hasKey ? "Régénérer la clé GPS" : "Générer une clé GPS"}
      </button>
      {state?.error && <span className="ml-2 text-xs text-danger">{state.error}</span>}
    </form>
  );
}
