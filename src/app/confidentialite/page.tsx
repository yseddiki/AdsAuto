import type { Metadata } from "next";
import { COMPANY, HOSTING_LOCATION } from "@/lib/config";
import { LegalPage, type LegalSection } from "../mentions-legales/legal-layout";

// COMPANY_* et HOSTING_LOCATION sont lus à l'exécution (RUN_TIME sur DigitalOcean) : page rendue à chaque visite, jamais figée au build.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Politique de confidentialité",
  description: `Quelles données ${COMPANY.name} collecte, dont les positions GPS des véhicules en campagne, pourquoi, combien de temps, et comment exercer vos droits.`,
  alternates: { canonical: "/confidentialite" },
};

const C = COMPANY.name;
const mail = <a href={`mailto:${COMPANY.email}`}>{COMPANY.email}</a>;

const PROCESSORS: [string, string, string][] = [
  ["Auth0 (Okta)", "Authentification et gestion des comptes", "UE / États-Unis (clauses contractuelles types, Data Privacy Framework)"],
  ["Stripe", "Paiement des abonnements (carte, Bancontact, SEPA)", "Irlande / États-Unis (clauses contractuelles types, Data Privacy Framework)"],
  ["DocuSign", "Signature électronique des contrats et conventions", "UE / États-Unis (clauses contractuelles types, Data Privacy Framework)"],
  ["SendGrid (Twilio)", "Envoi des e-mails (objectifs du jour, rapports, notifications)", "États-Unis (clauses contractuelles types, Data Privacy Framework)"],
  ["DigitalOcean", "Hébergement du site, de la base de données et des fichiers (contrats, photos, documents des propriétaires)", HOSTING_LOCATION],
];

const sections: LegalSection[] = [
  {
    id: "responsable",
    title: "Responsable du traitement",
    content: (
      <>
        <p>Le responsable du traitement de vos données personnelles est&nbsp;:</p>
        <dl>
          {COMPANY.kind === "personne-physique" ? (
            <>
              <dt>Responsable</dt>
              <dd>
                {COMPANY.signatory}, entreprise personne physique, qui exerce sous la dénomination commerciale {C}
              </dd>
            </>
          ) : (
            <>
              <dt>Société</dt>
              <dd>
                {C}, {COMPANY.legalForm}
              </dd>
            </>
          )}
          <dt>Siège</dt>
          <dd>{COMPANY.address}</dd>
          <dt>Numéro d&apos;entreprise</dt>
          <dd>{COMPANY.vat}</dd>
          <dt>Contact vie privée</dt>
          <dd>{mail}</dd>
        </dl>
        <p>
          Cette politique s&apos;applique au site, aux espaces marque et prestataire, et au suivi GPS des véhicules en campagne. Elle est établie
          conformément au Règlement général sur la protection des données (RGPD, règlement (UE) 2016/679) et à la loi belge du 30 juillet 2018.
        </p>
      </>
    ),
  },
  {
    id: "donnees",
    title: "Données que nous collectons",
    content: (
      <>
        <h3>Tous les utilisateurs</h3>
        <ul>
          <li>identité et contact&nbsp;: nom, adresse e-mail, téléphone le cas échéant&nbsp;;</li>
          <li>données de connexion&nbsp;: identifiant de compte, date de dernière connexion, adresse IP et journaux techniques&nbsp;;</li>
          <li>demandes de devis et échanges avec notre équipe&nbsp;;</li>
          <li>
            pré-inscription d&apos;un propriétaire (sans compte)&nbsp;: nom, société, téléphone, e-mail, commune, type et nombre de véhicules,
            marque, modèle et couleur du véhicule, emplacements où vous acceptez un flocage, kilomètres par jour, secteur, et le lien ou l&apos;e-mail par lequel vous êtes arrivé sur le site.
          </li>
        </ul>
        <h3>Marques</h3>
        <ul>
          <li>société, numéro d&apos;entreprise / TVA, adresse de facturation, personnes de contact&nbsp;;</li>
          <li>commandes, contrats signés, factures et statut des paiements. Les données de carte bancaire sont traitées par Stripe&nbsp;: nous ne les voyons pas.</li>
        </ul>
        <h3>Prestataires</h3>
        <ul>
          <li>véhicule&nbsp;: type, modèle, plaque d&apos;immatriculation, ville, photos de la carrosserie&nbsp;;</li>
          <li>conventions signées, coordonnées bancaires pour le versement de la rémunération&nbsp;;</li>
          <li>
            <strong>documents du propriétaire</strong>&nbsp;: pièce d&apos;identité (numéro de registre national masqué), certificat
            d&apos;immatriculation et attestation d&apos;assurance du véhicule, et la trace de leur vérification (date, résultat, motif d&apos;un refus)&nbsp;;
          </li>
          <li>
            <strong>positions GPS</strong>&nbsp;: latitude, longitude, vitesse, date et heure, et les kilomètres et temps de conduite qui en sont déduits.
          </li>
        </ul>
        <h3>Signature électronique</h3>
        <p>Nom saisi, date et heure, adresse IP et empreinte du document signé, conservés comme preuve de la signature.</p>
      </>
    ),
  },
  {
    id: "gps",
    title: "Suivi GPS : ce qu'il faut savoir",
    content: (
      <>
        <p>
          Les positions ne sont collectées <strong>que pour les véhicules engagés dans une campagne, et pendant la durée de celle-ci</strong>. Elles
          proviennent de l&apos;application Traccar Client installée sur le téléphone du conducteur.
        </p>
        <ul>
          <li>Elles servent à prouver les kilomètres parcourus, à valider les objectifs de la campagne et à calculer les bonus.</li>
          <li>La marque n&apos;accède qu&apos;aux données des véhicules de sa propre campagne, pendant la campagne.</li>
          <li>Elles ne sont jamais vendues ni utilisées à d&apos;autres fins (pas d&apos;évaluation de la conduite, pas de publicité ciblée).</li>
        </ul>
        <p>
          Si le véhicule est aussi utilisé par un salarié du prestataire, il appartient au prestataire, en tant qu&apos;employeur, d&apos;informer ce
          conducteur du suivi.
        </p>
      </>
    ),
  },
  {
    id: "documents",
    title: "Documents des propriétaires",
    content: (
      <>
        <p>
          Avant de mettre un véhicule en campagne, nous vérifions que la personne qui l&apos;inscrit en est bien le titulaire ou l&apos;utilisateur
          autorisé, et qu&apos;il est assuré. Le propriétaire nous envoie pour cela, depuis son espace, une pièce d&apos;identité, le certificat
          d&apos;immatriculation et l&apos;attestation d&apos;assurance du véhicule.
        </p>
        <ul>
          <li>
            <strong>Numéro de registre national</strong>&nbsp;: nous ne sommes pas autorisés à l&apos;utiliser (loi du 8 août 1983 organisant un registre
            national des personnes physiques). Le propriétaire le masque avant l&apos;envoi&nbsp;; un document où il reste lisible est refusé et supprimé.
            La photo peut aussi être masquée&nbsp;: nous n&apos;en avons pas besoin.
          </li>
          <li>
            <strong>Pièce d&apos;identité</strong>&nbsp;: le fichier est supprimé dès la vérification (acceptée ou refusée), et au plus tard 30 jours après
            l&apos;envoi s&apos;il n&apos;a pas été vérifié. Nous gardons seulement la date, le résultat du contrôle et la personne d&apos;Ads Auto qui
            l&apos;a fait.
          </li>
          <li>
            <strong>Certificat d&apos;immatriculation et attestation d&apos;assurance</strong>&nbsp;: gardés pendant la collaboration. Le propriétaire peut
            les remplacer ou les supprimer à tout moment depuis son espace. Un document refusé est supprimé aussitôt.
          </li>
          <li>
            Ces documents ne sont accessibles qu&apos;à l&apos;équipe {C} et au propriétaire lui-même&nbsp;: jamais aux marques, ni aux floqueurs, ni au
            public. Ils sont stockés dans un espace privé et servis uniquement après contrôle de l&apos;identité de la personne connectée.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: "finalites",
    title: "Finalités et bases légales",
    content: (
      <table>
        <thead>
          <tr>
            <th scope="col">Finalité</th>
            <th scope="col">Base légale (art. 6 RGPD)</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">Créer et gérer votre compte, traiter vos commandes et conventions</th>
            <td>Exécution du contrat</td>
          </tr>
          <tr>
            <th scope="row">Suivi GPS des véhicules en campagne, objectifs, tableau de bord et rapports</th>
            <td>Exécution du contrat</td>
          </tr>
          <tr>
            <th scope="row">Vérifier l&apos;identité du propriétaire, qu&apos;il est titulaire ou utilisateur autorisé du véhicule, et que celui-ci est assuré</th>
            <td>Mesures précontractuelles et exécution du contrat&nbsp;; intérêt légitime (prévenir la fraude et l&apos;usage d&apos;un véhicule sans l&apos;accord de son titulaire)</td>
          </tr>
          <tr>
            <th scope="row">Paiements, facturation et versement des rémunérations</th>
            <td>Exécution du contrat&nbsp;; obligation légale (comptabilité)</td>
          </tr>
          <tr>
            <th scope="row">Répondre aux demandes de devis</th>
            <td>Mesures précontractuelles</td>
          </tr>
          <tr>
            <th scope="row">Recontacter un propriétaire pré-inscrit au sujet de son véhicule</th>
            <td>Consentement (case cochée dans le formulaire, retirable à tout moment)&nbsp;; mesures précontractuelles</td>
          </tr>
          <tr>
            <th scope="row">Sécurité du site, prévention de la fraude, preuve des signatures</th>
            <td>Intérêt légitime</td>
          </tr>
          <tr>
            <th scope="row">Informer nos clients professionnels de nouveaux services similaires</th>
            <td>Intérêt légitime (vous pouvez vous y opposer à tout moment)</td>
          </tr>
        </tbody>
      </table>
    ),
  },
  {
    id: "conservation",
    title: "Durées de conservation",
    content: (
      <table>
        <thead>
          <tr>
            <th scope="col">Données</th>
            <th scope="col">Durée</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">Positions GPS détaillées</th>
            <td>13 mois maximum, puis suppression. Seules des statistiques agrégées (km par jour, communes) sont gardées pour les rapports.</td>
          </tr>
          <tr>
            <th scope="row">Contrats, conventions et preuves de signature</th>
            <td>7 ans après la fin du contrat</td>
          </tr>
          <tr>
            <th scope="row">Factures et pièces comptables</th>
            <td>Durée imposée par la législation comptable et fiscale belge</td>
          </tr>
          <tr>
            <th scope="row">Compte utilisateur</th>
            <td>Tant que le compte est actif, puis 3 ans après le dernier contact</td>
          </tr>
          <tr>
            <th scope="row">Pièce d&apos;identité du propriétaire (fichier)</th>
            <td>Supprimée dès sa vérification, et au plus tard 30 jours après l&apos;envoi. Seuls la date et le résultat du contrôle sont gardés, avec le compte</td>
          </tr>
          <tr>
            <th scope="row">Certificat d&apos;immatriculation et attestation d&apos;assurance</th>
            <td>Pendant la collaboration (suppression possible à tout moment depuis l&apos;espace propriétaire)&nbsp;; supprimés aussitôt en cas de refus</td>
          </tr>
          <tr>
            <th scope="row">Photos des véhicules</th>
            <td>Tant que le véhicule est inscrit, puis 1 an</td>
          </tr>
          <tr>
            <th scope="row">Demandes de devis sans suite</th>
            <td>3 ans</td>
          </tr>
          <tr>
            <th scope="row">Pré-inscriptions de propriétaires sans suite</th>
            <td>3 ans après le dernier contact, ou dès que vous le demandez</td>
          </tr>
          <tr>
            <th scope="row">Liste d&apos;opposition (désinscription des e-mails commerciaux)</th>
            <td>Adresse e-mail et date de la demande, gardées tant que nécessaire pour ne plus vous écrire</td>
          </tr>
        </tbody>
      </table>
    ),
  },
  {
    id: "destinataires",
    title: "Destinataires et sous-traitants",
    content: (
      <>
        <p>
          Vos données sont accessibles à l&apos;équipe {C}, aux floqueurs mandatés pour la pose et le retrait (coordonnées et véhicule uniquement), et à la
          marque pour les données de sa campagne. Les documents des propriétaires (pièce d&apos;identité, certificat d&apos;immatriculation, assurance) ne
          sont accessibles qu&apos;à l&apos;équipe {C}. Nous faisons appel aux sous-traitants suivants, liés par un contrat conforme à l&apos;article 28 du
          RGPD&nbsp;:
        </p>
        <table>
          <thead>
            <tr>
              <th scope="col">Sous-traitant</th>
              <th scope="col">Usage</th>
              <th scope="col">Localisation et garanties</th>
            </tr>
          </thead>
          <tbody>
            {PROCESSORS.map(([name, use, where]) => (
              <tr key={name}>
                <th scope="row">{name}</th>
                <td>{use}</td>
                <td>{where}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p>
          Les fonds de carte sont chargés depuis les serveurs d&apos;OpenStreetMap, qui reçoivent l&apos;adresse IP de votre navigateur. Nous ne vendons ni ne
          louons vos données.
        </p>
      </>
    ),
  },
  {
    id: "droits",
    title: "Vos droits",
    content: (
      <>
        <p>Vous disposez à tout moment des droits suivants sur vos données&nbsp;:</p>
        <ul>
          <li>accès et copie&nbsp;;</li>
          <li>rectification des données inexactes&nbsp;;</li>
          <li>effacement, dans les limites de nos obligations légales et contractuelles&nbsp;;</li>
          <li>limitation du traitement et opposition, notamment à la prospection&nbsp;;</li>
          <li>portabilité des données que vous nous avez fournies.</li>
        </ul>
        <p>
          Écrivez-nous à {mail}. Nous répondons dans un délai d&apos;un mois. Nous pouvons vous demander de justifier de votre identité.
        </p>
        <h3>Réclamation</h3>
        <p>Si vous estimez que vos droits ne sont pas respectés, vous pouvez introduire une plainte auprès de l&apos;autorité de contrôle belge&nbsp;:</p>
        <dl>
          <dt>Autorité</dt>
          <dd>Autorité de protection des données (APD / GBA)</dd>
          <dt>Adresse</dt>
          <dd>Rue de la Presse 35, 1000 Bruxelles</dd>
          <dt>Téléphone</dt>
          <dd>+32 2 274 48 00</dd>
          <dt>E-mail</dt>
          <dd>
            <a href="mailto:contact@apd-gba.be">contact@apd-gba.be</a>
          </dd>
          <dt>Site web</dt>
          <dd>
            <a href="https://www.autoriteprotectiondonnees.be" rel="noopener noreferrer">www.autoriteprotectiondonnees.be</a>
          </dd>
        </dl>
      </>
    ),
  },
  {
    id: "cookies",
    title: "Cookies",
    content: (
      <>
        <p>
          Le site n&apos;utilise <strong>que des cookies strictement nécessaires</strong>&nbsp;: le cookie de session qui vous garde connecté à votre espace
          et sécurise la connexion. Ils ne nécessitent pas votre consentement et disparaissent à la déconnexion ou à leur expiration.
        </p>
        <p>
          Aucun cookie de mesure d&apos;audience, de publicité ou de réseau social n&apos;est déposé. Lors d&apos;un paiement, la page sécurisée de Stripe
          peut utiliser ses propres cookies nécessaires à la prévention de la fraude.
        </p>
      </>
    ),
  },
  {
    id: "securite",
    title: "Sécurité",
    content: (
      <p>
        Les échanges sont chiffrés (HTTPS), les fichiers (contrats, photos, documents des propriétaires) sont stockés dans un espace privé, les accès d&apos;administration sont réservés à
        des adresses vérifiées et les clés des appareils GPS sont propres à chaque véhicule. En cas de violation de données présentant un risque pour vous,
        nous vous en informerons conformément au RGPD.
      </p>
    ),
  },
];

export default function ConfidentialitePage() {
  return (
    <LegalPage
      current="/confidentialite"
      eyebrow="Vie privée"
      title="Politique de confidentialité"
      intro={
        <p>
          Ce que nous collectons, pourquoi, combien de temps, et comment garder la main sur vos données. En bref&nbsp;: le GPS ne suit que les véhicules en
          campagne, et uniquement pendant la campagne.
        </p>
      }
      sections={sections}
    />
  );
}
