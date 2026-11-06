# Infrastructure Ads Auto — mise en route

Tout fonctionne déjà sans aucune clé (mode démo, base et fichiers locaux). Chaque service s'active dès que ses variables sont renseignées dans DigitalOcean (**App → Settings → Environment variables**). Ordre conseillé :

| # | Service | Sert à | Sans configuration |
| --- | --- | --- | --- |
| 1 | DigitalOcean App Platform + PostgreSQL | héberger le site et la base | — |
| 2 | DigitalOcean Spaces | contrats PDF, photos des véhicules | fichiers sur le disque de l'app (perdus à chaque déploiement) |
| 3 | Infomaniak (DNS) | adsauto.be | URL `*.ondigitalocean.app` |
| 4 | Auth0 | comptes marque / prestataire / admin | connexion « démo » |
| 5 | Stripe | abonnement mensuel | paiement simulé (démo) ou facture par virement |
| 6 | DocuSign | signature des contrats | signature électronique simple intégrée (nom + case, certificat dans le PDF) |
| 7 | SendGrid | e-mails | e-mails seulement dans les logs |
| 8 | Traccar | suivi GPS | — (l'app mobile marche sans serveur, voir §8) |

Les prix indiqués sont des ordres de grandeur : vérifiez-les au moment de la commande.

---

## 1. App Platform + base de données

1. DigitalOcean → **Create → Apps → GitHub** → dépôt `yseddiki/AdsAuto`, branche `main`.
2. Remplacer la spec par le contenu de `.do/app.yaml` (**Settings → App Spec → Edit**), ou en ligne de commande : `doctl apps create --spec .do/app.yaml`.
   La spec crée : la base PostgreSQL (`db`), le job `migrate` (applique les migrations avant chaque déploiement) et le service web.
3. Pour la production, préférez un cluster **Databases → PostgreSQL** (≈ 15 $/mois, sauvegardes quotidiennes) dans la région `ams3`, puis dans la spec : `cluster_name: <nom>` et `production: true`.

## 2. Spaces (fichiers)

1. **Create → Spaces Object Storage** → région `ams3`, nom `adsmove-files`, accès **privé** (Restrict File Listing). ≈ 5 $/mois.
2. **API → Spaces Keys → Generate New Key** → copier la clé et le secret.
3. Variables : `SPACES_ENDPOINT=https://ams3.digitaloceanspaces.com`, `SPACES_REGION=ams3`, `SPACES_BUCKET=adsmove-files`, `SPACES_KEY`, `SPACES_SECRET`.

Les fichiers restent privés : le site les sert après contrôle d'accès (contrats : seulement les signataires et l'admin ; photos : seulement des véhicules visibles dans la galerie).

## 3. Domaine (Infomaniak)

1. DigitalOcean → App → **Settings → Domains → Add** `adsauto.be` et `www.adsauto.be`.
2. Infomaniak → **Domaines → Zone DNS** : créer les enregistrements indiqués par DigitalOcean (CNAME pour `www`, ALIAS/ANAME ou A pour la racine), ou déléguer les serveurs DNS à DigitalOcean.
3. Une fois le domaine actif : `APP_BASE_URL=https://adsauto.be`, `NEXT_PUBLIC_SITE_URL=https://adsauto.be`.

## 4. Auth0

1. Auth0 → **Applications → Create → Regular Web Application**.
2. Allowed Callback URLs : `https://adsauto.be/auth/callback` · Allowed Logout URLs : `https://adsauto.be`.
3. Variables : `AUTH0_DOMAIN`, `AUTH0_CLIENT_ID`, `AUTH0_CLIENT_SECRET`, `AUTH0_SECRET` (`openssl rand -hex 32`), `ADMIN_EMAILS` (votre adresse, vérifiée dans Auth0).

## 5. Stripe (paiement mensuel)

1. Compte Stripe (Belgique), activer : **Settings → Payment methods → Bancontact** et **Bancontact recurring payments** (les mois suivants passent en domiciliation SEPA), Cartes.
2. **Developers → API keys** → `STRIPE_SECRET_KEY` (commencer en mode test : `sk_test_…`).
3. **Developers → Webhooks → Add endpoint** : `https://adsauto.be/api/stripe/webhook`, événements :
   `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`, `invoice.paid`, `invoice.payment_failed`, `customer.subscription.deleted` → `STRIPE_WEBHOOK_SECRET` (`whsec_…`).
4. TVA : créer un taux 21 % (**Products → Tax rates**) et mettre son ID dans `STRIPE_TAX_RATE_ID`, ou activer Stripe Tax et `STRIPE_AUTOMATIC_TAX=true`.

Fonctionnement : après signature du contrat, la marque paie via Stripe Checkout ; l'abonnement (prix × nombre de véhicules) se renouvelle chaque mois et s'arrête automatiquement à la fin de la durée du contrat.

## 6. DocuSign (signature)

1. Compte développeur gratuit : https://developers.docusign.com → **Settings → Apps and Keys → Add App and Integration Key**.
2. Dans l'app : **Generate RSA** → copier la clé privée. Ajouter une Redirect URI (ex. `https://www.docusign.com`).
3. Relever sur la même page : **Integration Key**, **User ID**, **API Account ID**.
4. Variables : `DOCUSIGN_ENV=demo`, `DOCUSIGN_INTEGRATION_KEY`, `DOCUSIGN_USER_ID`, `DOCUSIGN_ACCOUNT_ID`, `DOCUSIGN_PRIVATE_KEY` (la clé PEM avec `\n`, ou encodée en base64 sur une ligne : `base64 -w0 cle.pem`).
5. **Consentement (une seule fois)** : ouvrir dans le navigateur, connecté avec ce compte DocuSign :
   `https://account-d.docusign.com/oauth/auth?response_type=code&scope=signature%20impersonation&client_id=<INTEGRATION_KEY>&redirect_uri=https://www.docusign.com` → **Accepter**.
6. Optionnel : **Settings → Connect → HMAC** → générer une clé → `DOCUSIGN_HMAC_SECRET`.
7. Passage en production : faire valider l'intégration (« Go-Live ») par DocuSign, puis `DOCUSIGN_ENV=production` et les identifiants du compte de production.

Fonctionnement : le contrat PDF est généré par le site, envoyé à DocuSign, et la marque (ou le prestataire) signe **sans quitter adsauto.be** ; le PDF signé est rapatrié dans Spaces.

## 7. SendGrid

`SENDGRID_API_KEY`, puis **Settings → Sender Authentication → Authenticate your domain** (`adsauto.be`) et ajouter les CNAME chez Infomaniak. Les e-mails planifiés sont déclenchés par GitHub Actions : variable `APP_URL` et secret `CRON_SECRET` (même valeur que sur DigitalOcean).

## 8. Suivi GPS (Traccar)

### Par téléphone — pour démarrer (et tester sur votre voiture)

Pas de serveur à installer : l'application gratuite **Traccar Client** (iOS / Android) envoie les positions directement au site.

1. Espace prestataire → votre véhicule → **Activer le suivi par téléphone** : un identifiant `am-…` s'affiche.
2. Dans l'app : *Server URL* = `https://adsauto.be/api/traccar/osmand`, *Device identifier* = cet identifiant, précision haute, fréquence 30 s.
3. Activer le service au départ. Les kilomètres, la carte du jour et les objectifs « km » se mettent à jour automatiquement.

### Par boîtier — formule Pro GPS

Boîtier conseillé : **Teltonika FMC003** (se branche sur la prise OBD, ≈ 50–70 € + carte SIM data ≈ 2–5 €/mois). Les boîtiers parlent un protocole binaire, d'où un serveur Traccar :

1. DigitalOcean → **Droplet** Ubuntu + Docker (≈ 6 $/mois, région `ams3`).
2. Copier `infra/traccar/`, remplacer le secret dans `conf/traccar.xml` par la valeur de `TRACCAR_FORWARD_SECRET`, puis `docker compose up -d`.
3. Interface Traccar `http://<ip>:8082` : créer un compte admin, ajouter chaque boîtier avec son **IMEI** comme identifiant.
4. Configurer le boîtier (logiciel Teltonika Configurator) : serveur = IP du Droplet, port `5027`, protocole TCP.
5. Admin Ads Auto → **Suivi GPS des véhicules** → mode « Boîtier » + IMEI du véhicule.

Ouvrir les ports 5027 (TCP/UDP) et 8082 dans le pare-feu du Droplet ; restreindre 8082 à votre IP.
