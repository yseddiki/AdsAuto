---
mission: lancement
agent: qa
date: 2026-11-11
statut: à valider (humain)
pour: orchestrateur, humain (fondateur), dev
---

**Verdict : pas prêt.** Le code compile et les parcours publics tiennent, mais le site n'est pas en ligne. Sans Auth0 ni SendGrid, un prospect ne peut ni s'inscrire, ni être prévenu, ni prévenir l'équipe. Les pages légales de production afficheraient « [ADRESSE DU SIÈGE] » même une fois les variables renseignées, à cause d'un bug de build.

Ce qui compte pour la suite : quand les cinq prérequis humains sont faits et les trois corrections de code passées, on peut passer à « prêt sous conditions » pour l'envoi des e-mails. Il n'y a pas de gros chantier de code.

Dans ce document, « bloquant » veut dire « à régler avant d'envoyer des e-mails de prospection qui pointent vers le site ». Les points marqués **(avant le 1er contrat)** ne gênent pas la collecte de prospects. Ils deviennent bloquants au premier contrat signé.

## Résumé
- `npm run typecheck` et `npm run build` passent sans erreur. L'app tourne en production sans démo (PGlite de test, port 3200). `/devis` enregistre bien la demande et crée le prospect.
- Côté propriétaires, tout dépend d'Auth0 : sans lui, le bouton « Inscrire mon véhicule » finit sur « La connexion n'est pas encore configurée ». Le suivi par Traccar Client fonctionne techniquement, mais personne n'est prévenu quand un véhicule en campagne n'envoie plus rien. Sur iPhone, le suivi en arrière-plan n'est pas garanti.
- Le bug du build : les pages légales sont générées à la compilation, alors que `COMPANY_*` et `HOSTING_LOCATION` ne sont fournies qu'à l'exécution sur DigitalOcean. Elles garderont donc les crochets, et la mention « Amsterdam » au lieu de Londres.

## Bloquant (humain)
1. **Le site n'est pas en ligne.** adsauto.be n'a ni A ni CNAME (vérifié aujourd'hui : uniquement SOA, NS, MX Infomaniak et un SPF). `www.adsauto.be` n'existe pas. L'état de l'app DigitalOcean est inconnu (`doctl` absent). À faire : vérifier que l'app `adsauto-frontend` est déployée, puis ajouter les domaines (décommenter `domains:` dans `.do/app.yaml:138-142`) et les enregistrements chez Infomaniak (INFRA.md §3). Enfin, contrôler que `https://adsauto.be/api/health` répond `{"ok":true,"db":"postgres","demo":false,"auth0":true,"email":true}`.
2. **Auth0 n'est pas configuré.** Sans lui, `/connexion` affiche en rouge « La connexion n'est pas encore configurée. » (`src/app/connexion/page.tsx:53`). Tous les boutons d'action y mènent :
   - « Inscrire mon véhicule » de `/proprietaires` (`src/app/proprietaires/page.tsx:16`) ;
   - « Commander Essentiel / Pro » de l'accueil (`/commander`) ;
   - « Espace marque ».

   À faire : créer l'application Auth0, renseigner les quatre clés `AUTH0_*` en secrets DigitalOcean, et déclarer les URL de callback et de logout pour adsauto.be **et** pour l'URL `*.ondigitalocean.app`. Dans Auth0, régler aussi la langue par défaut sur le français (la page de connexion est en anglais sinon) et y mettre le logo. La pré-inscription sans compte (tâche #9) contourne ce point pour les propriétaires uniquement.
3. **SendGrid n'est pas configuré et le domaine n'est pas authentifié.** Les DNS n'ont aucun `s1._domainkey`, aucun `em.` et aucun `_dmarc`. Sans `SENDGRID_API_KEY`, les e-mails ne partent pas, ils sont seulement écrits dans les logs. Je l'ai constaté : `[email:dry-run] Devis : QA Test SRL … → contact@adsauto.be`. Conséquences :
   - le fondateur **n'apprend pas** qu'une demande de devis est arrivée ;
   - il ne la voit que dans `/admin`, qui exige Auth0 ;
   - le prospect lit « Vous recevez une confirmation par e-mail » (`src/app/devis/quote-form.tsx:91`) et ne reçoit rien.

   À faire : clé API, Sender Authentication du domaine (CNAME chez Infomaniak) et un enregistrement DMARC (`v=DMARC1; p=none; rua=…` au départ).
4. **Informations légales de la société absentes.** Il manque le numéro BCE/TVA et l'adresse du siège. La forme juridique n'est réellement affichée nulle part (voir le bug de code n° 1). Avant de renseigner `COMPANY_ADDRESS` et `COMPANY_VAT` (`.do/app.yaml:126`), confirmer que la SRL existe bien, avec un numéro BCE. L'article XII.6 du CDE impose ces mentions sur le site.
5. **Boîte contact@adsauto.be à vérifier.** Le MX Infomaniak existe, mais il faut s'assurer que cette boîte reçoit vraiment le courrier et qu'elle est lue. Elle sert à trois choses :
   - adresse de contact affichée partout ;
   - `ADSMOVE_SALES_EMAIL` et `ADSMOVE_OPS_EMAIL` ;
   - `ADMIN_EMAILS` (`.do/app.yaml:86`), alors que le rôle admin exige une adresse **vérifiée** dans Auth0. Sans boîte qui fonctionne, il n'y a pas d'admin et donc pas de `/admin`.

## Bloquant (code)
1. **Les pages légales gardent les crochets en production.** `/mentions-legales`, `/conditions-generales` et `/confidentialite` sont générées statiquement au build (marquées ○ dans la sortie du build). Elles lisent `COMPANY.*` et `HOSTING_LOCATION` (`src/lib/config.ts:39,44-46`), mais ces variables sont en `scope: RUN_TIME` dans `.do/app.yaml:114-131` : le build ne les voit pas.
   - **Preuve** : j'ai relancé le serveur avec `COMPANY_ADDRESS`, `COMPANY_VAT` et `HOSTING_LOCATION` renseignées. `/mentions-legales` affichait toujours « Siège social [ADRESSE DU SIÈGE] · [NUMÉRO D'ENTREPRISE / TVA] » et « Localisation des serveurs Amsterdam, Pays-Bas (Union européenne) ».
   - **En production**, cela donne une forme juridique, une adresse et un numéro BCE manquants. La politique de confidentialité indiquerait Amsterdam alors que l'app est à Londres (`region: lon`), ce qui est faux au regard du RGPD.
   - Fichiers : `src/app/mentions-legales/page.tsx:27-31,59` ; `src/app/conditions-generales/page.tsx:24-25` ; `src/app/confidentialite/page.tsx:19,32-37`.
   - **Correction** : ajouter `export const dynamic = "force-dynamic"` (ou `revalidate`) sur ces trois pages, **ou** passer `COMPANY_*` et `HOSTING_LOCATION` en `RUN_AND_BUILD_TIME` dans `.do/app.yaml`. Le contrat PDF n'est pas touché : sa route est dynamique.
2. **L'accueil affiche « Voir les 0 véhicules »** quand la base est vide (`src/app/page.tsx:59-61,236`). La section « Des véhicules prêts à porter votre marque » n'a alors aucune carte, et `/vehicules` affiche « camionnettes 0 · camions 0 · villes 0 ». C'est la première chose que verra une marque arrivée par e-mail.
   - **Correction** : sous un seuil (ou à zéro), masquer le compteur et la galerie et renvoyer vers `/devis`.
3. **`/devis` promet un « Boîtier GPS sur chaque véhicule »** (`src/app/devis/quote-form.tsx:36`). Cela contredit la formule Essentiel (suivi par l'application du téléphone), et le boîtier n'existe pas encore : aucun serveur Traccar ni aucun boîtier n'est en place.
   - **Correction** : écrire « Suivi GPS de chaque véhicule (application ou boîtier) ».

## Non bloquant
**Parcours du propriétaire (lecture du code) : peut-il vraiment « démarrer son suivi chaque jour » ?**

En partie. L'enchaînement existe :
- choix du rôle (`src/app/actions.ts:65-84`) ;
- ajout du véhicule avec jusqu'à 4 photos (`src/app/api/vehicules/route.ts`) ;
- envoi des documents (`src/app/prestataire/documents-section.tsx`) ;
- « Activer le suivi par téléphone », qui génère un identifiant `am-…` (`src/app/actions.ts:114-128`) ;
- réglages de Traccar Client affichés à l'écran (`src/app/prestataire/page.tsx:193-205`) ;
- réception des positions par `/api/traccar/osmand`, qui accepte les deux formats (paramètres et JSON v9).

Il manque ceci :
- **iPhone :** Traccar Client doit avoir la localisation « Toujours » et l'actualisation en arrière-plan. iOS suspend le suivi si l'utilisateur ferme l'app (balayage) ou en mode économie d'énergie. Sur Android, l'optimisation de batterie (Samsung, Xiaomi) arrête le service. Rien dans l'espace ni dans les e-mails ne l'explique.
  - La PWA prévue (tâche #13) aura le même problème : sur iOS, le GPS web s'arrête dès que l'écran se verrouille ou que l'app passe en arrière-plan.
- **Aucune alerte quand un véhicule en campagne se tait.** L'e-mail du matin ne contient pas de rappel « lancez Traccar », et il n'est envoyé que s'il y a des objectifs (`src/app/api/cron/daily-objectives/route.ts:17-19`). Rien n'existe non plus pour « aucune position depuis X h » : pas d'e-mail au propriétaire, pas de ligne dans « Aujourd'hui » de l'admin (`src/lib/sales.ts` n'a aucune règle GPS).
  - Conséquence : on découvre la perte de kilomètres dans le rapport du lundi, devant la marque.
- **Avant la campagne, le statut est trompeur.** Les positions sont ignorées, mais `gpsOnline` passe à `true` (`src/lib/gps.ts:55-58`). L'espace affiche alors « ● Suivi actif » avec « Aujourd'hui : 0 km » (`src/app/prestataire/page.tsx:202-203`), sans expliquer que les km ne comptent qu'à partir du flocage.
- **Fraude possible sur la formule Essentiel.** L'identifiant `am-…` est le seul secret (`src/app/api/traccar/osmand/route.ts:33-43`). Le propriétaire le connaît et peut donc envoyer de fausses positions. Le seul garde-fou est la limite de 150 km/h. Par ailleurs, le téléphone suit la personne et non le véhicule : il compte aussi ses trajets privés hors de la camionnette, ce qui pose une question de proportionnalité au regard du RGPD.
- **Photos HEIF/HEIC refusées** sur certains Android (`src/app/prestataire/add-vehicle-form.tsx:72`, `src/lib/documents.ts:62-75`). iOS convertit en JPEG, donc l'iPhone n'est pas concerné.
- **Aucun IBAN n'est collecté** (aucune occurrence dans `src/`), alors que les versements sont promis « par virement chaque mois ». **(avant le 1er contrat)**
- Le message d'erreur sur le consentement parle de « boîtier GPS » même pour le suivi par téléphone (`src/app/api/vehicules/route.ts:66`).

**Autres points du site**
- **Simulateur `/proprietaires` :** « Demande des marques à Bruxelles : Très forte × 1,10 » est présenté comme une demande observée (`src/app/proprietaires/earnings.ts:9,28-35`, `earnings-simulator.tsx:115`). Il n'y a aucune donnée derrière, puisque Ads Auto n'a pas encore de client. La base de 60 € et le tarif au km ne sont validés nulle part : `team/finance/modele.md` est vide.
  - Correction proposée : retirer le libellé de demande, ou le marquer « hypothèse ». Faire valider la grille par `finance`.
- **`/api/devis` n'a pas de limite de débit.** Le seul filtre est un pot de miel (`src/app/api/devis/route.ts:16-21`). Une fois SendGrid actif, un robot peut faire envoyer « Merci <nom> » par adsauto.be à n'importe quelle adresse et remplir le CRM.
  - Correction : limite par IP, ou Turnstile.
- **E-mail de confirmation de devis sans `replyTo`** (`src/lib/email/templates.ts:220`) : le prospect qui répond écrit à `no-reply@adsauto.be`. Il faut mettre `replyTo: ADSMOVE_SALES_EMAIL`.
- **« Réponse sous 24 h »** est promis à 5 endroits (accueil, `/devis`, e-mail, 404). C'est un engagement que le fondateur doit pouvoir tenir.
- **Paiement par virement sans prévenir l'équipe.** Sans Stripe, « Recevoir la facture » promet une facture par e-mail (`src/app/commandes/actions.ts:44`, `src/app/commandes/[id]/page.tsx:81`), mais personne n'est notifié. La campagne apparaît seulement « à payer » dans `/admin`. **(avant le 1er contrat)**
- **Purge GPS (13 mois) et purge des pièces d'identité (30 jours) :** elles sont codées (`src/lib/gps.ts:220`, `src/lib/documents.ts:332`), mais ne tournent que si GitHub Actions appelle `/api/cron/daily-objectives`. Il faut pour cela la variable `APP_URL` et le secret `CRON_SECRET` dans GitHub, et `CRON_SECRET` sur DigitalOcean.
  - L'appel n'agit qu'à 7 h pile, heure de Bruxelles (`src/lib/cron-auth.ts:28-32`). Un cron GitHub retardé de plus d'une heure saute le jour entier.
  - La purge et l'envoi d'e-mails sont dans le même appel. À vérifier une fois en production, avec le lancement manuel (Run workflow).
- **Base App Platform « dev »** (`.do/app.yaml:21-23`, `production: false`) : pas de sauvegardes. Prendre un cluster géré. **(avant le 1er contrat)**
- **Hébergement à Londres (hors UE)** : c'est légal grâce à la décision d'adéquation, mais INFRA et `.env.example` parlent d'ams3, `.do/app.yaml` de lon. Choisir l'un des deux et aligner `HOSTING_LOCATION`.
- **Domaine :** `NEXT_PUBLIC_SITE_URL` est figé au build (sitemap, robots, « Le site … est édité par »). Il faut redéployer une fois le domaine actif, et rediriger `www` vers l'apex.
- **Stripe live** non configuré : le repli virement fonctionne. Il faudra le taux de TVA 21 % et le webhook (INFRA §5). **(avant le 1er contrat)**
- **Relecture juridique** des CGV, de la politique de confidentialité et des modèles de contrat (`src/lib/contract-pdf.ts`). La signature électronique simple est acceptable entre professionnels. Le statut fiscal et social d'un propriétaire « particulier » est à valider. **(avant le 1er contrat)**
- **Pro GPS à 349 €** est vendu alors que le serveur Traccar (Droplet) et les boîtiers Teltonika ne sont pas en place (INFRA §8). Soit on les installe, soit on retire Pro des e-mails. **(avant le 1er contrat Pro)**
- **Données de démo :** avec `NEXT_PUBLIC_DEMO_MODE=false`, une base vide reste vide (vérifié : 0 véhicule, 0 utilisateur). Si la base de production a été remplie autrefois en mode démo, lancer `npm run db:purge-demo -- --confirm` **avant** d'y avoir de vraies données. Le script supprime aussi les marques sans compte propriétaire, donc à relire si des marques ont été créées depuis l'admin.
- **Cookies :** la politique affirme qu'il n'y a « aucun cookie de mesure d'audience ». Tout pixel Meta ou Google posé par `ads` exigera d'abord une bannière de consentement.
- `/api/health` publie quels services sont configurés (auth0, stripe, email). C'est une information mineure, à garder ou à protéger.

## Livrables
- Ce rapport : `team/handoffs/2026-11-11-lancement-qa.md`. Aucun fichier source modifié.

## Vérifications
- `npm run typecheck` : OK, aucune erreur.
- `npm run build` (`NEXT_PUBLIC_DEMO_MODE=false`) : OK, sortie complète. Seul un avertissement Edge Runtime sur `jose` et `@auth0/nextjs-auth0` apparaît (API Node dans le middleware), sans incidence. 13 pages statiques, dont les 3 pages légales.
- `next start` sur le port 3200, sans démo, avec PGlite dans le scratchpad :
  - `/api/health` → `{"ok":true,"db":"embedded","storage":"disk","demo":false,"auth0":false,"stripe":false,"email":false}` ;
  - pages en 200 : `/`, `/proprietaires`, `/devis`, `/connexion`, `/vehicules`, `/demo`, les 3 pages légales, `sitemap.xml`, `robots.txt` ;
  - redirections 307 vers `/connexion` : `/inscription`, `/espace`, `/prestataire`, `/marque`, `/admin`, `/commander` ;
  - 404 : `/apercu-emails/*`, les jetons `proposition` et `flocage` invalides, les fichiers inconnus ;
  - 401 : le PDF de contrat sans session, le cron sans secret, `/api/gps` sans clé ;
  - en-têtes de sécurité présents.
- **`/devis`** : un POST valide renvoie `{"ok":true}`. En base : une ligne dans `quote_requests`, un prospect (`source=devis`, `a-contacter`, relié à la demande) et l'activité « Demande de devis reçue depuis le site. ». Les e-mails sont en dry-run.
  - Validation : 422 avec un message par champ ; 400 si le JSON est invalide ; « Liège » est bien accepté en UTF-8.
- Auth0 avec des clés factices : `/connexion` affiche « Se connecter » et « Créer un compte » avec les bons `returnTo`. Le middleware lit bien les variables à l'exécution.
- Mode démo coupé : pas de bandeau, pas de connexion de démo, aucune donnée d'exemple en base. Les exemples de `/demo` et de l'accueil sont tous étiquetés « Exemple » ou « fictive ».
- DNS (aujourd'hui) : MX `mta-gw.infomaniak.ch` ; SPF `include:spf.infomaniak.ch -all` ; ni A, ni `www`, ni DKIM SendGrid, ni DMARC.
- Nettoyage : base PGlite de test supprimée, serveurs arrêtés (port 3200 libre). `.next/` contient maintenant un build sans démo : un `npm start` local tournerait sans démo, alors que `npm run dev` n'est pas touché.

## En attente de validation humaine
- Les points 1 à 5 de « Bloquant (humain) » : DNS et app DigitalOcean, Auth0, SendGrid et DNS e-mail, numéro BCE et adresse, boîte contact@.
- Choix de la région d'hébergement (Londres ou Amsterdam), passage à un cluster Postgres sauvegardé, maintien ou retrait de l'offre Pro GPS.

## Demandes à dev / ads / social
- **dev** (une seule PR) :
  - correction n° 1 : pages légales dynamiques, ou variables en `RUN_AND_BUILD_TIME` ;
  - correction n° 2 : accueil et `/vehicules` quand il n'y a aucun véhicule ;
  - correction n° 3 : promesse de boîtier sur `/devis` ;
  - `replyTo` sur la confirmation de devis ;
  - libellé « demande des marques » du simulateur.

  Ensuite :
  - alerte « véhicule en campagne sans position depuis 2 h en journée » (admin et e-mail au propriétaire) ;
  - texte « les km comptent à partir du flocage » ;
  - aide Traccar pour iPhone et Android (localisation « Toujours », pas de fermeture de l'app, batterie) ;
  - limite de débit sur `/api/devis`.
- **finance** : valider la grille propriétaire du simulateur (60 € + 0,015 €/km, plafonds) et les prix 249 € / 349 €, et remplir `team/finance/modele.md`.
- **deals** : n'envoyer aucun e-mail tant que les points humains 1 à 3 et la correction de code n° 1 ne sont pas faits. Pour les propriétaires, pointer vers la pré-inscription (tâche #9) plutôt que vers « Inscrire mon véhicule » si Auth0 n'est pas prêt.
