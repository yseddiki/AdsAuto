import "server-only";

/**
 * Limite de débit simple, en mémoire, par clé (formulaire + adresse IP) sur une fenêtre glissante.
 * Suffit contre un robot qui martèle un formulaire public depuis une adresse. Limite : chaque instance
 * du serveur a son propre compteur (une seule instance aujourd'hui sur App Platform) et il repart à zéro
 * à chaque déploiement.
 */
const g = globalThis as unknown as { __adsautoRate?: Map<string, number[]> };
const hits: Map<string, number[]> = (g.__adsautoRate ??= new Map<string, number[]>());
const MAX_KEYS = 10_000;

/** true si l'appel est autorisé, false si la limite est atteinte. */
export function rateLimit(key: string, limit: number, windowMs: number, now = Date.now()): boolean {
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (recent.length >= limit) {
    hits.set(key, recent);
    return false;
  }
  recent.push(now);
  hits.set(key, recent);
  // Ménage : on oublie les clés les plus anciennes si la table grossit trop.
  if (hits.size > MAX_KEYS) {
    for (const k of hits.keys()) {
      hits.delete(k);
      if (hits.size <= MAX_KEYS / 2) break;
    }
  }
  return true;
}

/**
 * Adresse IP du visiteur. App Platform la donne dans `do-connecting-ip` (posé par son proxy, non falsifiable) ;
 * à défaut, premier élément de x-forwarded-for (falsifiable par le client : suffisant en développement).
 */
export function clientIp(h: Headers): string {
  return h.get("do-connecting-ip")?.trim() || (h.get("x-forwarded-for") ?? "").split(",")[0]!.trim() || h.get("x-real-ip") || "inconnue";
}

/**
 * Limites des formulaires publics, par adresse IP et sur 10 minutes :
 * - FORM_LIMIT : toutes les requêtes (un visiteur qui corrige ses erreurs n'est pas bloqué avant 30 essais) ;
 * - FORM_SUBMIT_LIMIT : envois valides, ceux qui écrivent en base et envoient des e-mails.
 */
export const FORM_LIMIT = { limit: 30, windowMs: 10 * 60 * 1000 } as const;
export const FORM_SUBMIT_LIMIT = { limit: 5, windowMs: 10 * 60 * 1000 } as const;
