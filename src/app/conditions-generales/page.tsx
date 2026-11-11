import type { Metadata } from "next";
import Link from "next/link";
import { COMPANY, legalIdentity, vatTerms } from "@/lib/config";
import { MONTH_OPTIONS, PLAN_IN_DEVELOPMENT, PLAN_LIST, WRAP_DELAY_DAYS, euro } from "@/lib/plans";
import { LegalPage, type LegalSection } from "../mentions-legales/legal-layout";

// COMPANY_* et HOSTING_LOCATION sont lus à l'exécution (RUN_TIME sur DigitalOcean) : page rendue à chaque visite, jamais figée au build.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Conditions générales",
  description: `Conditions générales d'utilisation et de vente de ${COMPANY.name} pour les marques et les propriétaires de véhicules.`,
  alternates: { canonical: "/conditions-generales" },
};

const durations = new Intl.ListFormat("fr-BE", { type: "disjunction" }).format(MONTH_OPTIONS.map(String));
const vat = vatTerms();
const vatPct = `${Math.round(vat.rate * 100)} %`;
const C = COMPANY.name;

const sections: LegalSection[] = [
  {
    id: "objet",
    title: "Objet et champ d'application",
    content: (
      <>
        <p>
          Les présentes conditions générales régissent l&apos;utilisation du site et des services de {C} ({legalIdentity()}). {C} met en relation&nbsp;:
        </p>
        <ul>
          <li>
            des <strong>marques</strong>&nbsp;: entreprises qui achètent une campagne de publicité mobile sur des véhicules floqués&nbsp;;
          </li>
          <li>
            des <strong>prestataires</strong>&nbsp;: propriétaires ou utilisateurs de camionnettes et de camions qui mettent la surface de leur véhicule à
            disposition contre rémunération.
          </li>
        </ul>
        <p>
          Chaque campagne fait en outre l&apos;objet d&apos;un contrat (marque) ou d&apos;une convention (prestataire) signé en ligne. En cas de
          contradiction, le contrat ou la convention prévaut sur les présentes conditions générales.
        </p>
      </>
    ),
  },
  {
    id: "compte",
    title: "Compte utilisateur",
    content: (
      <p>
        L&apos;accès aux espaces marque et prestataire nécessite un compte. Vous vous engagez à fournir des informations exactes et à garder vos identifiants
        confidentiels. {C} peut suspendre un compte en cas d&apos;usage frauduleux ou contraire aux présentes conditions.
      </p>
    ),
  },
  {
    id: "marques-commande",
    title: "Marques : commande et contrat",
    content: (
      <>
        <p>
          La marque choisit en ligne une formule, ses zones de diffusion, le nombre de véhicules et la durée de la campagne ({durations} mois), ou demande un{" "}
          <Link href="/devis">devis sur mesure</Link>. La commande génère un contrat qui précise la formule, les véhicules, la durée, les objectifs suivis
          (zones, trajets, kilomètres) et le prix.
        </p>
        <p>La commande est ferme dès la signature électronique du contrat par la marque.</p>
      </>
    ),
  },
  {
    id: "marques-prix",
    title: "Marques : prix et paiement",
    content: (
      <>
        <p>
          {vat.franchise ? (
            <>
              Les prix sont exprimés <strong>par véhicule et par mois</strong>. {vat.notice}. Tarifs publics en vigueur&nbsp;:
            </>
          ) : (
            <>
              Les prix sont exprimés <strong>hors TVA, par véhicule et par mois</strong>. La TVA belge ({vatPct}) est ajoutée le cas échéant. Tarifs publics en
              vigueur&nbsp;:
            </>
          )}
        </p>
        <table>
          <thead>
            <tr>
              <th scope="col">Formule</th>
              <th scope="col">Suivi</th>
              <th scope="col">Prix{vat.excl ? ` ${vat.excl}` : ""} / véhicule / mois</th>
            </tr>
          </thead>
          <tbody>
            {PLAN_LIST.map((p) => (
              <tr key={p.id}>
                <th scope="row">{p.name}</th>
                <td>{p.trackingLabel}</td>
                <td>{p.available ? euro(p.monthlyPriceCents) : `${PLAN_IN_DEVELOPMENT} : pas encore commandable`}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p>
          Le prix comprend la conception, l&apos;impression, la pose et le retrait du flocage, le suivi GPS, le tableau de bord et les rapports. Un devis sur
          mesure peut prévoir d&apos;autres conditions.
        </p>
        <p>
          Le paiement s&apos;effectue par <strong>abonnement mensuel</strong> via notre prestataire de paiement Stripe (carte, Bancontact, domiciliation
          SEPA) ou par virement si le contrat le prévoit. L&apos;abonnement prend fin automatiquement au terme de la durée du contrat. Tout retard de paiement
          peut entraîner la suspension de la campagne après mise en demeure restée sans effet pendant 8 jours, ainsi que les intérêts prévus par la loi du 2
          août 2002 concernant la lutte contre le retard de paiement dans les transactions commerciales.
        </p>
      </>
    ),
  },
  {
    id: "marques-execution",
    title: "Marques : flocage, durée et rapports",
    content: (
      <>
        <p>
          {C} s&apos;engage à faire poser le flocage sur les véhicules de la campagne dans un délai de <strong>{WRAP_DELAY_DAYS} jours</strong> après le premier
          paiement et la réception du visuel validé par la marque. La campagne démarre lorsque le flocage est posé&nbsp;; sa durée court à partir de cette
          date.
        </p>
        <p>
          La marque garantit qu&apos;elle détient les droits sur les visuels, marques et textes fournis, et que leur contenu est licite. {C} peut refuser un
          visuel contraire à la loi, aux bonnes mœurs ou au code de la route.
        </p>
        <p>
          Pendant la campagne, la marque accède à un tableau de bord (kilomètres, communes traversées, objectifs) et reçoit un rapport par e-mail chaque lundi.
          Les données de suivi sont fournies sur la base des positions transmises par l&apos;application de suivi du conducteur&nbsp;; une interruption ponctuelle
          du signal ne constitue pas un manquement.
        </p>
        <p>
          Si un véhicule devient indisponible (panne, accident, sinistre), {C} le remplace dans un délai raisonnable ou réduit le prix au prorata de la
          période non couverte.
        </p>
      </>
    ),
  },
  {
    id: "marques-resiliation",
    title: "Marques : résiliation",
    content: (
      <>
        <p>
          Le contrat est conclu pour la durée choisie. Chaque partie peut le résilier de plein droit, par écrit, en cas de manquement grave de l&apos;autre
          partie non réparé dans les 15 jours d&apos;une mise en demeure.
        </p>
        <p>
          En cas de résiliation anticipée à l&apos;initiative de la marque sans faute de {C}, les mois entamés restent dus, de même que les frais de flocage
          déjà engagés si le contrat le prévoit. Le retrait du flocage reste à charge de {C}.
        </p>
      </>
    ),
  },
  {
    id: "prestataires-convention",
    title: "Prestataires : convention et rémunération",
    content: (
      <>
        <p>
          L&apos;inscription d&apos;un véhicule est gratuite et n&apos;engage à rien. Lorsqu&apos;une campagne correspond au véhicule, {C} la propose au
          prestataire, qui reste libre de l&apos;accepter. L&apos;acceptation se fait par la signature électronique d&apos;une{" "}
          <strong>convention</strong> qui fixe la durée, la rémunération, les éventuels objectifs et bonus.
        </p>
        <p>
          La rémunération est versée <strong>chaque mois par virement</strong>, pendant toute la durée de la campagne, à partir de la pose du flocage. Les
          montants affichés par le simulateur du site sont indicatifs&nbsp;: seul le montant inscrit dans la convention fait foi. Il appartient au
          prestataire de déclarer ces revenus selon sa situation fiscale et sociale.
        </p>
      </>
    ),
  },
  {
    id: "prestataires-obligations",
    title: "Prestataires : obligations",
    content: (
      <>
        <p>Pendant la campagne, le prestataire s&apos;engage à&nbsp;:</p>
        <ul>
          <li>utiliser le véhicule de façon régulière, conformément à l&apos;usage déclaré lors de l&apos;inscription&nbsp;;</li>
          <li>maintenir le véhicule assuré (responsabilité civile auto), en ordre de contrôle technique et en bon état de marche&nbsp;;</li>
          <li>laisser actif le suivi GPS (application Traccar Client) lors de ses déplacements&nbsp;;</li>
          <li>ne pas modifier, masquer ni retirer le flocage, et ne pas y apposer d&apos;autres publicités&nbsp;;</li>
          <li>adopter une conduite respectueuse du code de la route, le véhicule portant l&apos;image d&apos;une marque&nbsp;;</li>
          <li>signaler sans délai à {C} tout dommage au flocage, accident, vente ou immobilisation prolongée du véhicule.</li>
        </ul>
        <p>
          Les objectifs proposés (passages dans une commune, trajets, kilomètres) sont facultatifs, sauf mention contraire dans la convention. Leur
          réalisation peut ouvrir droit à un bonus.
        </p>
      </>
    ),
  },
  {
    id: "prestataires-flocage",
    title: "Prestataires : entretien et retrait du flocage",
    content: (
      <>
        <p>
          Le flocage est posé et retiré <strong>gratuitement</strong> par un floqueur professionnel mandaté par {C}. Des photos de la carrosserie sont prises
          avant la pose et après le retrait.
        </p>
        <h3>Entretien</h3>
        <ul>
          <li>lavage à la main ou en station sans brosses rotatives, de préférence&nbsp;;</li>
          <li>au nettoyeur haute pression, garder une distance d&apos;au moins 30&nbsp;cm et ne pas viser les bords du film&nbsp;;</li>
          <li>pas de solvants, de produits abrasifs ni de raclette sur le film.</li>
        </ul>
        <h3>Retrait</h3>
        <p>
          En fin de campagne, ou en cas de résiliation, le flocage est retiré par le floqueur dans un délai convenu avec le prestataire. Le prestataire ne
          procède pas lui-même au retrait. Un dommage à la peinture d&apos;origine causé par la pose ou le retrait est pris en charge par {C} ou son
          floqueur, sauf si la peinture présentait déjà un défaut constaté lors de l&apos;état des lieux.
        </p>
      </>
    ),
  },
  {
    id: "prestataires-fin",
    title: "Prestataires : fin de la convention",
    content: (
      <p>
        La convention prend fin au terme de la campagne. Elle peut être résiliée par {C} si le prestataire manque gravement à ses obligations (suivi GPS
        désactivé de façon répétée, flocage modifié, véhicule non assuré), après mise en demeure restée sans effet pendant 8 jours&nbsp;; la rémunération
        reste due au prorata de la période exécutée. Le prestataire qui souhaite mettre fin à la convention avant son terme en informe {C} par écrit avec un
        préavis d&apos;un mois.
      </p>
    ),
  },
  {
    id: "responsabilite",
    title: "Responsabilité",
    content: (
      <>
        <p>
          {C} agit comme intermédiaire et organisateur des campagnes. Elle répond de la bonne exécution de ses propres obligations (mise en relation, pose et
          retrait du flocage par un professionnel, suivi et rapports), dans le cadre d&apos;une obligation de moyens.
        </p>
        <p>
          {C} n&apos;est pas responsable de l&apos;usage du véhicule par le prestataire, des infractions commises par le conducteur, ni des sinistres
          couverts par l&apos;assurance du véhicule. Sauf faute grave ou intentionnelle, la responsabilité de {C} envers une marque est limitée au montant
          payé par celle-ci pour la campagne concernée au cours des trois derniers mois.
        </p>
        <p>Aucune partie n&apos;est responsable d&apos;un manquement dû à un cas de force majeure.</p>
      </>
    ),
  },
  {
    id: "donnees",
    title: "Données personnelles",
    content: (
      <p>
        Les traitements de données, notamment le suivi GPS des véhicules en campagne, sont décrits dans la{" "}
        <Link href="/confidentialite">politique de confidentialité</Link>.
      </p>
    ),
  },
  {
    id: "droit",
    title: "Droit applicable et litiges",
    content: (
      <>
        <p>
          Les présentes conditions générales sont soumises au <strong>droit belge</strong>. Les parties s&apos;efforcent de résoudre tout différend à
          l&apos;amiable. À défaut, les <strong>tribunaux de l&apos;arrondissement judiciaire de Bruxelles</strong> sont seuls compétents, sans préjudice des
          règles impératives protégeant le prestataire qui agit en qualité de consommateur.
        </p>
        <p>
          {C} peut modifier les présentes conditions. Les contrats et conventions en cours restent régis par la version acceptée lors de leur signature.
        </p>
      </>
    ),
  },
];

export default function ConditionsGeneralesPage() {
  return (
    <LegalPage
      current="/conditions-generales"
      title="Conditions générales"
      intro={
        <p>
          Les règles du jeu, pour les marques qui commandent une campagne et pour les propriétaires qui mettent leur véhicule à disposition. Questions&nbsp;:{" "}
          <a href={`mailto:${COMPANY.email}`} className="font-semibold text-brand underline underline-offset-2">{COMPANY.email}</a>.
        </p>
      }
      sections={sections}
    />
  );
}
