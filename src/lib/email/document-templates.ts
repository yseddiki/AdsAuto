/**
 * E-mails au propriétaire après la vérification d'un de ses documents (pièce d'identité, certificat, assurance).
 * Réutilise le gabarit « la plaque » de templates.ts.
 */
import { SITE_URL } from "../config";
import { C, button, esc, layout } from "./templates";
import type { OutgoingEmail } from "./send";

export interface DocumentReview {
  to: string;
  firstName: string;
  /** Libellé du document : « Pièce d'identité », « Attestation d'assurance »… */
  kind: string;
  /** Véhicule concerné (modèle · plaque), null pour la pièce d'identité */
  vehicle: string | null;
  decision: "verifie" | "refuse";
  reason: string | null;
  /** Le fichier a été supprimé de nos serveurs après la décision */
  fileDeleted: boolean;
}

export function documentReviewedEmail(r: DocumentReview): OutgoingEmail {
  const ok = r.decision === "verifie";
  const what = `${r.kind}${r.vehicle ? ` (${r.vehicle})` : ""}`;
  const link = `${SITE_URL}/prestataire#documents`;
  const deletedNote = r.fileDeleted
    ? "Le fichier a été supprimé de nos serveurs : nous gardons seulement la date et le résultat du contrôle."
    : "Le document reste dans votre espace pendant la collaboration ; vous pouvez le remplacer ou le supprimer à tout moment.";

  const box = ok
    ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.okSoft};border-radius:4px;"><tr><td style="padding:18px 20px;">
<div style="font-size:14px;font-weight:700;color:${C.ok};">Document vérifié</div>
<div style="margin-top:4px;font-size:18px;font-weight:700;">${esc(what)}</div></td></tr></table>`
    : `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.brandSoft};border-radius:4px;"><tr><td style="padding:18px 20px;">
<div style="font-size:14px;font-weight:700;color:${C.danger};">Document refusé</div>
<div style="margin-top:4px;font-size:18px;font-weight:700;">${esc(what)}</div>
${r.reason ? `<div style="margin-top:8px;font-size:15px;"><strong>Motif :</strong> ${esc(r.reason)}</div>` : ""}</td></tr></table>`;

  const html = layout({
    preheader: ok ? `${what} : vérifié.` : `${what} : à renvoyer.`,
    heroHtml: "",
    bodyHtml: `
<p style="margin:0 0 16px;">Bonjour ${esc(r.firstName)},</p>
${box}
<p style="margin:16px 0 0;">${ok ? "Merci, c'est en ordre." : "Pouvez-vous nous envoyer un nouveau document depuis votre espace ? Pensez à masquer le numéro de registre national s'il apparaît."}</p>
<p style="margin:8px 0 0;font-size:14px;color:${C.muted};">${esc(deletedNote)}</p>
<p style="margin:20px 0 0;">${button(link, ok ? "Voir mes documents" : "Envoyer un nouveau document")}</p>`,
    footer: "Vous recevez cet e-mail car vous avez envoyé un document à Ads Auto pour inscrire votre véhicule. Ces documents ne sont jamais transmis aux marques.",
  });

  const text = [
    `Bonjour ${r.firstName},`,
    ok ? `${what} : vérifié. Merci, c'est en ordre.` : `${what} : refusé.${r.reason ? ` Motif : ${r.reason}` : ""} Merci d'en envoyer un nouveau depuis votre espace.`,
    deletedNote,
    link,
  ].join("\n\n");

  return { to: r.to, subject: ok ? `Document vérifié : ${r.kind}` : `Document à renvoyer : ${r.kind}`, html, text, category: "provider-document" };
}
