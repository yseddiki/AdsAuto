/**
 * Provenance des visiteurs (paramètres utm_* et ref des liens d'e-mails de prospection).
 * Module partagé navigateur / serveur : pas d'accès à la base.
 */

export type SourceTags = { utmSource?: string; utmCampaign?: string; utmContent?: string; ref?: string };

// Caractères de contrôle et retours à la ligne : jamais utiles dans un champ d'une ligne.
const CONTROL_RE = /[\u0000-\u001f\u007f]/g;

/** Paramètre de provenance : texte court nettoyé (100 caractères), ou null. */
export function cleanTag(v: unknown): string | null {
  const s = typeof v === "string" ? v.replace(CONTROL_RE, " ").trim().slice(0, 100) : "";
  return s ? s : null;
}

const STORAGE_KEY = "adsauto_source";

/**
 * Navigateur uniquement. Lit les paramètres de l'URL ; s'il y en a, ils sont gardés pour la session
 * (le visiteur peut arriver sur une page et remplir le formulaire d'une autre). Sinon, ceux de la session.
 */
export function readSourceTags(): SourceTags {
  const q = new URLSearchParams(window.location.search);
  const fromUrl: SourceTags = {
    utmSource: q.get("utm_source") ?? undefined,
    utmCampaign: q.get("utm_campaign") ?? undefined,
    utmContent: q.get("utm_content") ?? undefined,
    ref: q.get("ref") ?? undefined,
  };
  try {
    if (Object.values(fromUrl).some(Boolean)) {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(fromUrl));
      return fromUrl;
    }
    const saved = sessionStorage.getItem(STORAGE_KEY);
    return saved ? (JSON.parse(saved) as SourceTags) : {};
  } catch {
    return fromUrl;
  }
}

/** Provenance lisible : « email · vague1 · bouton-haut · ref : salon », ou « Direct ». */
export function sourceLabel(l: { utmSource?: string | null; utmCampaign?: string | null; utmContent?: string | null; ref?: string | null }) {
  const utm = [l.utmSource, l.utmCampaign, l.utmContent].filter(Boolean).join(" · ");
  return [utm, l.ref ? `ref : ${l.ref}` : ""].filter(Boolean).join(" · ") || "Direct";
}
