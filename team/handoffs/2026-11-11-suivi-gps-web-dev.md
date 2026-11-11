---
mission: lancement · tâche #13 suivi-gps-web
agent: dev
date: 2026-11-11
statut: à relire (corrections qa faites)
pour: qa, puis orchestrateur (fusion), social / ads (section marketing)
---

## Résumé
Écran chauffeur web gratuit `/conduite` (installable sur l'iPhone, sans App Store) : Démarrer → Arrêt → Reprendre → Terminer, GPS du téléphone seulement pendant la conduite. Les km comptent pour les objectifs, le tableau de bord marque et les e-mails, exactement comme Traccar. Les trajets, arrêts et coupures sont enregistrés au fil de l'eau : une page fermée par iOS retrouve son trajet. Pendant un suivi interrompu, les km sont estimés et gardés à part (jamais chez la marque ni dans les objectifs). En plus : campagne de test (« Marque test ») exclue des finances, « Voir comme la marque » pour l'admin, alerte « véhicule silencieux » avec rappel au propriétaire, libellés honnêtes dans l'espace prestataire, boîtier marqué « en développement », tunnel HTTPS `npm run tunnel` et simulation `npm run simulate:trip`.

## Livrables
Branche `suivi-gps-web` (worktree `C:\youssef\AdsAuto-suivi`). Rien n'est poussé ni fusionné.

**Migration additive** : `drizzle/0005_suivi_trajets.sql` (+ `meta/0005_snapshot.json`, journal). Elle ajoute les enums `trip_status` et `trip_segment_kind`, les tables `trips` et `trip_segments`, ainsi que les colonnes `campaigns.is_test`, `vehicles.is_test` et `campaign_vehicles.inactivity_reminder_at`. Un index unique partiel limite chaque véhicule à un seul trajet ouvert. **La branche `preinscription` a aussi une 0005 (et une 0006)** : à renuméroter ou régénérer à la fusion (`npm run db:generate` après fusion des deux `schema.ts`).

**Nouveaux fichiers**
- `src/lib/trip-math.ts` : règles de km partagées entre le navigateur et le serveur (pas < 30 m ignoré, au-dessus de 150 km/h ignoré, coupure > 3 min, coefficient 1,3).
- `src/lib/trips.ts` : accès chauffeur (anti-IDOR), cycle des trajets, segments, totaux, clôture des trajets oubliés après 12 h, source unique navigateur / Traccar, totaux du jour et de la semaine.
- `src/app/api/conduite/route.ts` : la route authentifiée par la session (GET état, POST start / points / stop / resume / end).
- `src/app/conduite/page.tsx`, `driver-app.tsx` : écran chauffeur. `src/app/conduite/installer/page.tsx` : aide pour l'écran d'accueil.
- `src/components/drive-map(-impl).tsx` : carte OSM qui suit la position et montre le tracé.
- `src/lib/test-campaign.ts` : création et suppression des campagnes de test.
- `src/lib/inactivity.ts` : véhicules silencieux et rappel par e-mail. Gabarit placé ici exprès pour ne pas toucher aux fichiers e-mail de l'autre dev.
- `src/app/marque/dashboard.tsx` : tableau de bord marque extrait de `marque/page.tsx`, sans changement visible pour la marque. `src/app/marque/apercu/[id]/page.tsx` et `/rapport/route.ts` : « Voir comme la marque » pour l'admin.
- `public/sw.js` : service worker minimal, qui ne met en cache que la page hors ligne et les icônes, jamais de données privées. `public/hors-ligne.html`.
- `scripts/tunnel.mjs` (`npm run tunnel`), `scripts/simulate-trip.mjs` (`npm run simulate:trip`).

**Fichiers modifiés (points clés)**
- `src/lib/gps.ts` : `ingestPositions` utilise la règle partagée et accepte `segmentStart` (pas de km mesuré depuis le point précédent). Elle renvoie aussi `steps`, les km comptés par point, pour que le trajet ait exactement les km du jour. L'e-mail « objectif atteint » prend « [Test] » pour une campagne de test. Si le véhicule de test n'a pas de propriétaire, il part aux destinataires de la campagne (l'admin).
- `src/app/api/traccar/osmand` et `forward` : passent par `ingestDevicePositions`. Pendant un trajet de l'écran chauffeur, les points Traccar comptent pour ce trajet, et sont ignorés tant que l'écran envoie (fenêtre de 60 s).
- `next.config.ts` : `Permissions-Policy: geolocation=(self)` (avant : `geolocation=()`, qui bloquait tout GPS), en-têtes de `/sw.js`. Les origines `*.trycloudflare.com` ne sont autorisées **qu'en dev** (`allowedDevOrigins`, `serverActions.allowedOrigins`).
- `src/app/manifest.ts` : `display: standalone`, `start_url: /conduite`, icône maskable. `src/app/layout.tsx` : méta Apple (`apple-mobile-web-app-capable`, barre d'état). `src/middleware.ts` : `sw.js` et `hors-ligne.html` exclus.
- Finances : `src/app/admin/page.tsx` exclut les campagnes de test du revenu et de la marge, et ajoute la ligne « Vxxx en campagne sans trajet depuis N jours ouvrés ». `src/lib/payouts.ts` filtre `is_test = false`. La page campagne admin masque l'économie d'une campagne de test.
- `src/lib/data.ts` : galerie publique sans véhicules de test. La carte marque montre tout le tracé du jour (allégé à 400 points) au lieu des 40 derniers points. La vue campagne porte `isTest` et `untrackedMinutes`. Une vraie campagne passe avant une campagne de test dans l'espace prestataire.
- `src/lib/email/templates.ts` : `asTest()` ajoute « [Test] » à l'objet (objectifs du jour, objectif atteint, rapport du lundi) et une mention « suivi interrompu X min » dans le rapport. **Fichier aussi touché par l'autre dev (e-mails) : conflit possible, mes ajouts sont localisés.**
- `src/app/prestataire/page.tsx` : états « Pas encore de campagne », « Prêt — appuyez sur Démarrer », « En trajet » et « En arrêt » (fini le « Suivi actif » à 0 km). Bouton « Ouvrir l'écran de conduite ». Traccar replié en option et boîtier « en développement ». Aussi : `tracking-section.tsx`, `admin/vehicules/*`, `add-vehicle-form.tsx`, `api/vehicules/route.ts` (l'app d'abord, boîtier grisé « En développement »).
- `src/app/api/cron/daily-objectives/route.ts` : clôture des trajets oubliés et rappels d'inactivité chaque matin.
- `README.md` : sections GPS / écran chauffeur, campagne de test, tunnel HTTPS, simulation.

## Vérifications
- `npm run typecheck` : OK. `npm run build` : OK (seuls les avertissements Auth0 `dpopUtils` habituels).
- `npm run test:flow` (existant) : tout vert.
- `npm run simulate:trip` sur `next dev -p 3300` (base PGlite neuve, **sans** `SENDGRID_API_KEY`) : **34/34 OK**.
  - Scénario 1, l'admin avec un véhicule de test à son nom :
    - campagne de test créée par le vrai formulaire du back-office ;
    - trajet avec **2 arrêts**, **coupure de 10 min** (600 s de suivi interrompu, 2,96 km estimés = vol d'oiseau × 1,3, à part) et **rechargement en plein trajet** (état en arrêt, 2 arrêts et tracé retrouvés depuis le serveur) ;
    - km mesurés du trajet = calcul du navigateur (10,97 km), km du jour 0 → 11,0 ;
    - temps de conduite sans arrêts ni coupure, temps d'arrêt exact ;
    - objectif « Rouler 5 km » atteint ;
    - vue marque avec bandeau lecture seule, mention test, tracé et « Suivi interrompu » ; refusée à un prestataire.
  - Scénario 2, Karim (prestataire démo, V001) :
    - sécurité : 401 sans session, 403 pour un compte marque, **IDOR 404** (start, points et end sur le véhicule ou le trajet d'un autre), 403 pour une autre origine, 415 hors JSON ;
    - campagne de test sur V001 depuis la fiche véhicule ;
    - point Traccar envoyé en même temps : ignoré (pas de double comptage) ;
    - km du jour 172,0 → 174,7 ;
    - objectif test atteint ;
    - espace prestataire sans « Suivi actif ».
  - E-mails dans les logs (dry-run, aucun envoi réel) : `[Test] Objectif atteint : Rouler 5 km → demo-admin@…` et `→ demo-prestataire@…`.
- Pages en 200 : `/admin`, `/admin/campagnes/<test>`, `/admin/versements`, `/admin/vehicules`, `/marque`, `/marque/rapport`, `/conduite`, `/prestataire`, `/conduite/installer`, `/vehicules`, `/manifest.webmanifest`. En-têtes `sw.js` et Permissions-Policy vérifiés.
- **Pas testé** : le GPS sur un vrai iPhone (Wake Lock, visibilitychange, invite de localisation, rendu à 375 px), à faire par le fondateur (mode d'emploi ci-dessous). `cloudflared` n'est pas installé sur ce poste : commande documentée, pas installée.
- Serveurs arrêtés (port 3300 libre). Le `.env.local` copié au début ne contenait pas de clé SendGrid. Il n'a pas été recopié et il n'est pas commité.

## À vérifier en priorité par qa
1. **Route `/api/conduite`**
   - Rôle : prestataire (ses véhicules réels) ou admin (seulement les véhicules `is_test` et ses propres trajets).
   - Contrôles : `tripForUser` répond 404 identique pour un trajet inexistant ou appartenant à un autre compte, contrôle d'origine, JSON obligatoire, 200 ko et 500 points maximum.
   - Limite de débit **en mémoire** (90 requêtes/min par compte, une seule instance App Platform).
   - Horodatages acceptés jusqu'à 5 min en arrière pour Démarrer (2 h avant la relecture qa), et bornés pour Arrêt et Terminer.
2. **IDOR** : `driverVehicles` / `tripForUser` / `startTrip`. Un admin ne peut ni conduire un véhicule réel ni toucher au trajet d'un autre compte.
3. **Données de test exclues des finances** : `admin/page.tsx` (revenu, marge), `payouts.ts`, page campagne. La galerie publique exclut les `vehicles.is_test`. `deleteTestCampaign` n'efface que des données de véhicules `is_test` (refus explicite sinon).
4. Concordance des km : `ingestPositions` (refactor + `segmentStart`) ne doit pas changer le comportement pour Traccar et les boîtiers (aucun `segmentStart` envoyé par ces routes).
5. `Permissions-Policy` passée à `geolocation=(self)`.
6. Ce qui reste en dev seulement : origines `*.trycloudflare.com` (`isDev` dans `next.config.ts`).

## Corrections qa (relecture `2026-11-11-suivi-gps-web-qa.md`, verdict « À corriger »)
Aucune modification de schéma : la migration reste `0005_suivi_trajets` (inchangée).

- **B1 — l'admin ne touche jamais un véhicule réel.**
  - `driverVehicles` : un admin ne voit que les véhicules `is_test`, un prestataire jamais un véhicule `is_test`.
  - Un véhicule réel ne roule que pour ses vraies campagnes, un véhicule de test que pour ses campagnes de test. `v.campaigns[0]` est donc toujours la bonne campagne.
  - `tripForUser` : l'admin n'accède qu'à **ses propres trajets** (`trip.userId`). `GET /api/conduite` et l'historique de l'admin aussi.
  - Nouvelle action admin **« Créer mon véhicule de test »** (`createMyTestVehicle`, véhicule `is_test` nommé « Véhicule test — <nom> », e-mail de l'admin en propriétaire affiché).
  - `createTestCampaign` refuse côté serveur tout véhicule non `is_test`, ou ayant eu une vraie campagne ou une offre.
  - Le formulaire « Campagne de test » de la fiche véhicule n'apparaît que pour un véhicule de test. `adminProposeVehicle` refuse de mélanger test et vrai.
- **B2 — suppression limitée aux données de test.**
  - `deleteTestCampaign` refuse explicitement toute suppression si un véhicule lié n'est pas `is_test`.
  - Pour le véhicule de test, elle n'efface que les trajets de **cette** campagne, ainsi que les positions et km depuis sa création jusqu'à la campagne de test suivante du même véhicule.
  - Le véhicule de test est gardé, avec une action séparée « Supprimer ce véhicule de test » (refusée si campagne active ou vraie campagne).
- **M1 — un objectif ne compte que les km de sa campagne.**
  - `ingestPositions` n'enregistre plus de positions pendant `en-preparation`, seulement en campagne **active** : rien avant le démarrage effectif, le jour même compris.
  - `updateKmObjectives` compte depuis `max(début de période, campaign.startDate)`. `startDate` est le jour du passage en `active`, posé par `startCampaign`.
  - Le tableau de bord et le rapport marque (`getCampaignView`) ne prennent que les jours de la campagne. Le suivi interrompu y est compté par campagne (`trips.campaignId`), plus par véhicule.
  - **Une seule vraie campagne active par véhicule** : refus à la proposition (`adminProposeVehicle`, périodes qui se chevauchent) et au démarrage (`startCampaign`, véhicule encore actif ailleurs). Ce n'était imposé nulle part.
- **M2 — chrono lisible à 375 px.** Valeurs en `text-[clamp(20px,6vw,30px)]`, chiffres tabulaires, sans retour à la ligne, colonnes `min-w-0`. Le chrono s'affiche « 4:05 » sous une heure et « 1 h 05 » au-delà (`formatChrono`).
- **m1.** Démarrer antidaté de **5 min** au plus (contre 2 h avant), points d'avant le début du trajet refusés. Une vitesse implicite de plus de 200 km/h entre deux points fait rejeter le point.
- **m2.** Horloge du téléphone en avance :
  - écran chauffeur : tout le lot est recalé sur l'heure du serveur, écarts conservés ;
  - toutes sources : `ingestPositions` ramène un point futur à « maintenant ».
  Un point futur ne bloque plus les suivants (écran et Traccar).
- **m3.** Positions Traccar d'avant Démarrer ignorées : gardé et documenté (code et limites connues).
- **m4.** **Un seul trajet ouvert par compte** : verrou `pg_advisory_xact_lock` par compte dans la transaction de Démarrer (Postgres et PGlite), en plus de l'index unique par véhicule.
- **m5.**
  - Un seul rappel d'inactivité par véhicule (dédoublonné, réservation sur tous ses liens).
  - Plus de minutes de test dans le rapport d'une vraie campagne.
  - Plus de campagne de test sur un véhicule réel, donc plus de positions Traccar gardées « pour le test ».
  - Service worker servi par `src/app/sw.js/route.ts`, nom de cache `adsauto-coquille-<build>` (`ADSAUTO_BUILD_ID` dans `next.config.ts`). `public/sw.js` est supprimé.

**Vérifications après correction** (`next dev -p 3300`, PGlite neuve, sans `SENDGRID_API_KEY`) :
- `npm run typecheck` OK · `npm run build` OK (`/sw.js` généré au build) · `npm run test:flow` tout vert.
- `npm run simulate:trip` : **49/49 OK** (~14 min en temps réel).
  - Scénario fondateur : « Créer mon véhicule de test », refus sur V001, un seul trajet pour deux Démarrer simultanés, 2 arrêts, coupure de 10 min (600 s, 5,12 km estimés à part), rechargement.
  - Trajet : 5,03 km mesurés = calcul du navigateur, conduite 466 s exacte, objectif test atteint, vue marque avec le tracé.
  - Scénario Karim : sécurité, IDOR admin/prestataire, antidatage borné, point à 2 h refusé, vitesse impossible rejetée, point futur recalé puis point suivant accepté, Traccar ignoré, km du jour 172,0 → 174,3.
  - Nettoyage : km de test effacés, km de Karim intacts, véhicules de test supprimés.
- **Scripts d'attaque qa rejoués** :
  - `attack.mjs admin-real` : « V001 absent pour admin ».
  - `admin-end-karim` : points et fin du trajet de Karim par l'admin → **404 / 404**.
  - `race` : 1 trajet pour 6 Démarrer.
  - `time` :
    - Démarrer en 2000 → ramené à 5 min (ou après la dernière position du véhicule) ;
    - point à +4,5 min → stocké à « maintenant » (`lastPointAt` plus jamais dans le futur) ;
    - le point suivant du script est refusé **pour vitesse impossible** (1,1 km en moins d'une seconde), pas pour blocage. La simulation vérifie le cas réaliste : point futur puis point suivant au même endroit, les deux sont stockés.
  - `backdate` (Karim) : **0 km** (contre 247 km avant).
  - `backdate2.mjs` ne peut plus s'exécuter (« nouveau véhicule » n'existe plus dans le formulaire). Variante `backdate3.mjs` sur « Créer mon véhicule de test » : début retenu à maintenant − 5 min, **1,0 km** au lieu de 247.
  - `delete.mjs` : aucune campagne de test ne peut exister sur V001, le script s'arrête. Les km de V001 restent intacts (174,3 / 420,3). *Attention : ce script termine d'abord la vraie campagne Brasserie Nova (action admin autorisée).*
  - `ux375.mjs` (lancé via `ux375b.mjs`, qui ouvre un onglet neuf : sous Windows, Chrome restait sur `about:blank`) :
    - à 375 px, « 10:05:09 », « 1 234,5 » et « Atteint » tiennent dans leur colonne (`scrollWidth = clientWidth = 91`) ;
    - aucun défilement horizontal, boutons ≥ 48 px ;
    - captures dans `…\scratchpad\ux-fix\`.
- E-mails en dry-run seulement : `[Test] Objectif atteint : Rouler 5 km → demo-admin@…`.
- Serveur 3300 et Chrome 9333 arrêtés.

## Limites connues
- Une page web n'a **pas de GPS écran verrouillé ou en arrière-plan** (iOS). L'écran est gardé allumé (Wake Lock, iOS 16.4+, repli silencieux) et chaque coupure est signalée et estimée à part. Option : Traccar Client en arrière-plan.
- Le suivi reprend sur un appui après réouverture de l'app : relancer le GPS sans geste de l'utilisateur n'est pas fiable sur iOS.
- Les km estimés sont un vol d'oiseau × 1,3, sans routage, donc plutôt prudents.
- Comme avec Traccar, un téléphone peut envoyer de fausses positions : le contrôle anti-fraude n'est pas traité.
- Rare : des points Traccar reçus pendant un « Arrêt » comptent dans le km du jour mais pas dans le trajet.
- Positions Traccar mémorisées hors réseau **avant** Démarrer puis envoyées pendant le trajet : ignorées (le trajet ne compte que ce qui suit son début). Documenté dans `ingestDevicePositions`.
- Jour où une vraie campagne se termine et une autre démarre sur le même véhicule : les km de ce jour-là comptent pour les deux (cas rare, la garde « une seule vraie campagne active » l'empêche le reste du temps).
- Le seuil « véhicule silencieux » (2 jours ouvrés) ne tient pas compte des jours fériés.

## En attente de validation humaine
- Fusion sur `main` (après qa) et **migration en production** (`0005_suivi_trajets` à renuméroter avec la branche `preinscription`).
- Aucun changement DigitalOcean nécessaire. `SENDGRID_API_KEY` sera configurée par le fondateur. Les e-mails de test partiront alors réellement à l'adresse admin, avec « [Test] » dans l'objet.

## Demandes à dev / ads / social
- qa : relecture (points ci-dessus) et test sur un vrai iPhone à 375 px.
- Plus tard (dev) : limite de débit partagée si plusieurs instances, jours fériés belges dans le seuil d'inactivité, traduction NL de l'écran chauffeur.

## Mode d'emploi pour le fondateur

### A. En local, sur votre iPhone (mode démo) — mis à jour après la relecture qa
1. Dans `C:\youssef\AdsAuto-suivi` : `npm install` (déjà fait), puis **terminal 1** : `npm run dev -- -p 3300`.
2. Une seule fois, installez le tunnel : `winget install --id Cloudflare.cloudflared`, puis rouvrez le terminal.
3. **Terminal 2** : `npm run tunnel`. Notez l'adresse `https://….trycloudflare.com` affichée. Elle change à chaque lancement.
4. Sur l'iPhone, dans **Safari** : `https://….trycloudflare.com/connexion` → « Entrer comme Ads Auto (admin, démo) » → **Campagnes** → section « Campagne de test » :
   1. **Créer mon véhicule de test** (un véhicule à votre nom, invisible du public) ;
   2. choisissez-le, objectif 5 km → **Créer la campagne de test**.
   Une campagne de test ne se crée **jamais** sur le véhicule d'un propriétaire (V001 de Karim, par exemple) : le serveur refuse.
5. Toujours sur l'iPhone, avec ce compte admin : ouvrez `/conduite`. (Pour voir l'écran d'un propriétaire, « Entrer comme prestataire (démo) » : Karim roule pour sa vraie campagne Brasserie Nova.)
6. Le guide s'ouvre (3 écrans) : **Autoriser** la localisation, puis Partager → **Sur l'écran d'accueil**, puis téléphone sur support.
7. Ouvrez Ads Auto depuis l'écran d'accueil, puis appuyez sur **Démarrer** et roulez. Utilisez **Arrêt** pour une pause, puis **Reprendre**. À la fin, **Terminer** puis « Oui, terminer » : le récapitulatif affiche les km, la conduite, les arrêts et le tracé.
8. Après 5 km, « Objectif du jour » passe à **Atteint**. Dans le terminal 1 : `[email:dry-run] [Test] Objectif atteint : Rouler 5 km`.
9. Retour au back-office : Campagnes → la campagne de test → **Voir comme la marque** pour voir la carte avec le tracé, les km et les objectifs. « Voir le dernier rapport » montre le rapport de la semaine en cours.
10. À la fin, sur la page de la campagne : **Supprimer la campagne de test** (trajets, positions et km de test effacés). Votre véhicule de test reste disponible pour un prochain essai ; « Supprimer ce véhicule de test » dans Campagnes s'il ne sert plus.

Sans téléphone : `npm run simulate:trip` (serveur lancé sur 3300, sans clé SendGrid ; ~14 min en temps réel, `SIM_GAP_MIN=4` pour raccourcir).

### B. En production (après fusion et migration validées)
1. Connectez-vous avec votre compte (admin) → Campagnes → « Campagne de test » → **Créer mon véhicule de test**, puis **Créer la campagne de test** sur ce véhicule.
2. Sur l'iPhone, ouvrez `https://adsauto.be/conduite` avec le même compte, puis ajoutez l'app à l'écran d'accueil (aide : `/conduite/installer`).
3. Roulez avec votre voiture comme en A.7. Les e-mails « [Test] … » arrivent à votre adresse admin.
4. Ouvrez **Voir comme la marque** depuis la campagne, puis **Supprimer la campagne de test** après l'essai (seules les données de votre véhicule de test sont effacées).

## Pour le marketing
**Prestataires** : « Votre téléphone suffit. Ouvrez Ads Auto, appuyez sur Démarrer, roulez. » Pas d'app à télécharger depuis un store, pas de boîtier à installer. Le GPS ne tourne que pendant les trajets que vous démarrez, jamais le reste du temps (argument vie privée). Vos km et votre objectif du jour sont visibles en direct, avec l'historique de la semaine. Un bouton **Arrêt** sert pour les livraisons et les pauses.

**Marques** : seuls les **km mesurés par GPS** apparaissent dans le tableau de bord et le rapport du lundi. Si le suivi s'est interrompu, c'est écrit (« suivi interrompu 10 min ») et ces km ne sont pas comptés : de la preuve, pas d'estimation gonflée. C'est la promesse « chaque kilomètre prouvé ».

**À montrer** (après un vrai trajet du fondateur, chiffres réels uniquement) :
- captures de l'écran `/conduite` sur iPhone : bouton Démarrer, puis en trajet (3 chiffres et carte), puis le récapitulatif « Trajet terminé » ;
- capture de « Voir comme la marque » avec le tracé du trajet ;
- l'e-mail « Objectif atteint » reçu.

Les chiffres de la simulation (10,97 km, etc.) sont des **exemples** et ne doivent pas être publiés comme réels. La campagne de test porte la mention « Test » : ne pas la montrer comme un client.
