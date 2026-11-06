import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import { COMPANY } from "./config";

/**
 * Génération des contrats PDF (pdf-lib, polices standard).
 * Les repères « /sn1/ » et « /dt1/ » (écrits en blanc) indiquent à DocuSign où placer la signature et la date.
 */

export const SIGN_ANCHOR = "/sn1/";
export const DATE_ANCHOR = "/dt1/";

/** Les polices standard PDF (WinAnsi) n'ont pas tous les caractères Unicode. */
function clean(s: string) {
  return s
    .replace(/[   ]/g, " ")
    .replace(/→/g, "->")
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[–—]/g, "-")
    .replace(/…/g, "...")
    .replace(/[^\x09\x0A\x0D\x20-\x7E -ÿ€]/g, "");
}

class Writer {
  page!: PDFPage;
  y = 0;
  readonly margin = 56;
  readonly width = 595.28; // A4
  readonly height = 841.89;
  constructor(
    private doc: PDFDocument,
    private font: PDFFont,
    private bold: PDFFont,
  ) {
    this.newPage();
  }
  newPage() {
    this.page = this.doc.addPage([this.width, this.height]);
    this.y = this.height - this.margin;
  }
  ensure(h: number) {
    if (this.y - h < this.margin + 20) this.newPage();
  }
  lines(text: string, size: number, font: PDFFont, maxWidth: number) {
    const out: string[] = [];
    for (const para of clean(text).split("\n")) {
      let line = "";
      for (const word of para.split(" ")) {
        const test = line ? `${line} ${word}` : word;
        if (font.widthOfTextAtSize(test, size) > maxWidth && line) {
          out.push(line);
          line = word;
        } else line = test;
      }
      out.push(line);
    }
    return out;
  }
  text(text: string, { size = 10, bold = false, gap = 4, indent = 0, color = rgb(0.08, 0.09, 0.11) } = {}) {
    const font = bold ? this.bold : this.font;
    const lh = size * 1.4;
    for (const l of this.lines(text, size, font, this.width - 2 * this.margin - indent)) {
      this.ensure(lh);
      this.page.drawText(l, { x: this.margin + indent, y: this.y - size, size, font, color });
      this.y -= lh;
    }
    this.y -= gap;
  }
  heading(text: string) {
    this.y -= 6;
    this.text(text, { size: 11, bold: true, gap: 2 });
  }
  rule() {
    this.ensure(12);
    this.page.drawLine({ start: { x: this.margin, y: this.y }, end: { x: this.width - this.margin, y: this.y }, thickness: 0.6, color: rgb(0.85, 0.85, 0.82) });
    this.y -= 12;
  }
  /** Ligne invisible pour DocuSign (texte blanc). */
  anchor(text: string, x: number) {
    this.page.drawText(text, { x, y: this.y, size: 8, font: this.font, color: rgb(1, 1, 1) });
  }
}

async function makeDoc(title: string) {
  const doc = await PDFDocument.create();
  doc.setTitle(clean(title));
  doc.setAuthor(COMPANY.name);
  doc.setCreator("Ads Auto");
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  return { doc, w: new Writer(doc, font, bold), font, bold };
}

function header(w: Writer, title: string, reference: string, date: string) {
  w.text("ADS AUTO", { size: 20, bold: true, gap: 0 });
  w.text("La pub qui roule. Chaque kilomètre prouvé.", { size: 9, color: rgb(0.36, 0.37, 0.4), gap: 14 });
  w.text(title, { size: 14, bold: true, gap: 2 });
  w.text(`Référence ${reference} · établi le ${date}`, { size: 9, color: rgb(0.36, 0.37, 0.4), gap: 10 });
  w.rule();
}

function signatureBlock(w: Writer, signerLabel: string, signerName: string) {
  w.ensure(150);
  w.y -= 10;
  w.text("Signatures", { size: 11, bold: true, gap: 8 });
  const top = w.y;
  const colW = (w.width - 2 * w.margin) / 2;
  w.text(`Pour ${COMPANY.name}`, { bold: true, gap: 2 });
  w.text(COMPANY.signatory, { gap: 2 });
  w.text("Signé à l'émission du contrat", { size: 9, color: rgb(0.36, 0.37, 0.4) });
  const leftEnd = w.y;
  w.y = top;
  w.text(signerLabel, { bold: true, gap: 2, indent: colW });
  w.text(signerName, { gap: 2, indent: colW });
  w.text("Date :", { size: 9, gap: 0, indent: colW });
  w.anchor(DATE_ANCHOR, w.margin + colW + 34);
  w.y -= 18;
  w.text("Signature :", { size: 9, gap: 0, indent: colW });
  w.anchor(SIGN_ANCHOR, w.margin + colW + 4);
  w.y = Math.min(leftEnd, w.y - 40);
}

export interface BrandContractData {
  reference: string;
  date: string;
  brand: { name: string; vatNumber: string | null; address: string | null };
  signer: { name: string; email: string };
  plan: { name: string; trackingLabel: string };
  vehicleCount: number;
  vehicleMix: string;
  wrap: string;
  cities: string[];
  preferredVehicles: string[];
  months: number;
  wrapDelayDays: number;
  unitPrice: string;
  monthlyHt: string;
  monthlyVat: string;
  monthlyTtc: string;
}

export async function brandContractPdf(d: BrandContractData) {
  const { doc, w } = await makeDoc(`Contrat ${d.reference}`);
  header(w, "Contrat de campagne publicitaire sur véhicules", d.reference, d.date);

  w.heading("Entre les soussignés");
  w.text(`${COMPANY.name}, ${COMPANY.legalForm}, dont le siège est situé ${COMPANY.address}, numéro d'entreprise ${COMPANY.vat}, représentée par ${COMPANY.signatory}, ci-après « Ads Auto » ;`);
  w.text(`et ${d.brand.name}${d.brand.vatNumber ? `, numéro d'entreprise / TVA ${d.brand.vatNumber}` : ""}${d.brand.address ? `, dont le siège est situé ${d.brand.address}` : ""}, représentée par ${d.signer.name} (${d.signer.email}), ci-après « le Client ».`);

  w.heading("Article 1 - Objet");
  w.text("Ads Auto diffuse la marque du Client sur des véhicules utilitaires (camionnettes d'artisans, camions de déménagement) qui circulent dans le cadre de leur activité habituelle, et fournit au Client un suivi de cette diffusion.");

  w.heading("Article 2 - Formule et véhicules");
  w.text(`Formule : ${d.plan.name}. Suivi : ${d.plan.trackingLabel}.`);
  w.text(`Nombre de véhicules : ${d.vehicleCount} (${d.vehicleMix.toLowerCase()}). Flocage : ${d.wrap.toLowerCase()}.`);
  w.text(`Zones de circulation visées : ${d.cities.join(", ")}.`);
  if (d.preferredVehicles.length) w.text(`Véhicules souhaités par le Client (à titre indicatif, sous réserve de disponibilité) : ${d.preferredVehicles.join(", ")}.`);
  w.text("Ads Auto sélectionne les véhicules correspondant à ces critères et communique au Client la liste définitive avant la pose.");

  w.heading("Article 3 - Durée et mise en route");
  w.text(`Le contrat est conclu pour une durée de ${d.months} mois à compter de la date de pose du flocage, communiquée au Client. Ads Auto s'engage à faire poser le flocage dans un délai de ${d.wrapDelayDays} jours suivant le premier paiement, sous réserve de la réception des visuels du Client. À défaut, le Client peut résilier le contrat sans frais et est remboursé des sommes versées pour la période non exécutée.`);

  w.heading("Article 4 - Prix et paiement");
  w.text(`Prix : ${d.unitPrice} HTVA par véhicule et par mois, soit ${d.monthlyHt} HTVA par mois, TVA (21 %) ${d.monthlyVat}, total ${d.monthlyTtc} TVAC par mois.`);
  w.text("Le paiement est mensuel, par carte, Bancontact ou domiciliation SEPA, via la plateforme de paiement Stripe. La conception, l'impression, la pose et le retrait du flocage sont inclus.");

  w.heading("Article 5 - Suivi et rapports");
  w.text("Chaque véhicule est suivi par GPS pendant la campagne. Le Client dispose d'un tableau de bord en ligne (kilomètres, communes traversées, heures de circulation, objectifs) et reçoit un rapport par e-mail chaque lundi. Les objectifs de circulation (zones, trajets, passages, kilomètres) sont fixés d'un commun accord et consultables dans le tableau de bord.");

  w.heading("Article 6 - Visuels");
  w.text("Le Client fournit les visuels à floquer et garantit disposer de tous les droits nécessaires. Ads Auto peut refuser un visuel contraire à la loi ou au code de la route.");

  w.heading("Article 7 - Données personnelles");
  w.text("Les positions GPS concernent des véhicules conduits par des personnes physiques. Ads Auto les traite comme responsable de traitement, uniquement pendant la campagne et pour en mesurer la diffusion. Le Client n'accède qu'à des données liées à sa campagne.");

  w.heading("Article 8 - Résiliation");
  w.text("En cas de manquement grave d'une partie, l'autre partie peut résilier le contrat par écrit après une mise en demeure restée sans effet pendant 15 jours.");

  w.heading("Article 9 - Droit applicable");
  w.text("Le contrat est soumis au droit belge. Tout litige relève des tribunaux de l'arrondissement du siège d'Ads Auto.");

  signatureBlock(w, "Pour le Client", d.signer.name);
  return doc.save();
}

export interface ProviderContractData {
  reference: string;
  date: string;
  provider: { name: string; company: string | null; email: string };
  vehicle: { model: string; plate: string | null; code: string };
  brand: string;
  duration: string;
  area: string;
  objectives: string;
  monthlyAmount: string | null;
  trackingLabel: string;
}

export async function providerContractPdf(d: ProviderContractData) {
  const { doc, w } = await makeDoc(`Convention ${d.reference}`);
  header(w, "Convention de mise à disposition d'espace publicitaire sur véhicule", d.reference, d.date);

  w.heading("Entre les soussignés");
  w.text(`${COMPANY.name}, ${COMPANY.legalForm}, dont le siège est situé ${COMPANY.address}, numéro d'entreprise ${COMPANY.vat}, représentée par ${COMPANY.signatory}, ci-après « Ads Auto » ;`);
  w.text(`et ${d.provider.name}${d.provider.company ? ` (${d.provider.company})` : ""}, ${d.provider.email}, ci-après « le Prestataire ».`);

  w.heading("Article 1 - Objet");
  w.text(`Le Prestataire met à disposition d'Ads Auto les surfaces extérieures de son véhicule ${d.vehicle.model}${d.vehicle.plate ? `, immatriculé ${d.vehicle.plate}` : ""} (réf. ${d.vehicle.code}), pour la campagne ${d.brand}.`);

  w.heading("Article 2 - Durée et zone");
  w.text(`Durée : ${d.duration}, à compter de la pose du flocage. Zone : ${d.area}. Objectifs de circulation : ${d.objectives}.`);

  w.heading("Article 3 - Rémunération");
  w.text(d.monthlyAmount ? `Le Prestataire perçoit ${d.monthlyAmount} par mois, versés le mois suivant.` : "La rémunération mensuelle est celle indiquée dans la proposition de campagne acceptée par le Prestataire.");

  w.heading("Article 4 - Obligations d'Ads Auto");
  w.text("Ads Auto prend en charge la pose, l'entretien et le retrait du flocage, sans dommage à la peinture d'origine dans des conditions normales d'usage.");

  w.heading("Article 5 - Obligations du Prestataire");
  w.text(`Le Prestataire continue à utiliser son véhicule normalement, l'entretient, ne modifie ni ne masque le flocage, envoie une photo de contrôle lorsqu'elle est demandée, et maintient le suivi actif pendant ses trajets professionnels (${d.trackingLabel}).`);

  w.heading("Article 6 - Données de localisation");
  w.text("Le Prestataire accepte que la position du véhicule soit enregistrée pendant la campagne, uniquement pour mesurer la diffusion de la campagne. Il peut demander l'accès à ses données et leur suppression à la fin de la campagne.");

  w.heading("Article 7 - Fin de la convention");
  w.text("Chaque partie peut mettre fin à la convention moyennant un préavis d'un mois. Le flocage est alors retiré par Ads Auto.");

  w.heading("Article 8 - Droit applicable");
  w.text("La convention est soumise au droit belge.");

  signatureBlock(w, "Pour le Prestataire", d.provider.name);
  return doc.save();
}

/** Ajoute un certificat de signature (signature électronique simple) en dernière page. */
export async function stampSimpleSignature(original: Uint8Array, ev: { name: string; email: string; signedAt: string; ip: string; userAgent: string; documentSha256: string; reference: string }) {
  const doc = await PDFDocument.load(original);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const w = new Writer(doc, font, bold);
  w.text("Certificat de signature électronique", { size: 14, bold: true, gap: 10 });
  w.text(`Document : ${ev.reference}`);
  w.text(`Empreinte SHA-256 du document signé : ${ev.documentSha256}`, { size: 8 });
  w.rule();
  w.text(`Signataire : ${ev.name} (${ev.email})`, { bold: true });
  w.text(`Date et heure : ${ev.signedAt}`);
  w.text(`Adresse IP : ${ev.ip}`);
  w.text(`Navigateur : ${ev.userAgent}`, { size: 8 });
  w.rule();
  w.text("Le signataire, authentifié sur son espace Ads Auto, a lu le contrat, saisi son nom et confirmé : « Je déclare avoir lu et j'accepte le présent contrat ». Signature électronique au sens du règlement (UE) n° 910/2014 (eIDAS).", { size: 9 });
  return doc.save();
}
