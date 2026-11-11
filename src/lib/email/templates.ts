/**
 * Gabarits d'e-mails Ads Auto (HTML compatible clients mail : tableaux + styles en ligne).
 */
import type { Campaign, Objective, Provider } from "../types";
import { formatObjectiveValue, frDay, isReached, nf, objectiveProgress } from "../format";
import { GOALS, type QuoteRequest } from "../quote";
import type { OutgoingEmail } from "./send";
import { sourceLabel } from "../utm";
import { legalIdentity } from "../config";

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

/** Couleurs de la charte « la plaque » (team/brand.md). */
export const C = {
  concrete: "#E6E7E2",
  line: "#CFD1CB",
  ink: "#16181D",
  muted: "#5A5E66",
  paper: "#FFFFFF",
  brand: "#A3192F",
  brandSoft: "#F6E8EA",
  band: "#1D3C8F",
  ok: "#1E7A4C",
  okSoft: "#E2F0E8",
  danger: "#B42318",
};

export function esc(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

export const FONT = "font-family:Barlow,Segoe UI,Helvetica,Arial,sans-serif;";
export const DISPLAY = "font-family:'Barlow Condensed','Arial Narrow',Helvetica,Arial,sans-serif;font-weight:700;";

export function layout({ preheader, heroHtml, bodyHtml, footer }: { preheader: string; heroHtml: string; bodyHtml: string; footer: string }) {
  return `<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Ads Auto</title></head>
<body style="margin:0;padding:0;background:${C.concrete};${FONT}color:${C.ink};">
<span style="display:none;max-height:0;overflow:hidden;">${esc(preheader)}</span>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.concrete};"><tr><td align="center" style="padding:24px 12px;">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:${C.paper};border-radius:8px;overflow:hidden;">
<tr><td style="background:${C.ink};color:${C.paper};padding:24px 32px;">
<table role="presentation" cellpadding="0" cellspacing="0" style="border:3px solid ${C.brand};border-radius:6px;background:${C.paper};"><tr><td style="background:${C.band};width:14px;font-size:0;line-height:0;">&nbsp;</td><td style="padding:4px 12px;${DISPLAY}font-size:22px;line-height:26px;letter-spacing:.04em;color:${C.brand};">ADS-AUTO</td></tr></table>
${heroHtml}
</td></tr>
<tr><td style="padding:28px 32px;font-size:15px;line-height:22px;">${bodyHtml}</td></tr>
<tr><td style="padding:20px 32px;border-top:1px solid ${C.line};font-size:12px;line-height:18px;color:${C.muted};">${footer}<br>${esc(legalIdentity())}.</td></tr>
</table></td></tr></table></body></html>`;
}

export function button(href: string, label: string, dark = false) {
  return `<a href="${esc(href)}" style="display:inline-block;padding:14px 24px;border-radius:4px;background:${dark ? C.ink : C.brand};color:${C.paper};font-weight:700;text-decoration:none;">${esc(label)}</a>`;
}

function bar(pct: number, color: string) {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:8px;"><tr><td style="background:${C.concrete};height:8px;font-size:0;line-height:0;"><div style="width:${pct}%;height:8px;background:${color};"></div></td></tr></table>`;
}

/** Campagne de test : la mention « Test » est mise en tête de l'objet (et l'e-mail part quand même, pour vérifier le parcours). */
export function asTest(mail: OutgoingEmail, isTest: boolean | undefined): OutgoingEmail {
  if (!isTest) return mail;
  return { ...mail, subject: `[Test] ${mail.subject}`, category: mail.category ? `${mail.category}-test` : "test" };
}

/** Destinataire « interne » d'une campagne de test dont le véhicule n'a pas de compte propriétaire. */
export function testRecipientView(email: string, reached: Objective): Provider {
  return {
    id: "",
    firstName: "équipe Ads Auto",
    lastName: "",
    email,
    vehicles: [],
    active: null,
    todayObjectives: [reached],
    weekDone: 0,
    weekTotal: 0,
    monthObjectivesDone: 0,
    monthObjectivesTotal: 0,
    pendingOffer: null,
    contracts: [],
  };
}

const frDate = (d: Date) => d.toLocaleDateString("fr-BE", { weekday: "long", day: "numeric", month: "long", timeZone: "Europe/Brussels" });

/* ---------- 1. Objectifs du jour (prestataire, chaque matin) ---------- */

export function dailyObjectivesEmail(p: Provider, date = new Date()): OutgoingEmail {
  const todo = p.todayObjectives;
  const brand = p.active?.brand ?? "Ads Auto";
  const vehicle = p.active ? `${p.active.vehicle.model}${p.active.vehicle.plate ? ` ${p.active.vehicle.plate}` : ""}` : "";
  const photoDue = p.active?.photoDue ? frDay(p.active.photoDue, { day: "numeric", month: "long" }) : null;
  const day = frDate(date);
  const rows = todo
    .map(
      (o, i) => `<tr><td style="padding:6px 0;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid ${C.line};border-radius:4px;"><tr>
<td width="44" style="padding:14px 0 14px 14px;vertical-align:top;"><div style="width:32px;height:32px;border-radius:4px;background:${C.ink};color:${C.paper};text-align:center;line-height:32px;${DISPLAY}">${i + 1}</div></td>
<td style="padding:14px;"><strong>${esc(o.label)}</strong>${o.detail ? `<br><span style="font-size:13px;color:${C.muted};">${esc(o.detail)}</span>` : ""}</td></tr></table></td></tr>`,
    )
    .join("");
  const weekPct = p.weekTotal ? Math.round((p.weekDone / p.weekTotal) * 100) : 0;
  const remainingWeek = p.weekTotal - p.weekDone;

  const html = layout({
    preheader: `${todo.length} objectifs aujourd'hui pour la campagne ${brand}.`,
    heroHtml: "",
    bodyHtml: `
<h1 style="margin:0 0 12px;${DISPLAY}font-size:28px;line-height:32px;">Bonjour ${esc(p.firstName)},<br>voici votre journée.</h1>
<p style="margin:0 0 16px;color:${C.muted};">Campagne <strong style="color:${C.ink};">${esc(brand)}</strong> · ${esc(vehicle)}. Le GPS valide chaque objectif tout seul, vous n'avez rien à cocher.</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${rows}</table>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:16px;background:${C.okSoft};border-radius:4px;"><tr><td style="padding:16px;">
<strong style="color:${C.ok};">Cette semaine : ${p.weekDone} / ${p.weekTotal} objectifs atteints</strong><br>
<span style="font-size:14px;">${remainingWeek > 0 ? `Encore ${remainingWeek} et le bonus de la semaine est à vous.` : "Tous les objectifs sont au vert, bravo !"}</span>
${bar(weekPct, C.ok)}
</td></tr></table>
<p style="margin:20px 0;">${button(`${SITE}/prestataire`, "Suivre mes objectifs en direct")}</p>
${photoDue ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.concrete};border-radius:4px;"><tr><td style="padding:14px 16px;font-size:14px;"><strong>Rappel :</strong> photo de contrôle du flocage à envoyer avant le ${esc(photoDue)}.</td></tr></table>` : ""}`,
    footer: `Vous recevez cet e-mail car votre véhicule participe à une campagne Ads Auto. Envoyé chaque jour à 7 h.`,
  });

  const text = [
    `Bonjour ${p.firstName}, voici vos objectifs du ${day} (campagne ${brand}) :`,
    ...todo.map((o, i) => `${i + 1}. ${o.label}${o.detail ? ` — ${o.detail}` : ""}`),
    ``,
    `Cette semaine : ${p.weekDone}/${p.weekTotal} objectifs atteints.`,
    `Suivre en direct : ${SITE}/prestataire`,
  ].join("\n");

  return asTest({ to: p.email, subject: `Vos ${todo.length} objectifs du ${day}`, html, text, category: "daily-objectives" }, p.active?.isTest);
}

/* ---------- 1b. Green flag : objectif atteint (prestataire, en cours de journée) ---------- */

export function objectiveReachedEmail(p: Provider, o: Objective): OutgoingEmail {
  const done = p.todayObjectives.filter(isReached).length;
  const left = p.todayObjectives.length - done;
  const html = layout({
    preheader: `Objectif atteint : ${o.label}`,
    heroHtml: "",
    bodyHtml: `
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.okSoft};border-radius:4px;"><tr><td style="padding:20px;">
<div style="font-size:14px;font-weight:700;color:${C.ok};">Objectif atteint</div>
<div style="margin-top:6px;${DISPLAY}font-size:22px;line-height:28px;">${esc(o.label)}</div>
</td></tr></table>
<p style="margin:16px 0 0;">Bravo ${esc(p.firstName)}, ${done} sur ${p.todayObjectives.length} aujourd'hui.${left > 0 ? ` Plus que ${left} objectif${left > 1 ? "s" : ""}.` : " Journée complète !"}</p>`,
    footer: `Notification automatique Ads Auto, validée par GPS.`,
  });
  return { to: p.email, subject: `Objectif atteint : ${o.label}`, html, text: `Objectif atteint : ${o.label}. ${done}/${p.todayObjectives.length} aujourd'hui.`, category: "objective-reached" };
}

/* ---------- 2. Rapport hebdomadaire (marque, chaque lundi) ---------- */

export function weeklyReportEmail(c: Campaign): OutgoingEmail {
  const reached = c.objectives.filter(isReached).length;
  const delta = c.kmLastWeek ? Math.round(((c.kmThisWeek - c.kmLastWeek) / c.kmLastWeek) * 100) : 0;
  const offline = c.fleet.filter((f) => !f.online);
  const statusColor = (o: Objective) => (isReached(o) ? C.ok : objectiveProgress(o) < 50 ? C.danger : C.ink);

  const kpi = (label: string, value: string, bg: string) =>
    `<td width="33%" style="padding:4px;"><div style="background:${bg};border-radius:4px;padding:14px;"><div style="font-size:12px;font-weight:600;color:${C.muted};">${label}</div><div style="${DISPLAY}font-size:24px;line-height:30px;">${value}</div></div></td>`;

  const rows = c.objectives
    .map(
      (o) => `<tr><td style="padding:12px 0;border-bottom:1px solid ${C.line};">${esc(o.label)}</td><td align="right" style="padding:12px 0 12px 12px;border-bottom:1px solid ${C.line};white-space:nowrap;font-weight:700;color:${statusColor(o)};">${esc(formatObjectiveValue(o))}${isReached(o) ? " ✓" : ""}</td></tr>`,
    )
    .join("");

  const html = layout({
    preheader: `${nf.format(c.kmThisWeek)} km et ${reached} objectifs atteints cette semaine.`,
    heroHtml: `<div style="margin-top:18px;font-size:13px;color:${C.line};">Semaine du ${esc(frDay(c.weekStart, { day: "numeric", month: "long" }))} · ${c.weekNumber} sur ${c.weekCount} · ${esc(c.name)}</div>
<div style="margin-top:6px;${DISPLAY}font-size:28px;line-height:34px;">${esc(c.brand)},<br>votre marque a roulé ${nf.format(c.kmThisWeek)} km la semaine dernière.</div>`,
    bodyHtml: `
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
${kpi("Objectifs", `${reached} / ${c.objectives.length}`, C.concrete)}
${kpi("Heures de route", `${c.hoursThisWeek} h`, C.concrete)}
${kpi("Communes", String(c.communesCovered), C.concrete)}
</tr></table>
${c.isTest ? `<p style="margin:0 0 12px;padding:10px 12px;background:${C.brandSoft};border-radius:4px;font-size:14px;"><strong>Campagne de test</strong> : vrais kilomètres GPS, rien n'est facturé.</p>` : ""}
<p style="margin:16px 0 0;color:${C.muted};">${delta >= 0 ? `+${delta}` : delta} % de kilomètres par rapport à la semaine précédente · ${c.peakHours} h en heure de pointe.${c.untrackedMinutes > 0 ? ` Suivi interrompu ${c.untrackedMinutes} min (ces trajets ne sont pas comptés).` : ""}</p>
<h2 style="margin:24px 0 4px;${DISPLAY}font-size:20px;">Objectifs du contrat</h2>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-size:15px;">${rows}</table>
${
  offline.length
    ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:20px;background:${C.concrete};border-radius:4px;"><tr><td style="padding:16px;font-size:14px;"><strong>Ce que nous faisons cette semaine</strong><br><span style="color:${C.muted};">${offline
        .map((f) => esc(f.label))
        .join(", ")} ${offline.length > 1 ? "ont été" : "a été"} hors ligne. Nous vérifions le suivi GPS avec le chauffeur et prévoyons un véhicule de remplacement pour rattraper les objectifs manqués.</span></td></tr></table>`
    : ""
}
<p style="margin:24px 0 0;">${button(`${SITE}/marque`, "Ouvrir le tableau de bord")}</p>`,
    footer: `Contrat ${esc(c.contractRef)} · ${esc(c.name)} · rapport envoyé chaque lundi à 8 h.`,
  });

  const text = [
    `${c.brand} — semaine ${c.weekNumber}/${c.weekCount}`,
    `${nf.format(c.kmThisWeek)} km · ${reached}/${c.objectives.length} objectifs · ${c.hoursThisWeek} h · ${c.communesCovered} communes`,
    ``,
    ...c.objectives.map((o) => `- ${o.label} : ${formatObjectiveValue(o)}${isReached(o) ? " (atteint)" : ""}`),
    ``,
    `Tableau de bord : ${SITE}/marque`,
  ].join("\n");

  return asTest(
    {
      to: c.reportRecipients,
      subject: `Votre semaine sur la route : ${nf.format(c.kmThisWeek)} km, ${reached} objectifs atteints`,
      html,
      text,
      category: "weekly-report",
    },
    c.isTest,
  );
}

/* ---------- 3. Demande de devis ---------- */

function quoteSummary(q: QuoteRequest) {
  const goal = GOALS.find((g) => g.id === q.goal)?.label ?? q.goal;
  return [
    ["Objectif", goal],
    ["Zones", q.cities.join(", ")],
    ["Flotte", `${q.count} · ${q.mix.toLowerCase()}`],
    ["Durée", q.duration],
    ["Flocage", q.wrap],
    ...(q.vehicleId ? [["Véhicule repéré", q.vehicleId]] : []),
  ] as [string, string][];
}

export function quoteInternalEmail(q: QuoteRequest, to: string): OutgoingEmail {
  const rows = [...quoteSummary(q), ["Entreprise", q.company], ["Contact", q.name], ["E-mail", q.email], ["Téléphone", q.phone || "—"], ["Notes", q.notes || "—"], ["Provenance", sourceLabel(q)]];
  const html = layout({
    preheader: `Nouvelle demande de devis : ${q.company}`,
    heroHtml: `<div style="margin-top:14px;${DISPLAY}font-size:24px;">Nouvelle demande de devis</div>`,
    bodyHtml: `<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${rows
      .map(([k, v]) => `<tr><td style="padding:8px 12px 8px 0;color:${C.muted};vertical-align:top;white-space:nowrap;">${esc(k)}</td><td style="padding:8px 0;font-weight:600;">${esc(v)}</td></tr>`)
      .join("")}</table>`,
    footer: "Répondre directement à cet e-mail pour contacter le client.",
  });
  return { to, replyTo: q.email, subject: `Devis : ${q.company} · ${q.count} véhicules · ${q.cities.join(", ")}`, html, text: rows.map(([k, v]) => `${k}: ${v}`).join("\n"), category: "quote-internal" };
}

export function quoteConfirmationEmail(q: QuoteRequest): OutgoingEmail {
  const html = layout({
    preheader: "Nous revenons vers vous sous 24 h.",
    heroHtml: `<div style="margin-top:14px;${DISPLAY}font-size:26px;line-height:32px;">Merci ${esc(q.name)}, votre demande est bien reçue.</div>`,
    bodyHtml: `<p style="margin:0 0 16px;">Nous préparons une proposition de flotte, d'objectifs et de prix. Vous la recevrez sous 24 h, avec le contrat à signer en ligne.</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.concrete};border-radius:4px;"><tr><td style="padding:16px;">${quoteSummary(q)
      .map(([k, v]) => `<div style="padding:4px 0;"><span style="color:${C.muted};">${esc(k)} :</span> <strong>${esc(v)}</strong></div>`)
      .join("")}</td></tr></table>`,
    footer: "Ads Auto, la pub qui roule. Chaque kilomètre prouvé.",
  });
  return { to: q.email, subject: "Votre demande de devis Ads Auto", html, text: `Merci ${q.name}, votre demande est bien reçue. Réponse sous 24 h.`, category: "quote-confirmation" };
}
