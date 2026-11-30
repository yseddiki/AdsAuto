/**
 * Journal des erreurs serveur : une ligne par incident, avec la référence affichée au visiteur
 * sur la page « Incident technique » (src/app/error.tsx). Pour retrouver la cause d'une référence :
 * DigitalOcean → App → Runtime Logs → chercher « ref=<référence> ».
 * Aucune donnée personnelle : ni cookies, ni paramètres d'URL, ni corps de requête.
 */
export function onRequestError(
  err: unknown,
  request: { path: string; method: string },
  context: { routePath: string; routeType: string },
) {
  const e = err as { digest?: string; message?: string; stack?: string };
  const path = request.path.split("?")[0];
  console.error(`[incident] ref=${e?.digest ?? "?"} ${request.method} ${path} (${context.routeType} ${context.routePath}) : ${e?.message ?? String(err)}`);
  if (e?.stack) console.error(e.stack);
}
