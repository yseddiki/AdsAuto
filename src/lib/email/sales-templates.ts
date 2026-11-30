/**
 * E-mails de l'outil de vente, du flocage et des versements aux prestataires.
 */
import { C, DISPLAY, button, esc, layout } from "./templates";
import type { OutgoingEmail } from "./send";
import { COMPANY, SITE_URL, vatTerms, withExcl } from "../config";
import { frDay } from "../format";
import { PLANS, euro } from "../plans";

type ProposalLike = {
  reference: string;
  token: string;
  company: string;
  contactName: string | null;
  email: string | null;
  title: string;
  message: string | null;
  plan: "essentiel" | "pro";
  vehicleCount: number;
  months: number;
  monthlyPriceCents: number;
  cities: string[];
  validUntil: string;
  declineReason?: string | null;
};

const rowsTable = (rows: [string, string][]) =>
  `<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${rows
    .map(([k, v]) => `<tr><td style="padding:7px 12px 7px 0;color:${C.muted};vertical-align:top;white-space:nowrap;">${esc(k)}</td><td style="padding:7px 0;font-weight:600;">${esc(v)}</td></tr>`)
    .join("")}</table>`;

const hero = (title: string, sub?: string) =>
  `<div style="margin-top:14px;${DISPLAY}font-size:26px;line-height:32px;">${esc(title)}</div>${sub ? `<div style="margin-top:6px;color:${C.line};font-size:14px;">${esc(sub)}</div>` : ""}`;

const proposalLink = (p: { token: string }) => `${SITE_URL}/proposition/${p.token}`;
const adminLink = (path: string) => `${SITE_URL}${path}`;

const summary = (p: ProposalLike): [string, string][] => [
  ["Formule", PLANS[p.plan].name],
  ["Véhicules", String(p.vehicleCount)],
  ["Zones", p.cities.join(", ") || "à définir"],
  ["Durée", `${p.months} mois`],
  ["Prix", `${withExcl(euro(p.monthlyPriceCents))} / véhicule / mois`],
  ...(vatTerms().notice ? ([["TVA", vatTerms().notice!]] as [string, string][]) : []),
];

/* ---------- Propositions ---------- */

export function proposalEmail(p: ProposalLike, senderName: string): OutgoingEmail {
  const hello = p.contactName ? `Bonjour ${p.contactName},` : "Bonjour,";
  const intro =
    p.message?.trim() ||
    `Comme convenu, voici notre proposition pour faire rouler ${p.company} dans ${p.cities.slice(0, 3).join(", ") || "vos zones"} : des véhicules floqués à vos couleurs, suivis par GPS, avec un rapport chaque lundi.`;
  const html = layout({
    preheader: `${p.vehicleCount} véhicules floqués, ${p.months} mois. Valable jusqu'au ${frDay(p.validUntil, { day: "numeric", month: "long" })}.`,
    heroHtml: hero(p.title, `Proposition ${p.reference} pour ${p.company}`),
    bodyHtml: `<p style="margin:0 0 14px;">${esc(hello)}</p>
<p style="margin:0 0 18px;white-space:pre-line;">${esc(intro)}</p>
<div style="background:${C.concrete};border-radius:12px;padding:16px;margin:0 0 20px;">${rowsTable(summary(p))}</div>
<p style="margin:0 0 22px;">${button(proposalLink(p), "Voir la proposition")}</p>
<p style="margin:0;color:${C.muted};font-size:13px;">Vous pouvez l'accepter en ligne : le contrat se signe électroniquement et le paiement se fait au mois. Valable jusqu'au ${esc(frDay(p.validUntil, { day: "numeric", month: "long", year: "numeric" }))}.</p>`,
    footer: `${esc(senderName)} · ${esc(COMPANY.name)} · ${esc(COMPANY.email)}<br>La pub qui roule. Chaque kilomètre prouvé.`,
  });
  return {
    to: p.email ?? "",
    replyTo: COMPANY.email,
    subject: `${p.company} × Ads Auto : votre proposition ${p.reference}`,
    html,
    text: `${hello}\n\n${intro}\n\n${summary(p).map(([k, v]) => `${k} : ${v}`).join("\n")}\n\nVoir la proposition : ${proposalLink(p)}\n\n${senderName} · ${COMPANY.name}`,
    category: "proposal",
  };
}

export function proposalViewedInternalEmail(p: ProposalLike, to: string): OutgoingEmail {
  const html = layout({
    preheader: `${p.company} vient d'ouvrir la proposition.`,
    heroHtml: hero(`${p.company} a ouvert la proposition`, p.reference),
    bodyHtml: `<p style="margin:0 0 16px;">C'est le bon moment pour appeler${p.contactName ? ` ${esc(p.contactName)}` : ""}.</p>${rowsTable(summary(p))}<p style="margin:20px 0 0;">${button(adminLink("/admin/propositions"), "Ouvrir l'outil de vente", true)}</p>`,
    footer: "Notification interne Ads Auto.",
  });
  return { to, subject: `👀 ${p.company} consulte ${p.reference}`, html, text: `${p.company} a ouvert la proposition ${p.reference}.`, category: "proposal-internal" };
}

export function proposalAcceptedInternalEmail(p: ProposalLike, signer: string, to: string): OutgoingEmail {
  const html = layout({
    preheader: `${p.company} accepte : contrat à signer puis paiement.`,
    heroHtml: hero(`${p.company} accepte la proposition`, p.reference),
    bodyHtml: `<p style="margin:0 0 16px;">${esc(signer)} a accepté. Le contrat est prêt à signer ; le paiement suit. Préparez les véhicules et le floqueur.</p>${rowsTable(summary(p))}<p style="margin:20px 0 0;">${button(adminLink("/admin/campagnes"), "Voir la campagne", true)}</p>`,
    footer: "Notification interne Ads Auto.",
  });
  return { to, subject: `✅ ${p.company} accepte ${p.reference}`, html, text: `${p.company} (${signer}) a accepté ${p.reference}.`, category: "proposal-internal" };
}

export function proposalDeclinedInternalEmail(p: ProposalLike, to: string): OutgoingEmail {
  const html = layout({
    preheader: `${p.company} décline la proposition.`,
    heroHtml: hero(`${p.company} décline`, p.reference),
    bodyHtml: `<p style="margin:0 0 16px;">Raison indiquée : <strong>${esc(p.declineReason || "non précisée")}</strong></p>${rowsTable(summary(p))}`,
    footer: "Notification interne Ads Auto.",
  });
  return { to, subject: `${p.company} décline ${p.reference}`, html, text: `${p.company} décline ${p.reference}. Raison : ${p.declineReason || "non précisée"}`, category: "proposal-internal" };
}

/* ---------- Flocage ---------- */

export type WrapJob = {
  token: string;
  brand: string;
  campaignRef: string;
  wrap: string;
  /** `type` : Voiture, Camionnette ou Camion ; `color` : libellé ; `placements` : consigne de pose (emplacements acceptés). */
  vehicle: { code: string; model: string; plate: string | null; color: string | null; type: string; placements: string };
  owner: { name: string; phone: string | null; email: string };
  wrapper: { name: string; email: string; phone: string | null };
  scheduledAt: Date;
  address: string;
  notes: string | null;
};

const when = (d: Date) =>
  d.toLocaleString("fr-BE", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Brussels" });

export function wrapJobEmail(j: WrapJob): OutgoingEmail {
  const rows: [string, string][] = [
    ["Quand", when(j.scheduledAt)],
    ["Où", j.address],
    ["Véhicule", `${j.vehicle.type} · ${j.vehicle.model}${j.vehicle.plate ? ` · ${j.vehicle.plate}` : ""}${j.vehicle.color ? ` · ${j.vehicle.color}` : ""}`],
    ["Propriétaire", `${j.owner.name}${j.owner.phone ? ` · ${j.owner.phone}` : ""}`],
    ["Campagne", `${j.brand} · ${j.campaignRef}`],
    ["Travail", j.wrap],
    ["Emplacements", j.vehicle.placements],
    ...(j.notes ? ([["Notes", j.notes]] as [string, string][]) : []),
  ];
  const link = `${SITE_URL}/flocage/${j.token}`;
  const html = layout({
    preheader: `Flocage ${j.brand} le ${when(j.scheduledAt)}.`,
    heroHtml: hero(`Flocage ${j.brand}`, `Fiche d'intervention · ${j.vehicle.code}`),
    bodyHtml: `<p style="margin:0 0 16px;">Bonjour ${esc(j.wrapper.name)}, voici l'intervention confiée par Ads Auto.</p>${rowsTable(rows)}
<p style="margin:20px 0 8px;">${button(link, "Ouvrir la fiche : visuels et validation")}</p>
<p style="margin:0;color:${C.muted};font-size:13px;">Une fois la pose terminée, validez-la sur la fiche avec 2 à 4 photos du véhicule (côtés et arrière). C'est la preuve envoyée à la marque.</p>`,
    footer: `Ads Auto · ${esc(COMPANY.email)} · Ce lien est personnel : ne le transférez pas.`,
  });
  return {
    to: j.wrapper.email,
    replyTo: COMPANY.email,
    subject: `Flocage ${j.brand} · ${j.vehicle.code} · ${when(j.scheduledAt)}`,
    html,
    text: `${rows.map(([k, v]) => `${k} : ${v}`).join("\n")}\n\nFiche : ${link}`,
    category: "wrap-job",
  };
}

export function wrapAppointmentEmail(j: WrapJob): OutgoingEmail {
  const html = layout({
    preheader: `Rendez-vous flocage : ${when(j.scheduledAt)}.`,
    heroHtml: hero("Votre rendez-vous de flocage", `${j.brand} · ${j.vehicle.model}`),
    bodyHtml: `<p style="margin:0 0 16px;">Bonjour ${esc(j.owner.name.split(" ")[0] ?? "")}, le floqueur posera la campagne <strong>${esc(j.brand)}</strong> sur votre véhicule.</p>
${rowsTable([
  ["Quand", when(j.scheduledAt)],
  ["Où", j.address],
  ["Floqueur", `${j.wrapper.name}${j.wrapper.phone ? ` · ${j.wrapper.phone}` : ""}`],
  ["Durée", "2 à 4 heures selon le véhicule"],
  ["Emplacements", j.vehicle.placements],
])}
<p style="margin:18px 0 0;">Pensez à venir avec un véhicule <strong>lavé et sec</strong> (la colle tient mal sur une carrosserie sale). Un empêchement ? Répondez à cet e-mail au plus tôt.</p>
<p style="margin:20px 0 0;">${button(`${SITE_URL}/prestataire`, "Mon espace prestataire", true)}</p>`,
    footer: "Ads Auto · La pub qui roule. Chaque kilomètre prouvé.",
  });
  return { to: j.owner.email, replyTo: COMPANY.email, subject: `Flocage ${j.brand} : rendez-vous ${when(j.scheduledAt)}`, html, text: `Rendez-vous flocage ${j.brand} : ${when(j.scheduledAt)}, ${j.address}. Floqueur : ${j.wrapper.name}.`, category: "wrap-appointment" };
}

export function wrapDoneInternalEmail(j: { brand: string; campaignRef: string; vehicle: string; wrapper: string; photos: number; allDone: boolean }, to: string): OutgoingEmail {
  const html = layout({
    preheader: `${j.vehicle} floqué pour ${j.brand}.`,
    heroHtml: hero(`Flocage posé · ${j.vehicle}`, `${j.brand} · ${j.campaignRef}`),
    bodyHtml: `<p style="margin:0 0 16px;">${esc(j.wrapper)} a validé la pose avec ${j.photos} photo${j.photos > 1 ? "s" : ""}.</p>${
      j.allDone ? `<p style="margin:0 0 16px;"><strong>Tous les véhicules de la campagne sont floqués :</strong> vous pouvez la démarrer.</p>` : ""
    }<p style="margin:0;">${button(adminLink("/admin/campagnes"), "Ouvrir la campagne", true)}</p>`,
    footer: "Notification interne Ads Auto.",
  });
  return { to, subject: `Flocage posé : ${j.vehicle} · ${j.brand}`, html, text: `${j.wrapper} a posé le flocage ${j.brand} sur ${j.vehicle}.`, category: "wrap-internal" };
}

export function campaignReadyInternalEmail(c: { brand: string; contractRef: string; vehicleCount: number; wrapDeadline: string | null }, to: string): OutgoingEmail {
  const html = layout({
    preheader: `${c.brand} a signé et payé : flocage à planifier.`,
    heroHtml: hero(`${c.brand} : signé et payé`, c.contractRef),
    bodyHtml: `<p style="margin:0 0 16px;">À faire : proposer la campagne à ${c.vehicleCount} véhicule${c.vehicleCount > 1 ? "s" : ""}, récupérer les visuels et planifier le floqueur${
      c.wrapDeadline ? ` avant le <strong>${esc(frDay(c.wrapDeadline, { day: "numeric", month: "long" }))}</strong>` : ""
    }.</p><p style="margin:0;">${button(adminLink("/admin/campagnes"), "Planifier", true)}</p>`,
    footer: "Notification interne Ads Auto.",
  });
  return { to, subject: `À planifier : ${c.brand} · ${c.contractRef}`, html, text: `${c.brand} a signé et payé ${c.contractRef}. Flocage à planifier.`, category: "campaign-internal" };
}

export function campaignStartedEmail(c: { brand: string; contractRef: string; start: string; end: string; vehicles: number }, to: string[]): OutgoingEmail {
  const html = layout({
    preheader: `${c.vehicles} véhicules roulent pour ${c.brand}.`,
    heroHtml: hero("Votre campagne roule.", `${c.brand} · ${c.contractRef}`),
    bodyHtml: `<p style="margin:0 0 16px;">Les flocages sont posés et le suivi GPS est actif sur ${c.vehicles} véhicule${c.vehicles > 1 ? "s" : ""}. Campagne du ${esc(frDay(c.start, { day: "numeric", month: "long" }))} au ${esc(frDay(c.end, { day: "numeric", month: "long", year: "numeric" }))}.</p>
<p style="margin:0 0 20px;">Suivez les kilomètres, les communes traversées et les objectifs en direct. Le premier rapport arrive lundi.</p>
<p style="margin:0;">${button(`${SITE_URL}/marque`, "Ouvrir le tableau de bord")}</p>`,
    footer: "Ads Auto · La pub qui roule. Chaque kilomètre prouvé.",
  });
  return { to, replyTo: COMPANY.email, subject: `${c.brand} : votre campagne a démarré`, html, text: `Votre campagne ${c.contractRef} a démarré. Tableau de bord : ${SITE_URL}/marque`, category: "campaign-started" };
}

/* ---------- Versements ---------- */

export function payoutPaidEmail(p: { name: string; email: string; month: string; amountCents: number; brand: string; vehicle: string; ref: string | null }): OutgoingEmail {
  const monthLabel = frDay(p.month, { month: "long", year: "numeric" });
  const html = layout({
    preheader: `${euro(p.amountCents)} versés pour ${monthLabel}.`,
    heroHtml: hero(`${euro(p.amountCents)} versés`, `Campagne ${p.brand} · ${monthLabel}`),
    bodyHtml: `<p style="margin:0 0 16px;">Bonjour ${esc(p.name.split(" ")[0] ?? "")}, merci d'avoir roulé pour ${esc(p.brand)}. Votre rémunération de ${esc(monthLabel)} est partie.</p>${rowsTable([
      ["Véhicule", p.vehicle],
      ["Montant", euro(p.amountCents)],
      ...(p.ref ? ([["Communication", p.ref]] as [string, string][]) : []),
    ])}<p style="margin:16px 0 0;color:${C.muted};font-size:13px;">Le virement apparaît en général sous 1 à 2 jours ouvrables.</p>`,
    footer: "Ads Auto · La pub qui roule. Chaque kilomètre prouvé.",
  });
  return { to: p.email, replyTo: COMPANY.email, subject: `Versement Ads Auto : ${euro(p.amountCents)} pour ${monthLabel}`, html, text: `${euro(p.amountCents)} versés pour ${monthLabel} (${p.brand}, ${p.vehicle}).`, category: "payout" };
}
