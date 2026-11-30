/**
 * E-mails transactionnels du parcours : inscription, commande, paiement, proposition acceptée (marques),
 * véhicule reçu / validé / refusé et campagne proposée (propriétaires).
 * Même charte « la plaque » que templates.ts : bordeaux, encre, béton, Barlow.
 */
import { C, DISPLAY, button, esc, layout } from "./templates";
import { sendEmail, type OutgoingEmail } from "./send";
import { COMPANY, SITE_URL, exclAndIncl, vatTerms, withExcl } from "../config";
import { frDay } from "../format";
import { WRAP_DELAY_DAYS, euro } from "../plans";

const FOOTER = `${esc(COMPANY.name)} · ${esc(COMPANY.email)}<br>La pub qui roule. Chaque kilomètre prouvé.`;
const link = (path: string) => `${SITE_URL}${path}`;

const hero = (title: string, sub?: string) =>
  `<div style="margin-top:14px;${DISPLAY}font-size:26px;line-height:32px;">${esc(title)}</div>${sub ? `<div style="margin-top:6px;color:${C.line};font-size:14px;">${esc(sub)}</div>` : ""}`;

const p = (html: string, extra = "") => `<p style="margin:0 0 16px;${extra}">${html}</p>`;

const rowsTable = (rows: [string, string][]) =>
  `<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${rows
    .map(([k, v]) => `<tr><td style="padding:7px 12px 7px 0;color:${C.muted};vertical-align:top;white-space:nowrap;">${esc(k)}</td><td style="padding:7px 0;font-weight:600;">${esc(v)}</td></tr>`)
    .join("")}</table>`;

const box = (html: string, bg: string = C.concrete) =>
  `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 20px;background:${bg};border-radius:4px;"><tr><td style="padding:16px;">${html}</td></tr></table>`;

/** Étapes numérotées (pastille encre, comme les objectifs du jour). */
const steps = (items: { title: string; text: string }[]) =>
  `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 20px;">${items
    .map(
      (s, i) => `<tr><td width="44" style="padding:8px 0;vertical-align:top;"><div style="width:30px;height:30px;border-radius:4px;background:${C.ink};color:${C.paper};text-align:center;line-height:30px;${DISPLAY}">${i + 1}</div></td>
<td style="padding:8px 0;"><strong>${esc(s.title)}</strong><br><span style="font-size:14px;color:${C.muted};">${esc(s.text)}</span></td></tr>`,
    )
    .join("")}</table>`;

const bullets = (items: string[]) =>
  `<ul style="margin:0;padding:0 0 0 18px;">${items.map((t) => `<li style="padding:3px 0;">${esc(t)}</li>`).join("")}</ul>`;

const textLines = (rows: [string, string][]) => rows.map(([k, v]) => `${k} : ${v}`).join("\n");

const firstWord = (name: string | null | undefined) => (name ?? "").trim().split(/\s+/)[0] ?? "";
const hello = (name: string | null | undefined) => (firstWord(name) ? `Bonjour ${firstWord(name)},` : "Bonjour,");
const longDate = (day: string) => frDay(day, { day: "numeric", month: "long", year: "numeric" });

/**
 * Envoie un e-mail sans jamais faire échouer l'action métier : toute erreur (construction, base, SendGrid)
 * est attrapée et journalisée. `build` peut renvoyer null pour ne rien envoyer.
 */
export async function sendQuietly(label: string, build: () => OutgoingEmail | null | Promise<OutgoingEmail | null>) {
  try {
    const mail = await build();
    if (!mail) return;
    const to = (Array.isArray(mail.to) ? mail.to : [mail.to]).map((t) => t.trim()).filter(Boolean);
    if (!to.length) return;
    await sendEmail({ ...mail, to });
  } catch (err) {
    console.error(`[email:error] ${label}: ${err instanceof Error ? err.message : String(err)}`);
  }
}

/* ---------- Bienvenue ---------- */

export function brandWelcomeEmail(b: { to: string; company: string; contactName?: string | null }): OutgoingEmail {
  const html = layout({
    preheader: "Votre espace marque est ouvert. Commandez en ligne ou demandez un devis.",
    heroHtml: hero("Bienvenue sur Ads Auto.", `Espace marque · ${b.company}`),
    bodyHtml: `${p(esc(hello(b.contactName)))}
${p(`L'espace de <strong>${esc(b.company)}</strong> est ouvert. Vos véhicules roulent floqués à vos couleurs, et le GPS prouve chaque kilomètre.`)}
${steps([
  { title: "Choisissez votre flotte", text: "Formule, zones, nombre de véhicules et durée. Le prix s'affiche tout de suite." },
  { title: "Signez et payez en ligne", text: "Contrat signé électroniquement, paiement au mois par carte, Bancontact ou SEPA." },
  { title: "Nous floquons", text: `Floqueur professionnel, sous ${WRAP_DELAY_DAYS} jours après le paiement.` },
  { title: "Suivez les kilomètres", text: "Tableau de bord en direct et rapport par e-mail chaque lundi." },
])}
<p style="margin:0 0 12px;">${button(link("/commander"), "Commander une campagne")}</p>
${p(`Besoin d'une flotte sur mesure ? <a href="${esc(link("/devis"))}" style="color:${C.brand};font-weight:600;">Demandez un devis</a>, réponse sous 24 h.`, `font-size:14px;color:${C.muted};`)}`,
    footer: FOOTER,
  });
  return {
    to: b.to,
    replyTo: COMPANY.email,
    subject: "Bienvenue sur Ads Auto : votre espace marque est ouvert",
    html,
    text: `${hello(b.contactName)}\n\nL'espace de ${b.company} est ouvert.\n1. Choisissez votre flotte\n2. Signez et payez en ligne\n3. Nous floquons sous ${WRAP_DELAY_DAYS} jours\n4. Suivez les kilomètres, rapport chaque lundi\n\nCommander : ${link("/commander")}\nDevis sur mesure : ${link("/devis")}`,
    category: "welcome-brand",
  };
}

const OWNER_DOCS = ["Votre pièce d'identité", "Le certificat d'immatriculation du véhicule", "L'attestation d'assurance du véhicule"];

export function ownerWelcomeEmail(o: { to: string; firstName: string }): OutgoingEmail {
  const html = layout({
    preheader: "Ajoutez votre véhicule avec quelques photos. Nous le vérifions sous 48 h.",
    heroHtml: hero("Bienvenue sur Ads Auto.", "Espace propriétaire"),
    bodyHtml: `${p(esc(hello(o.firstName)))}
${p("Votre espace est ouvert. Voici les prochaines étapes.")}
${steps([
  { title: "Ajoutez votre véhicule", text: "Modèle, plaque, zone de travail et 2 à 4 photos (côtés et arrière)." },
  { title: "Nous le vérifions sous 48 h", text: "Vous recevez un e-mail dès qu'il est validé." },
  { title: "Vous choisissez vos campagnes", text: "Quand une marque cherche un véhicule comme le vôtre, nous vous la proposons. Vous acceptez ou non, sans engagement." },
  { title: "Flocage et suivi GPS", text: "Pose et retrait du flocage à nos frais. Le suivi GPS est actif uniquement pendant une campagne." },
])}
${box(`<strong>Documents à préparer</strong><div style="margin-top:8px;font-size:14px;">${bullets(OWNER_DOCS)}</div><div style="margin-top:8px;font-size:13px;color:${C.muted};">Gardez-les à portée de main : nous pouvons vous les demander lors de la vérification.</div>`)}
<p style="margin:0 0 16px;">${button(link("/prestataire#ajouter"), "Ajouter mon véhicule")}</p>
${p("Les campagnes dépendent des marques qui cherchent votre zone : nous vous prévenons dès qu'une campagne correspond à votre véhicule.", `font-size:13px;color:${C.muted};`)}`,
    footer: FOOTER,
  });
  return {
    to: o.to,
    replyTo: COMPANY.email,
    subject: "Bienvenue sur Ads Auto : ajoutez votre véhicule",
    html,
    text: [
      hello(o.firstName),
      "",
      "Votre espace est ouvert. Prochaines étapes :",
      "1. Ajoutez votre véhicule avec 2 à 4 photos",
      "2. Nous le vérifions sous 48 h",
      "3. Vous acceptez (ou non) chaque campagne proposée",
      "4. Flocage posé et retiré à nos frais ; suivi GPS uniquement pendant une campagne",
      "",
      "Documents à préparer :",
      ...OWNER_DOCS.map((d) => `- ${d}`),
      "",
      `Ajouter mon véhicule : ${link("/prestataire#ajouter")}`,
    ].join("\n"),
    category: "welcome-owner",
  };
}

/* ---------- Commande (marque) ---------- */

export type OrderSummary = {
  to: string | string[];
  company: string;
  signerName?: string | null;
  contractRef: string;
  planName: string;
  vehicleCount: number;
  months: number;
  cities: string[];
  unitPriceCents: number;
  monthlyHtCents: number;
  monthlyTtcCents: number;
  totalHtCents: number;
  contractId: string;
  campaignId: string;
};

const orderRows = (o: OrderSummary): [string, string][] => [
  ["Référence", o.contractRef],
  ["Formule", o.planName],
  ["Véhicules", String(o.vehicleCount)],
  ["Zones", o.cities.join(", ") || "à définir"],
  ["Durée", `${o.months} mois`],
  ["Prix", `${withExcl(euro(o.unitPriceCents))} / véhicule / mois`],
  ["Par mois", exclAndIncl(euro(o.monthlyHtCents), euro(o.monthlyTtcCents))],
  ["Total", `${withExcl(euro(o.totalHtCents))} sur ${o.months} mois`],
  ...(vatTerms().notice ? ([["TVA", vatTerms().notice!]] as [string, string][]) : []),
];

const nextOrderSteps = () =>
  steps([
    { title: "Signez le contrat", text: "En ligne, en deux minutes." },
    { title: "Payez", text: "Abonnement mensuel limité à la durée du contrat (carte, Bancontact, SEPA), ou virement." },
    { title: "Flocage", text: `Sous ${WRAP_DELAY_DAYS} jours après le paiement. Vous nous envoyez vos visuels depuis votre commande.` },
  ]);

export function orderReceivedEmail(o: OrderSummary): OutgoingEmail {
  const signUrl = link(`/contrats/${o.contractId}/signer`);
  const html = layout({
    preheader: `Commande ${o.contractRef} : ${o.vehicleCount} véhicule${o.vehicleCount > 1 ? "s" : ""}, ${o.months} mois. Contrat à signer.`,
    heroHtml: hero("Commande reçue.", `${o.company} · ${o.contractRef}`),
    bodyHtml: `${p(esc(hello(o.signerName)))}
${p("Merci. Votre commande est enregistrée et votre contrat est prêt. Il reste à le signer pour lancer la préparation.")}
${box(rowsTable(orderRows(o)))}
<p style="margin:0 0 20px;">${button(signUrl, "Signer le contrat")}</p>
${nextOrderSteps()}
${p(`Suivre ma commande : <a href="${esc(link(`/commandes/${o.campaignId}`))}" style="color:${C.brand};font-weight:600;">${esc(link(`/commandes/${o.campaignId}`))}</a>`, `font-size:13px;color:${C.muted};`)}`,
    footer: FOOTER,
  });
  return {
    to: o.to,
    replyTo: COMPANY.email,
    subject: `Commande ${o.contractRef} reçue : contrat à signer`,
    html,
    text: `${hello(o.signerName)}\n\nVotre commande est enregistrée.\n\n${textLines(orderRows(o))}\n\nSigner le contrat : ${signUrl}\nSuivre ma commande : ${link(`/commandes/${o.campaignId}`)}`,
    category: "order-received",
  };
}

export function proposalAcceptedBrandEmail(o: OrderSummary & { proposalRef: string }): OutgoingEmail {
  const signUrl = link(`/contrats/${o.contractId}/signer`);
  const html = layout({
    preheader: `Proposition ${o.proposalRef} acceptée. Le contrat ${o.contractRef} est prêt à signer.`,
    heroHtml: hero("Proposition acceptée.", `${o.company} · ${o.proposalRef}`),
    bodyHtml: `${p(esc(hello(o.signerName)))}
${p(`Merci pour votre confiance. Nous avons bien reçu votre acceptation de la proposition <strong>${esc(o.proposalRef)}</strong>. Le contrat <strong>${esc(o.contractRef)}</strong> reprend les conditions convenues.`)}
${box(rowsTable(orderRows(o)))}
<p style="margin:0 0 20px;">${button(signUrl, "Signer le contrat")}</p>
${nextOrderSteps()}
${p("Une question sur le contrat ? Répondez simplement à cet e-mail.", `font-size:13px;color:${C.muted};`)}`,
    footer: FOOTER,
  });
  return {
    to: o.to,
    replyTo: COMPANY.email,
    subject: `${o.company} × Ads Auto : proposition ${o.proposalRef} acceptée`,
    html,
    text: `${hello(o.signerName)}\n\nProposition ${o.proposalRef} acceptée. Contrat ${o.contractRef} prêt à signer.\n\n${textLines(orderRows(o))}\n\nSigner le contrat : ${signUrl}`,
    category: "proposal-accepted",
  };
}

/* ---------- Paiement confirmé (marque) ---------- */

export function paymentConfirmedEmail(c: {
  to: string | string[];
  company: string;
  contractRef: string;
  campaignId: string;
  vehicleCount: number;
  wrapDeadline: string | null;
  hasArtwork: boolean;
}): OutgoingEmail {
  const orderUrl = link(`/commandes/${c.campaignId}#flocage`);
  const deadline = c.wrapDeadline ? `au plus tard le ${longDate(c.wrapDeadline)}` : `sous ${WRAP_DELAY_DAYS} jours`;
  const html = layout({
    preheader: `Paiement reçu. Flocage ${deadline}.`,
    heroHtml: hero("Paiement confirmé.", `${c.company} · ${c.contractRef}`),
    bodyHtml: `${p(`Merci. Le contrat est signé et le paiement est reçu : votre campagne est <strong>en préparation</strong>.`)}
${box(`<strong>Flocage prévu ${esc(deadline)}</strong><div style="margin-top:6px;font-size:14px;color:${C.muted};">Soit ${WRAP_DELAY_DAYS} jours au maximum après le paiement, pour ${c.vehicleCount} véhicule${c.vehicleCount > 1 ? "s" : ""}.</div>`, C.brandSoft)}
${steps([
  c.hasArtwork
    ? { title: "Visuels reçus", text: "Merci. Nous les transmettons au floqueur. Nous vous recontactons si un format ne convient pas." }
    : { title: "Envoyez vos visuels", text: "Logo et visuel en PDF, AI, EPS ou PNG haute définition, depuis votre commande. Sans visuel, nous ne pouvons pas floquer." },
  { title: "Nous choisissons les véhicules", text: "Les propriétaires des zones choisies acceptent la campagne et signent leur convention." },
  { title: "Le floqueur pose le flocage", text: "Chaque pose est validée avec des photos du véhicule." },
  { title: "La campagne démarre", text: "Suivi GPS en direct, premier rapport le lundi suivant." },
])}
<p style="margin:0 0 16px;">${button(orderUrl, c.hasArtwork ? "Suivre ma commande" : "Envoyer mes visuels")}</p>`,
    footer: FOOTER,
  });
  return {
    to: c.to,
    replyTo: COMPANY.email,
    subject: `${c.contractRef} : paiement confirmé, campagne en préparation`,
    html,
    text: `Paiement confirmé pour ${c.contractRef}. Campagne en préparation.\nFlocage ${deadline}.\n${c.hasArtwork ? "Visuels reçus, merci." : "Envoyez vos visuels depuis votre commande."}\n\n${orderUrl}`,
    category: "payment-confirmed",
  };
}

/* ---------- Véhicules (propriétaire) ---------- */

type VehicleInfo = { to: string; firstName: string; model: string; plate: string | null; code: string };
const vehicleLabel = (v: VehicleInfo) => `${v.model}${v.plate ? ` · ${v.plate}` : ""}`;

export function vehicleReceivedEmail(v: VehicleInfo & { photos: number }): OutgoingEmail {
  const html = layout({
    preheader: `${vehicleLabel(v)} : vérification sous 48 h.`,
    heroHtml: hero("Véhicule reçu.", `${vehicleLabel(v)} · ${v.code}`),
    bodyHtml: `${p(esc(hello(v.firstName)))}
${p(`Merci, nous avons bien reçu votre <strong>${esc(v.model)}</strong>${v.photos ? ` avec ${v.photos} photo${v.photos > 1 ? "s" : ""}` : ""}. Nous le vérifions <strong>sous 48 h</strong> : photos, plaque et état de la carrosserie.`)}
${v.photos ? "" : box(`<strong>Pas encore de photo</strong><div style="margin-top:6px;font-size:14px;">Sans photos, la vérification prend plus de temps. Répondez à cet e-mail avec 2 à 4 photos (côtés et arrière).</div>`)}
${box(`<strong>En attendant, préparez</strong><div style="margin-top:8px;font-size:14px;">${bullets(OWNER_DOCS)}</div>`)}
<p style="margin:0 0 16px;">${button(link("/prestataire#vehicules"), "Mon espace propriétaire", true)}</p>`,
    footer: FOOTER,
  });
  return {
    to: v.to,
    replyTo: COMPANY.email,
    subject: `Véhicule reçu : ${vehicleLabel(v)}, vérification sous 48 h`,
    html,
    text: `${hello(v.firstName)}\n\nNous avons bien reçu votre ${vehicleLabel(v)} (${v.code}). Vérification sous 48 h.\n\nÀ préparer :\n${OWNER_DOCS.map((d) => `- ${d}`).join("\n")}\n\n${link("/prestataire#vehicules")}`,
    category: "vehicle-received",
  };
}

export function vehicleApprovedEmail(v: VehicleInfo): OutgoingEmail {
  const html = layout({
    preheader: `${vehicleLabel(v)} est validé et visible par les marques.`,
    heroHtml: hero("Véhicule validé.", `${vehicleLabel(v)} · ${v.code}`),
    bodyHtml: `${box(`<div style="font-size:14px;font-weight:700;color:${C.ok};">Validé</div><div style="margin-top:4px;${DISPLAY}font-size:22px;line-height:28px;">${esc(vehicleLabel(v))}</div>`, C.okSoft)}
${p(`${esc(hello(v.firstName))} votre véhicule est en ligne dans la galerie Ads Auto : les marques peuvent le choisir pour leurs campagnes.`)}
${p("Quand une campagne correspond à votre véhicule et à votre zone, vous recevez un e-mail avec la marque, la durée et la rémunération proposée. Vous décidez d'accepter ou non.")}
<p style="margin:0 0 16px;">${button(link("/prestataire#vehicules"), "Mon espace propriétaire")}</p>
${p("Un changement (plaque, zone, disponibilité) ? Répondez à cet e-mail.", `font-size:13px;color:${C.muted};`)}`,
    footer: FOOTER,
  });
  return {
    to: v.to,
    replyTo: COMPANY.email,
    subject: `Véhicule validé : ${vehicleLabel(v)}`,
    html,
    text: `${hello(v.firstName)}\n\nVotre ${vehicleLabel(v)} (${v.code}) est validé et visible par les marques. Nous vous écrivons dès qu'une campagne correspond.\n\n${link("/prestataire#vehicules")}`,
    category: "vehicle-approved",
  };
}

export function vehicleRejectedEmail(v: VehicleInfo & { reason?: string | null }): OutgoingEmail {
  const reason = v.reason?.trim();
  const html = layout({
    preheader: `${vehicleLabel(v)} : nous ne pouvons pas le valider pour l'instant.`,
    heroHtml: hero("Véhicule non validé.", `${vehicleLabel(v)} · ${v.code}`),
    bodyHtml: `${p(esc(hello(v.firstName)))}
${p(`Merci d'avoir proposé votre <strong>${esc(v.model)}</strong>. Après vérification, nous ne pouvons pas le mettre en ligne pour l'instant.`)}
${box(`<strong>Motif</strong><div style="margin-top:6px;font-size:14px;white-space:pre-line;">${esc(reason || "Le véhicule ne remplit pas encore nos conditions (état de la carrosserie, photos ou documents). Répondez à cet e-mail pour connaître le détail.")}</div>`)}
${p("Si le problème peut être corrigé (nouvelles photos, document manquant), répondez à cet e-mail : nous revoyons votre véhicule.")}
<p style="margin:0 0 16px;">${button(link("/prestataire"), "Mon espace propriétaire", true)}</p>`,
    footer: FOOTER,
  });
  return {
    to: v.to,
    replyTo: COMPANY.email,
    subject: `Votre véhicule ${vehicleLabel(v)} n'a pas été validé`,
    html,
    text: `${hello(v.firstName)}\n\nNous ne pouvons pas mettre en ligne votre ${vehicleLabel(v)} (${v.code}) pour l'instant.\nMotif : ${reason || "conditions non remplies (détail sur simple réponse)"}.\n\nRépondez à cet e-mail pour que nous revoyions le véhicule.`,
    category: "vehicle-rejected",
  };
}

/* ---------- Campagne proposée (propriétaire) ---------- */

export function campaignOfferEmail(o: {
  to: string;
  firstName: string;
  brand: string;
  vehicle: string;
  duration: string;
  area: string;
  objectives: string;
  monthlyAmountCents: number | null;
}): OutgoingEmail {
  const rows: [string, string][] = [
    ["Marque", o.brand],
    ["Véhicule", o.vehicle],
    ["Durée", o.duration],
    ["Zone", o.area],
    ["Objectifs", o.objectives],
    ["Rémunération", o.monthlyAmountCents ? `${euro(o.monthlyAmountCents)} par mois de campagne` : "précisée dans la convention"],
  ];
  const url = link("/prestataire#contrats");
  const html = layout({
    preheader: `${o.brand} · ${o.duration} · ${o.area}. À accepter dans votre espace.`,
    heroHtml: hero("Nouvelle campagne proposée.", `${o.brand} · ${o.vehicle}`),
    bodyHtml: `${p(esc(hello(o.firstName)))}
${p(`Une marque veut rouler avec votre véhicule : <strong>${esc(o.brand)}</strong>.`)}
${box(rowsTable(rows))}
<p style="margin:0 0 20px;">${button(url, "Voir et accepter la campagne")}</p>
${p("« Accepter » ouvre la convention à signer en ligne. Le flocage est posé puis retiré à nos frais. Le suivi GPS est actif pendant la campagne uniquement.")}
${p("La rémunération est versée chaque mois, au prorata des jours où le véhicule est floqué. Vous pouvez aussi refuser la campagne depuis votre espace.", `font-size:13px;color:${C.muted};`)}`,
    footer: FOOTER,
  });
  return {
    to: o.to,
    replyTo: COMPANY.email,
    subject: `Nouvelle campagne pour votre véhicule : ${o.brand}, ${o.duration}`,
    html,
    text: `${hello(o.firstName)}\n\nNouvelle campagne proposée.\n\n${textLines(rows)}\n\nAccepter et signer : ${url}`,
    category: "campaign-offer",
  };
}

/* ---------- Pré-inscription propriétaire (formulaire sans compte) ---------- */

export type OwnerLeadMail = {
  fullName: string;
  company: string;
  phone: string;
  email: string;
  locality: string;
  vehicleType: string;
  /** Marque et modèle, couleur et emplacements de flocage acceptés (libellés). */
  vehicleModel: string;
  vehicleColor: string;
  placements: string[];
  vehicleCount: number;
  kmPerDay: string;
  sector: string;
  source: string;
  /** Faux pour une voiture : le simulateur de gains ne couvre que les camionnettes et les camions. */
  hasSimulator: boolean;
};

const leadRows = (l: OwnerLeadMail): [string, string][] => [
  ["Véhicule", `${l.vehicleCount} × ${l.vehicleType}`],
  ["Marque et modèle", `${l.vehicleModel} · ${l.vehicleColor.toLowerCase()}`],
  ["Emplacements acceptés", l.placements.join(", ")],
  ["Km par jour", l.kmPerDay],
  ["Secteur", l.sector],
  ["Commune", l.locality],
];

/** Notification à l'équipe (ADSMOVE_OPS_EMAIL) : un nouveau candidat à appeler. */
export function ownerLeadInternalEmail(l: OwnerLeadMail & { to: string; isNew: boolean }): OutgoingEmail {
  const rows: [string, string][] = [
    ["Nom", l.fullName],
    ["Société", l.company || "—"],
    ["Téléphone", l.phone],
    ["E-mail", l.email],
    ...leadRows(l),
    ["Provenance", l.source],
  ];
  const title = l.isNew ? "Nouveau candidat propriétaire" : "Candidat propriétaire : formulaire renvoyé";
  const html = layout({
    preheader: `${l.fullName} · ${l.vehicleCount} × ${l.vehicleType} · ${l.locality}`,
    heroHtml: hero(title, l.source),
    bodyHtml: `${box(rowsTable(rows))}
<p style="margin:0 0 16px;">${button(link("/admin/candidats?statut=nouveau"), "Ouvrir les candidats", true)}</p>
${p("Répondre à cet e-mail écrit directement au candidat.", `font-size:13px;color:${C.muted};`)}`,
    footer: FOOTER,
  });
  return {
    to: l.to,
    replyTo: l.email,
    subject: `${l.isNew ? "Candidat" : "Candidat (renvoi)"} : ${l.fullName} · ${l.vehicleCount} × ${l.vehicleType} · ${l.locality}`,
    html,
    text: `${title}\n\n${textLines(rows)}\n\n${link("/admin/candidats?statut=nouveau")}`,
    category: "owner-lead-internal",
  };
}

/**
 * Confirmation au propriétaire : ce qui se passe ensuite, lien pour créer son compte.
 * Aucun montant : le simulateur est présenté comme une estimation (team/brand.md, pas de revenu garanti).
 */
export function ownerLeadConfirmationEmail(l: OwnerLeadMail): OutgoingEmail {
  const signup = link("/inscription?role=prestataire");
  const simulator = link("/proprietaires#simulateur");
  const html = layout({
    preheader: "Pré-inscription reçue. Voici la suite, et comment gagner du temps.",
    heroHtml: hero("Pré-inscription reçue.", `${l.vehicleCount} × ${l.vehicleType} · ${l.locality}`),
    bodyHtml: `${p(esc(hello(l.fullName)))}
${p("Merci pour votre intérêt. Votre véhicule roule déjà : nous cherchons des marques qui veulent être vues là où vous passez.")}
${steps([
  { title: "Nous vous contactons", text: "Par téléphone ou par e-mail, pour faire connaissance et vérifier que votre véhicule correspond aux campagnes." },
  { title: "Vous créez votre espace", text: "Ajoutez votre véhicule et 2 à 4 photos de la carrosserie. Nous le vérifions." },
  { title: "Vous choisissez vos campagnes", text: "Quand une marque cherche des véhicules dans votre zone, nous vous la proposons, sur les emplacements que vous avez acceptés. Vous dites oui ou non, sans engagement." },
  { title: "Flocage à nos frais", text: "Pose et retrait par un floqueur professionnel. Suivi GPS uniquement pendant une campagne." },
])}
<p style="margin:0 0 12px;">${button(signup, "Créer mon espace maintenant")}</p>
${p("Facultatif : vous pouvez aussi attendre notre appel. Utilisez la même adresse e-mail, nous relierons votre espace à cette pré-inscription.", `font-size:13px;color:${C.muted};`)}
${
  l.hasSimulator
    ? box(`<strong>Combien peut rapporter votre véhicule ?</strong><div style="margin-top:6px;font-size:14px;">Notre <a href="${esc(simulator)}" style="color:${C.brand};font-weight:600;">simulateur</a> donne une estimation selon le type de véhicule, la ville et les kilomètres. Ce n'est pas une garantie : la rémunération dépend des campagnes et est fixée dans la convention avant que vous ne signiez.</div>`)
    : box(`<strong>Et la rémunération ?</strong><div style="margin-top:6px;font-size:14px;">Elle dépend de chaque campagne et des emplacements floqués. Elle est indiquée dans la proposition, puis fixée dans la convention avant que vous ne signiez.</div>`)
}
${box(`<strong>Votre demande</strong><div style="margin-top:8px;font-size:14px;">${rowsTable(leadRows(l))}</div>`)}`,
    footer: `${FOOTER}<br>Vous recevez cet e-mail suite à votre pré-inscription sur adsauto.be. Pour faire supprimer vos données, répondez simplement à cet e-mail.`,
  });
  return {
    to: l.email,
    replyTo: COMPANY.email,
    subject: "Pré-inscription reçue : la suite pour votre véhicule",
    html,
    text: [
      hello(l.fullName),
      "",
      "Merci, votre pré-inscription est bien reçue. La suite :",
      "1. Nous vous contactons par téléphone ou par e-mail",
      "2. Vous créez votre espace et ajoutez votre véhicule avec 2 à 4 photos",
      "3. Vous acceptez (ou non) chaque campagne proposée, sans engagement",
      "4. Flocage posé et retiré à nos frais ; suivi GPS uniquement pendant une campagne",
      "",
      `Créer mon espace maintenant (même adresse e-mail) : ${signup}`,
      "",
      l.hasSimulator
        ? `Estimation des gains (simulateur, sans garantie : la rémunération dépend des campagnes) : ${simulator}`
        : "La rémunération dépend de chaque campagne et des emplacements floqués : elle est indiquée dans la proposition, puis fixée dans la convention avant signature.",
      "",
      "Votre demande :",
      textLines(leadRows(l)),
    ].join("\n"),
    category: "owner-lead-confirmation",
  };
}

/* ---------- Liste d'opposition (désinscription des communications commerciales) ---------- */

/** Accusé de réception de la désinscription (AR du 4 avril 2003) : envoyé une seule fois par adresse. */
export function optOutAckEmail(o: { to: string; at: Date }): OutgoingEmail {
  const when = o.at.toLocaleString("fr-BE", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Brussels" });
  const html = layout({
    preheader: "Votre adresse ne recevra plus de communications commerciales d'Ads Auto.",
    heroHtml: hero("Désinscription enregistrée."),
    bodyHtml: `${p("Bonjour,")}
${p(`Nous avons bien reçu votre demande du ${esc(when)}. L'adresse <strong>${esc(o.to)}</strong> est inscrite sur notre liste d'opposition : elle ne recevra plus de communications commerciales de ${esc(COMPANY.name)}.`)}
${p("Si vous avez un compte ou une demande en cours chez nous, vous recevrez encore les e-mails nécessaires à ce service (confirmation, contrat, paiement).")}
${p("Ce n'était pas vous, ou vous changez d'avis ? Répondez simplement à cet e-mail.", `font-size:13px;color:${C.muted};`)}`,
    footer: FOOTER,
  });
  return {
    to: o.to,
    replyTo: COMPANY.email,
    subject: "Désinscription enregistrée",
    html,
    text: `Bonjour,\n\nNous avons bien reçu votre demande du ${when}. L'adresse ${o.to} ne recevra plus de communications commerciales de ${COMPANY.name}.\n\nCe n'était pas vous ? Répondez à cet e-mail.`,
    category: "optout-ack",
  };
}
