---
mission: lancement · tâche #13 suivi-gps-web
agent: dev
date: 2026-11-11
statut: à relire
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
   - Rôle : prestataire (ses véhicules) ou admin (seulement les véhicules d'une campagne de test **active**).
   - Contrôles : `tripForUser` répond 404 identique pour un trajet inexistant ou appartenant à un autre compte, contrôle d'origine, JSON obligatoire, 200 ko et 500 points maximum.
   - Limite de débit **en mémoire** (90 requêtes/min par compte, une seule instance App Platform).
   - Horodatages acceptés jusqu'à 2 h en arrière pour Démarrer, et bornés pour Arrêt et Terminer.
2. **IDOR** : `driverVehicles` / `tripForUser` / `startTrip`. Un admin ne peut pas injecter de positions dans la campagne réelle d'un propriétaire.
3. **Données de test exclues des finances** : `admin/page.tsx` (revenu, marge), `payouts.ts`, page campagne. La galerie publique exclut les `vehicles.is_test`. `deleteTestCampaign` efface les trajets, positions et stats du jour liés au test seulement si le véhicule n'est dans aucune vraie campagne.
4. Concordance des km : `ingestPositions` (refactor + `segmentStart`) ne doit pas changer le comportement pour Traccar et les boîtiers (aucun `segmentStart` envoyé par ces routes).
5. `Permissions-Policy` passée à `geolocation=(self)`.
6. Ce qui reste en dev seulement : origines `*.trycloudflare.com` (`isDev` dans `next.config.ts`).

## Limites connues
- Une page web n'a **pas de GPS écran verrouillé ou en arrière-plan** (iOS). L'écran est gardé allumé (Wake Lock, iOS 16.4+, repli silencieux) et chaque coupure est signalée et estimée à part. Option : Traccar Client en arrière-plan.
- Le suivi reprend sur un appui après réouverture de l'app : relancer le GPS sans geste de l'utilisateur n'est pas fiable sur iOS.
- Les km estimés sont un vol d'oiseau × 1,3, sans routage, donc plutôt prudents.
- Comme avec Traccar, un téléphone peut envoyer de fausses positions : le contrôle anti-fraude n'est pas traité.
- Rare : des points Traccar reçus pendant un « Arrêt » comptent dans le km du jour mais pas dans le trajet.
- Un véhicule réel avec une campagne de test : l'e-mail du matin du propriétaire montre la vraie campagne. L'objectif test s'affiche dans l'écran de conduite.
- Le seuil « véhicule silencieux » (2 jours ouvrés) ne tient pas compte des jours fériés.

## En attente de validation humaine
- Fusion sur `main` (après qa) et **migration en production** (`0005_suivi_trajets` à renuméroter avec la branche `preinscription`).
- Aucun changement DigitalOcean nécessaire. `SENDGRID_API_KEY` sera configurée par le fondateur. Les e-mails de test partiront alors réellement à l'adresse admin, avec « [Test] » dans l'objet.

## Demandes à dev / ads / social
- qa : relecture (points ci-dessus) et test sur un vrai iPhone à 375 px.
- Plus tard (dev) : limite de débit partagée si plusieurs instances, jours fériés belges dans le seuil d'inactivité, traduction NL de l'écran chauffeur.

## Mode d'emploi pour le fondateur

### A. En local, sur votre iPhone (mode démo)
1. Dans `C:\youssef\AdsAuto-suivi` : `npm install` (déjà fait), puis **terminal 1** : `npm run dev -- -p 3300`.
2. Une seule fois, installez le tunnel : `winget install --id Cloudflare.cloudflared`, puis rouvrez le terminal.
3. **Terminal 2** : `npm run tunnel`. Notez l'adresse `https://….trycloudflare.com` affichée. Elle change à chaque lancement.
4. Sur l'ordinateur, ouvrez `http://localhost:3300/connexion` → « Entrer comme Ads Auto (admin, démo) » → **Campagnes** → section « Campagne de test » → véhicule **V001 · Karim** (ou « Nouveau véhicule de test, à mon nom ») → objectif 5 km → **Créer la campagne de test**.
5. Sur l'iPhone, dans **Safari** : `https://….trycloudflare.com/connexion` → « Entrer comme prestataire (démo) » (ou admin si vous avez choisi le véhicule à votre nom) → `/conduite`.
6. Le guide s'ouvre (3 écrans) : **Autoriser** la localisation, puis Partager → **Sur l'écran d'accueil**, puis téléphone sur support.
7. Ouvrez Ads Auto depuis l'écran d'accueil, puis appuyez sur **Démarrer** et roulez. Utilisez **Arrêt** pour une pause, puis **Reprendre**. À la fin, **Terminer** puis « Oui, terminer » : le récapitulatif affiche les km, la conduite, les arrêts et le tracé.
8. Après 5 km, « Objectif du jour » passe à **Atteint**. Dans le terminal 1 : `[email:dry-run] [Test] Objectif atteint : Rouler 5 km`.
9. Retour au back-office : Campagnes → la campagne de test → **Voir comme la marque** pour voir la carte avec le tracé, les km et les objectifs. « Voir le dernier rapport » montre le rapport de la semaine en cours.
10. À la fin, sur la page de la campagne, utilisez **Terminer la campagne** puis **Supprimer la campagne de test**.

Sans téléphone : `npm run simulate:trip` (serveur lancé sur 3300, sans clé SendGrid).

### B. En production (après fusion et migration validées)
1. Connectez-vous avec votre compte (admin) → Campagnes → « Campagne de test » → **Nouveau véhicule de test, à mon nom** → Créer.
2. Sur l'iPhone, ouvrez `https://adsauto.be/conduite` avec le même compte, puis ajoutez l'app à l'écran d'accueil (aide : `/conduite/installer`).
3. Roulez comme en A.7. Les e-mails « [Test] … » arrivent à votre adresse admin.
4. Ouvrez **Voir comme la marque** depuis la campagne, puis supprimez-la après le test (elle efface aussi le véhicule de test, ses trajets et ses positions).

## Pour le marketing
**Prestataires** : « Votre téléphone suffit. Ouvrez Ads Auto, appuyez sur Démarrer, roulez. » Pas d'app à télécharger depuis un store, pas de boîtier à installer. Le GPS ne tourne que pendant les trajets que vous démarrez, jamais le reste du temps (argument vie privée). Vos km et votre objectif du jour sont visibles en direct, avec l'historique de la semaine. Un bouton **Arrêt** sert pour les livraisons et les pauses.

**Marques** : seuls les **km mesurés par GPS** apparaissent dans le tableau de bord et le rapport du lundi. Si le suivi s'est interrompu, c'est écrit (« suivi interrompu 10 min ») et ces km ne sont pas comptés : de la preuve, pas d'estimation gonflée. C'est la promesse « chaque kilomètre prouvé ».

**À montrer** (après un vrai trajet du fondateur, chiffres réels uniquement) :
- captures de l'écran `/conduite` sur iPhone : bouton Démarrer, puis en trajet (3 chiffres et carte), puis le récapitulatif « Trajet terminé » ;
- capture de « Voir comme la marque » avec le tracé du trajet ;
- l'e-mail « Objectif atteint » reçu.

Les chiffres de la simulation (10,97 km, etc.) sont des **exemples** et ne doivent pas être publiés comme réels. La campagne de test porte la mention « Test » : ne pas la montrer comme un client.
