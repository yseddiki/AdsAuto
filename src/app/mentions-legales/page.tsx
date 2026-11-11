import type { Metadata } from "next";
import Link from "next/link";
import { COMPANY, HOSTING_LOCATION, SITE_URL, legalIdentity, vatTerms } from "@/lib/config";
import { LegalPage, type LegalSection } from "./legal-layout";

// COMPANY_* et HOSTING_LOCATION sont lus à l'exécution (RUN_TIME sur DigitalOcean) : page rendue à chaque visite, jamais figée au build.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Mentions légales",
  description: `Éditeur, hébergement et propriété intellectuelle du site ${COMPANY.name}.`,
  alternates: { canonical: "/mentions-legales" },
};

const host = SITE_URL.replace(/^https?:\/\//, "").replace(/\/$/, "");

const sections: LegalSection[] = [
  {
    id: "editeur",
    title: "Éditeur du site",
    content: (
      <>
        <p>
          Le site <strong>{host}</strong> est édité par&nbsp;:
        </p>
        <p>{legalIdentity()}.</p>
        <dl>
          {COMPANY.kind === "personne-physique" ? (
            <>
              <dt>Dénomination commerciale</dt>
              <dd>{COMPANY.name}</dd>
              <dt>Exploitant</dt>
              <dd>{COMPANY.signatory}, entreprise personne physique</dd>
              <dt>Siège</dt>
              <dd>{COMPANY.address}</dd>
            </>
          ) : (
            <>
              <dt>Dénomination</dt>
              <dd>{COMPANY.name}</dd>
              <dt>Forme juridique</dt>
              <dd>{COMPANY.legalForm}</dd>
              <dt>Siège social</dt>
              <dd>{COMPANY.address}</dd>
            </>
          )}
          <dt>Numéro d&apos;entreprise (BCE){vatTerms().franchise ? "" : " / TVA"}</dt>
          <dd>{COMPANY.vat}</dd>
          {vatTerms().notice && (
            <>
              <dt>TVA</dt>
              <dd>{vatTerms().notice}</dd>
            </>
          )}
          <dt>E-mail</dt>
          <dd>
            <a href={`mailto:${COMPANY.email}`}>{COMPANY.email}</a>
          </dd>
          {COMPANY.phone && (
            <>
              <dt>Téléphone</dt>
              <dd>
                <a href={`tel:${COMPANY.phone.replace(/[^+\d]/g, "")}`}>{COMPANY.phone}</a>
              </dd>
            </>
          )}
          <dt>Responsable de la publication</dt>
          <dd>{COMPANY.signatory}</dd>
        </dl>
        <p>Ces informations sont fournies conformément à l&apos;article XII.6 du Code de droit économique belge.</p>
      </>
    ),
  },
  {
    id: "hebergement",
    title: "Hébergement",
    content: (
      <>
        <p>Le site et ses données sont hébergés par&nbsp;:</p>
        <dl>
          <dt>Hébergeur</dt>
          <dd>DigitalOcean, LLC</dd>
          <dt>Adresse</dt>
          <dd>105 Edgeview Drive, Suite 425, Broomfield, CO 80021, États-Unis</dd>
          <dt>Site web</dt>
          <dd>
            <a href="https://www.digitalocean.com" rel="noopener noreferrer">www.digitalocean.com</a>
          </dd>
          <dt>Localisation des serveurs</dt>
          <dd>{HOSTING_LOCATION}</dd>
        </dl>
      </>
    ),
  },
  {
    id: "activite",
    title: "Activité",
    content: (
      <p>
        {COMPANY.name} met en relation des annonceurs («&nbsp;marques&nbsp;») et des propriétaires de véhicules utilitaires («&nbsp;prestataires&nbsp;») en
        vue de campagnes de publicité mobile par flocage de véhicules, avec un suivi GPS des kilomètres parcourus. Les conditions applicables à ces services
        sont décrites dans nos <Link href="/conditions-generales">conditions générales</Link>.
      </p>
    ),
  },
  {
    id: "propriete-intellectuelle",
    title: "Propriété intellectuelle",
    content: (
      <>
        <p>
          La marque {COMPANY.name}, le logo, la charte graphique, les illustrations, les textes et le code du site sont protégés par le droit de la propriété
          intellectuelle. Toute reproduction ou adaptation, totale ou partielle, sans autorisation écrite préalable est interdite.
        </p>
        <p>
          Les marques et visuels des annonceurs présentés sur le site restent la propriété de leurs titulaires respectifs. Les données cartographiques sont
          fournies par © les contributeurs d&apos;
          <a href="https://www.openstreetmap.org/copyright" rel="noopener noreferrer">OpenStreetMap</a>, sous licence ODbL.
        </p>
      </>
    ),
  },
  {
    id: "responsabilite",
    title: "Responsabilité",
    content: (
      <>
        <p>
          {COMPANY.name} veille à l&apos;exactitude des informations publiées mais ne peut garantir qu&apos;elles soient complètes ou à jour en permanence. Les
          estimations de gains, exemples de campagnes et chiffres présentés à titre illustratif n&apos;ont pas de valeur contractuelle&nbsp;: seuls les
          contrats et conventions signés engagent les parties.
        </p>
        <p>
          Le site peut contenir des liens vers des sites tiers. {COMPANY.name} n&apos;exerce aucun contrôle sur leur contenu et décline toute responsabilité
          à leur égard.
        </p>
      </>
    ),
  },
  {
    id: "donnees",
    title: "Données personnelles et cookies",
    content: (
      <p>
        Le traitement de vos données personnelles, y compris les données GPS des véhicules en campagne, est décrit dans notre{" "}
        <Link href="/confidentialite">politique de confidentialité</Link>. Le site n&apos;utilise que des cookies strictement nécessaires à son
        fonctionnement.
      </p>
    ),
  },
  {
    id: "contact",
    title: "Contact",
    content: (
      <p>
        Pour toute question relative au site, écrivez-nous à <a href={`mailto:${COMPANY.email}`}>{COMPANY.email}</a>.
      </p>
    ),
  },
];

export default function MentionsLegalesPage() {
  return (
    <LegalPage
      current="/mentions-legales"
      title="Mentions légales"
      intro={<p>Qui édite ce site, où il est hébergé, et ce que vous pouvez en faire.</p>}
      sections={sections}
    />
  );
}
