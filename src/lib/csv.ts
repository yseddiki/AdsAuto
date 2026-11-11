/** Numéro de téléphone international (« +32 470 12 34 56 ») : chiffres et séparateurs seulement, jamais une formule. */
const PHONE_RE = /^\+[\d ()./-]{6,30}$/;

/**
 * Cellule CSV (séparateur « ; », lu tel quel par Excel en français) : guillemets doublés,
 * et apostrophe devant =, +, -, @ pour qu'un tableur n'exécute jamais une formule saisie dans un formulaire.
 * Exception : un numéro de téléphone « +32 … » (seulement des chiffres et séparateurs) sort tel quel.
 */
export function csvCell(v: string | number | null | undefined) {
  let s = v == null ? "" : String(v);
  if (/^[=+\-@\t\r]/.test(s) && !PHONE_RE.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}

/** Fichier CSV complet (BOM UTF-8 pour les accents dans Excel). */
export function csvFile(header: string[], rows: (string | number | null | undefined)[][]) {
  return `\uFEFF${[header, ...rows].map((r) => r.map(csvCell).join(";")).join("\r\n")}\r\n`;
}

export function csvResponseHeaders(filename: string) {
  return { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="${filename}"`, "cache-control": "no-store" };
}
