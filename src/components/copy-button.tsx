"use client";

import { useState } from "react";

/** Copie un texte (lien de proposition…) avec retour visuel et annonce aux lecteurs d'écran. */
export function CopyButton({ text, label = "Copier le lien", className = "btn btn-outline-dark", testId }: { text: string; label?: string; className?: string; testId?: string }) {
  const [state, setState] = useState<"idle" | "ok" | "err">("idle");
  return (
    <button
      type="button"
      className={className}
      data-testid={testId}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setState("ok");
        } catch {
          setState("err");
        }
        window.setTimeout(() => setState("idle"), 2200);
      }}
    >
      <span aria-live="polite">{state === "ok" ? "Lien copié ✓" : state === "err" ? "Copie impossible" : label}</span>
    </button>
  );
}
