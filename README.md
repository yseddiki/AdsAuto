# Ads Auto

La pub qui roule. Chaque kilomètre prouvé.

Ads Auto relie des **prestataires** (artisans, livreurs, agences de déménagement) qui roulent tous les jours en camionnette, et des **marques** qui veulent être vues dans la rue. Les véhicules sont floqués et équipés d'un GPS ; les objectifs de chaque contrat (zones, trajets A → B, kilomètres) sont suivis automatiquement.

## Pages

| Route | Accès | Contenu |
| --- | --- | --- |
| `/` | public | Accueil (l'aperçu « tracking » est un exemple illustratif) |
| `/vehicules` | public | Galerie des véhicules validés, filtres type / ville / disponibilité |
| `/#formules` | public | Formules Essentiel (suivi par l'app du chauffeur) et Pro GPS (boîtier), prix par véhicule et par mois |
| `/commander` | marque | Commande : formule, zones, nombre de véhicules (et véhicules souhaités), durée, société |
| `/commandes/[id]` | marque | Suivi de commande : signer le contrat → payer (Stripe) → flocage → campagne active |
| `/contrats/[id]/signer` · `/pdf` | parties au contrat | Signature (DocuSign intégré, ou signature électronique simple) · PDF du contrat, signé s'il l'est |
| `/devis` | public | Demande de devis sur mesure → enregistrée en base + e-mails, et prospect créé automatiquement dans le back-office |
| `/proprietaires` | public | Recrutement des propriétaires : simulateur de gains, étapes, conditions, FAQ |
| `/proposition/[jeton]` · `/accepter` | lien privé | Proposition commerciale envoyée à une marque : flotte, zones, visibilité estimée, prix ; acceptation en ligne → contrat → paiement |
| `/flocage/[jeton]` | lien privé | Fiche d'intervention du floqueur : rendez-vous, visuels, validation de la pose avec photos |
| `/mentions-legales`, `/conditions-generales`, `/confidentialite` | public | Pages légales (à faire relire par un juriste) |
| `/connexion`, `/inscription`, `/espace` | — | Connexion (Auth0 ou démo), choix du rôle à la première connexion, redirection vers son espace |
| `/marque` | marque | Tableau de bord : KPI de la semaine, carte des véhicules, objectifs du contrat, km/jour, contrat |
| `/marque/rapport` | marque | Dernier rapport hebdomadaire (même contenu que l'e-mail du lundi) |
| `/conduite` | prestataire, admin (véhicules de test) | Écran chauffeur (web app installable) : Démarrer → Arrêt → Reprendre → Terminer, GPS du téléphone pendant le trajet seulement, km, temps de conduite, objectif du jour, carte, historique |
| `/conduite/installer` | public | Aide : ajouter l'écran chauffeur à l'écran d'accueil (iPhone, Android) |
| `/marque/apercu/[id]` | admin | « Voir comme la marque » : tableau de bord d'une campagne en lecture seule (et `/rapport`) |
| `/prestataire` | prestataire | Objectifs du jour, rendez-vous de flocage, véhicules avec suivi GPS par téléphone (Traccar Client) et carte du jour, campagne proposée → convention à signer, conventions signées, paiements reçus, ajout de véhicule avec photos |
| `/admin` | admin | Back-office Ads Auto (voir ci-dessous) |
| `/apercu-emails/{prestataire,marque,objectif-atteint}` | mode démo | Aperçu des e-mails sur les données d'exemple |

## Mise en route de l'infrastructure

Voir **[INFRA.md](INFRA.md)** : DigitalOcean (app, PostgreSQL, Spaces), domaine Infomaniak, Auth0, Stripe, DocuSign, SendGrid, Traccar — étape par étape, avec les variables à renseigner.

## Parcours de commande

1. La marque choisit sa formule et ses zones sur `/commander` → une campagne « à signer » et son contrat PDF sont créés.
2. Signature : DocuSign (intégré au site) si configuré, sinon signature électronique simple (nom saisi + case, certificat avec date, IP et empreinte du document ajouté au PDF).
3. Paiement : abonnement mensuel Stripe (carte, Bancontact, SEPA) limité à la durée du contrat. Webhook `/api/stripe/webhook`.
4. Ads Auto propose la campagne aux prestataires depuis l'admin ; chacun accepte et signe sa convention, son véhicule rejoint la campagne.
5. Flocage posé → l'admin démarre la campagne ; le suivi GPS alimente le tableau de bord et les rapports.

## Données (Postgres + Drizzle)

Schéma : `src/lib/db/schema.ts` — utilisateurs, marques, prestataires, véhicules, campagnes, véhicules de campagne, objectifs (par jour ou par semaine) et leur avancement, statistiques quotidiennes, positions GPS, offres aux prestataires, demandes de devis.

- **En local**, sans `DATABASE_URL` : Postgres embarqué (PGlite) dans `.data/pglite`, rien à installer.
- **En production** : `DATABASE_URL` (Postgres DigitalOcean).
- Modifier le schéma → `npm run db:generate` (crée une migration dans `drizzle/`) → commit. Les migrations s'appliquent avec `npm run db:migrate` (job « migrate » avant chaque déploiement sur DigitalOcean).
- En **mode démo**, une base vide reçoit automatiquement des données d'exemple (48 véhicules, la campagne « Brasserie Nova », le prestataire « Karim »), datées par rapport au jour du chargement.

## Comptes et rôles (Auth0)

- Auth0 gère l'identité (e-mail / mot de passe, Google…). Le **rôle** (`marque`, `prestataire`, `admin`) est enregistré dans notre base : à la première connexion, l'utilisateur choisit « marque » ou « prestataire » sur `/inscription`.
- **Admin** : toute adresse listée dans `ADMIN_EMAILS` **et vérifiée** par Auth0.
- Tant qu'Auth0 n'est pas configuré **et** que le mode démo est actif, `/connexion` propose deux comptes de démonstration (marque, prestataire). Ils disparaissent dès que les clés Auth0 sont renseignées.

Configuration Auth0 : créer une application **Regular Web Application**, puis
- Allowed Callback URLs : `https://adsauto.be/auth/callback` (et `http://localhost:3000/auth/callback`)
- Allowed Logout URLs : `https://adsauto.be` (et `http://localhost:3000`)
- Renseigner `AUTH0_DOMAIN`, `AUTH0_CLIENT_ID`, `AUTH0_CLIENT_SECRET`, `AUTH0_SECRET` (`openssl rand -hex 32`), `APP_BASE_URL`.

## GPS

### Écran chauffeur (par défaut) : `/conduite`

Le chauffeur suit ses trajets avec l'**application Ads Auto**, une web app gratuite (pas d'App Store) installable sur l'écran d'accueil :

- **Démarrer → Arrêt → Reprendre → … → Terminer**. Le GPS du téléphone (API Geolocation, haute précision) ne tourne que pendant la conduite ; pendant un arrêt il est coupé et l'écran peut s'éteindre.
- Positions filtrées (précision > 50 m, sauts aberrants), envoyées par lots toutes les ~20 s à `/api/conduite` (session Auth0 ou démo ; un prestataire conduit ses véhicules, un admin **uniquement ses véhicules de test** et ses propres trajets). Même traitement que Traccar : `ingestPositions` (km du jour, objectifs, « objectif atteint »).
- Garde-fous serveur : Démarrer antidaté de 5 min au plus, points d'avant le début du trajet ignorés (y compris des positions Traccar mémorisées avant Démarrer), vitesse implicite > 200 km/h rejetée, horloge du téléphone en avance recalée (jamais bloquante), un seul trajet ouvert par compte et par véhicule.
- Km comptés pour une campagne : seulement quand elle est **active** (rien n'est enregistré pendant la préparation) et depuis son démarrage ; un véhicule ne roule jamais pour deux vraies campagnes actives à la fois (refus à la proposition et au démarrage).
- Tout est **enregistré au fil de l'eau** (tables `trips`, `trip_segments`) : si iOS ferme la page, l'écran retrouve le trajet, ses km et son chrono. File locale (localStorage) renvoyée au retour du réseau. Trajet oublié ouvert : clôturé après 12 h sans position, fin au dernier point.
- **Suivi interrompu** (app en arrière-plan, écran verrouillé, plus de 3 min sans point) : la distance est **estimée** (vol d'oiseau × 1,3) et gardée à part. Les km estimés ne valident aucun objectif et n'apparaissent pas chez la marque (seulement « suivi interrompu X min »).
- Limites d'une page web sur iPhone : pas de GPS écran verrouillé. L'écran reste allumé (Screen Wake Lock) pendant la conduite ; au retour, l'app indique « le suivi était en pause de 10 h 02 à 10 h 15 ». Option gratuite : **Traccar Client** en arrière-plan (adresse et identifiant à copier depuis l'écran) ; ses positions comptent pour le trajet en cours, une seule source à la fois (pas de double comptage).
- Règles de km partagées navigateur / serveur : `src/lib/trip-math.ts`. Logique des trajets : `src/lib/trips.ts`.

**Campagne de test** (back-office → Campagnes → « Campagne de test ») : **« Créer mon véhicule de test »** (véhicule `is_test` à votre nom, invisible du public), puis sa campagne de test : « Marque test », active dès aujourd'hui, objectif km bas (5 km/jour par défaut). Vous conduisez avec votre compte admin. **Jamais sur le véhicule d'un propriétaire** (refus serveur). Marquée test partout, exclue des revenus, marges et versements ; e-mails avec « [Test] » dans l'objet. « Voir comme la marque » sur la page de la campagne. « Supprimer la campagne de test » efface ses trajets, positions et km (véhicule de test uniquement) ; le véhicule de test se supprime ensuite depuis Campagnes.

**Véhicule silencieux** : un véhicule en campagne sans position depuis 2 jours ouvrés apparaît dans « Aujourd'hui » (back-office) ; son propriétaire reçoit un rappel par e-mail, une fois (cron du matin).

### Autres entrées (Traccar, boîtiers : boîtier en développement, pas proposé aux clients)

Une seule logique de traitement (`src/lib/gps.ts`) :

- **Application Traccar Client** (téléphone du chauffeur) → `/api/traccar/osmand` (protocole OsmAnd, paramètres d'URL ou JSON), identifiant `am-…` du véhicule.
- **Boîtiers via serveur Traccar** → `/api/traccar/forward?secret=…` (`forward.type=json`), véhicule retrouvé par l'IMEI. Docker : `infra/traccar/`.
- **API directe** avec une clé générée dans `/admin` :

```bash
curl -X POST https://adsauto.be/api/gps \
  -H "Authorization: Bearer gps_xxx" -H "content-type: application/json" \
  -d '{"positions":[{"lat":50.846,"lng":4.352,"speedKmh":32,"recordedAt":"2026-10-12T08:15:00Z"}]}'
```

L'API stocke les positions (les renvois sont ignorés), met à jour les kilomètres et minutes de conduite du jour, marque le véhicule « en ligne » (hors ligne après 30 min sans position) et **valide automatiquement les objectifs « km »**, avec un e-mail « objectif atteint » envoyé une seule fois au prestataire. Les objectifs de type trajet / stationnement / passages demandent des zones géographiques : prochaine étape.

En mode démo, le véhicule V001 accepte la clé `gps_demo_master04`.

## E-mails (SendGrid)

- **Chaque jour, 7 h** (Bruxelles) : objectifs du jour à chaque prestataire en campagne — `POST /api/cron/daily-objectives`
- **Chaque lundi, 8 h** : rapport de la semaine écoulée à chaque marque (destinataires de la campagne) — `POST /api/cron/weekly-report`
- **Objectif atteint** : envoyé par l'API GPS
- **Devis** : notification à `ADSMOVE_SALES_EMAIL` + confirmation au client · **Nouveau véhicule** : notification à `ADSMOVE_OPS_EMAIL`

Sans `SENDGRID_API_KEY`, rien n'est envoyé : les e-mails sont écrits dans les logs.

Les routes `/api/cron/*` exigent `Authorization: Bearer $CRON_SECRET`. Elles sont appelées par `.github/workflows/scheduled-emails.yml` (deux heures UTC pour l'heure d'été/hiver ; l'app vérifie l'heure de Bruxelles). Lancer à la main : **Actions → E-mails planifiés → Run workflow**, ou `curl -X POST "$APP_URL/api/cron/weekly-report?force=1" -H "Authorization: Bearer $CRON_SECRET"`.

## Tester sur un téléphone (HTTPS gratuit)

Le GPS d'un iPhone n'est disponible qu'en HTTPS. En local, un **tunnel Cloudflare rapide** (gratuit, sans compte) expose le serveur :

1. Installer `cloudflared` une fois : Windows `winget install --id Cloudflare.cloudflared` · macOS `brew install cloudflared`.
2. Terminal 1 : `npm run dev -- -p 3300`
3. Terminal 2 : `npm run tunnel` (port 3300 par défaut, `TUNNEL_PORT` pour un autre) → une adresse `https://….trycloudflare.com` s'affiche.
4. Sur le téléphone : ouvrir `https://….trycloudflare.com/connexion`, « Entrer comme prestataire (démo) », puis `/conduite`. L'adresse change à chaque lancement du tunnel.

Simulation sans téléphone (trajets dans Bruxelles avec arrêts, coupure, rechargement, sécurité de la route) : serveur lancé sans `SENDGRID_API_KEY`, puis `npm run simulate:trip`. Elle se déroule en temps réel (~14 min, dont la coupure de 10 min ; `SIM_GAP_MIN=4` pour un essai plus court) : le serveur refuse les trajets antidatés.

## Développement

```bash
cp .env.example .env.local
npm install
npm run dev        # http://localhost:3000 — base locale et données démo créées au premier accès
npm run build      # vérifie types + build de production
```

Stack : Next.js 15 (App Router) · React 19 · TypeScript · Tailwind CSS 4 · Drizzle ORM · Postgres / PGlite · Auth0 · Leaflet · SendGrid.

## Déploiement — DigitalOcean App Platform

1. Créer l'app depuis ce dépôt : `doctl apps create --spec .do/app.yaml` (ou panneau DigitalOcean → Create App → GitHub `yseddiki/AdsAuto`, branche `main`, puis importer la spec). La spec crée la base Postgres, le job de migration et le service web. Chaque push sur `main` redéploie.
2. App → Settings → Environment variables : renseigner les secrets `SENDGRID_API_KEY`, `CRON_SECRET`, et pour Auth0 `AUTH0_DOMAIN`, `AUTH0_CLIENT_ID`, `AUTH0_CLIENT_SECRET`, `AUTH0_SECRET`.
3. **Domaine (Infomaniak)** : DigitalOcean → Settings → Domains → `adsauto.be` ; chez Infomaniak (Zone DNS), créer les enregistrements indiqués (CNAME `www` → `<app>.ondigitalocean.app`, ALIAS/ANAME pour la racine, ou déléguer les DNS à DigitalOcean).
4. **SendGrid** : authentifier le domaine `adsauto.be` (Sender Authentication) et ajouter les CNAME chez Infomaniak.
5. **GitHub** → Settings → Secrets and variables → Actions : variable `APP_URL` (`https://adsauto.be`) et secret `CRON_SECRET` (même valeur que sur DigitalOcean).

La carte utilise les tuiles OpenStreetMap ; pour du trafic réel, prendre un fournisseur (MapTiler, Stadia…) via `NEXT_PUBLIC_MAP_TILES_URL`.

## Back-office (`/admin`) : l'outil de vente et d'exploitation

Le modèle : Ads Auto prospecte les marques, place les véhicules des propriétaires, envoie le floqueur et paie les propriétaires chaque mois.

| Page | Sert à |
| --- | --- |
| **Aujourd'hui** | Revenu mensuel, marge, propositions en cours, et la liste des choses à faire triée par urgence (relances, flocages à planifier, paiements…) |
| **Prospects** | CRM des marques : statut (à contacter → contacté → rendez-vous → proposition → gagné/perdu), prochaine action datée, historique des échanges |
| **Propositions** | Création d'une offre (formule, véhicules, zones, durée, prix négocié, véhicules montrés) avec total, remise et visibilité estimée ; envoi par e-mail ou lien ; notification quand la marque l'ouvre ; acceptation en ligne |
| **Campagnes** | De la signature au démarrage : paiement, véhicules proposés aux propriétaires, planification du floqueur, objectifs (km, passages, stationnement, trajets A → B placés sur une carte), marge de la campagne |
| **Flocage** | Rendez-vous à planifier / planifiés / retraits, et la liste des floqueurs partenaires |
| **Véhicules** | Validation des nouveaux véhicules, flotte disponible, suivi GPS, clés API |
| **Versements** | Montant dû à chaque propriétaire pour le mois (prorata des jours floqués), « viré » → e-mail au propriétaire |
| **Demandes de devis** | Demandes du site, à suivre comme prospects |

En mode démo, `/connexion` propose aussi « Entrer comme Ads Auto (admin, démo) ».

**Objectifs géographiques** (`src/lib/zones.ts`) : chaque position GPS reçue met à jour les objectifs « passages » (entrées dans la zone, avec une marge contre le bruit GPS), « stationnement » (minutes à l'arrêt dans la zone) et « trajet A → B » (arrivée en B moins de 4 h après un passage en A).

## Prochaines étapes

- [x] Auth0 : comptes marque / prestataire / admin
- [x] Postgres : véhicules, campagnes, objectifs, statistiques, positions GPS, devis
- [x] API GPS + validation automatique des objectifs « km »
- [x] Formules, commande en ligne, contrat PDF, signature DocuSign / simple, paiement Stripe
- [x] DigitalOcean Spaces : contrats et photos des véhicules
- [x] Traccar : application mobile et boîtiers ; admin des campagnes, propositions, objectifs
- [x] Objectifs trajet / stationnement / passages : zones géographiques et détection automatique
- [x] Outil de vente : prospects, propositions en ligne, flocage (floqueurs, fiches d'intervention), versements aux propriétaires
- [x] Pages propriétaires, légales, 404, sitemap, robots
- [x] Écran chauffeur (web app) : trajets, arrêts, suivi interrompu estimé à part, campagne de test, vue marque pour l'admin
- [ ] Purge automatique des positions GPS après 13 mois (annoncée dans la politique de confidentialité)
- [ ] Faire relire les modèles de contrat (`src/lib/contract-pdf.ts`) par un juriste
- [ ] Retirer les données de démonstration avant les premiers vrais clients
- [ ] Metricool : marque Ads Auto pour publier les campagnes sur les réseaux
