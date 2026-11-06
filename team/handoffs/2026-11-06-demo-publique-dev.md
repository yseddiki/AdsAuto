---
mission: demo-publique
agent: dev
date: 2026-11-06
statut: à relire
pour: qa, puis orchestrateur (social, ads)
---

## Résumé
Nouvelle page publique `/demo`. Elle montre, sur la campagne fictive « Brasserie Nova », le tableau de bord marque, le vrai e-mail du lundi et la semaine d'un véhicule jour par jour. Elle explique aussi comment le GPS prouve les kilomètres.
Tout vient de données statiques (`src/lib/demo-data.ts` + `src/lib/showcase.ts`). Aucune requête en base, aucune connexion : la page marche en production, mode démo coupé et base vide.
Chaque bloc porte la mention « Exemple », avec un bandeau bordeaux en tête de page. Les conducteurs apparaissent en « Prénom I. ».

## Livrables
Rien n'est commité (consigne de l'orchestrateur : d'autres agents travaillent dans le même dossier).
- `src/lib/demo-data.ts` (nouveau)
  - `demoCampaign()` renvoie un `Campaign` complet. La semaine affichée est la dernière semaine complète (semaine 6 sur 12) et les dates suivent le calendrier.
  - Chiffres repris de `showcase` : 6 482 km, 31 communes, objectifs 2/4.
  - Les km se recoupent : la somme des 7 jours et celle des 6 véhicules font 6 482.
  - `demoVehicle` : véhicule EX-104 (Master #04, Karim B., formule Pro GPS), 810 km, 26 h 25 de conduite, 9 communes, 5/5 trajets A → B validés avec l'heure.
  - `demoKmWeek` et `formatDuration` complètent le fichier.
- `src/app/demo/page.tsx` (nouveau, Server Component)
  - Page statique avec `revalidate = 86400`, pour que les dates restent à jour.
  - Metadata : titre, description, canonical et OpenGraph.
  - Sections : en-tête avec accès rapide aux 3 blocs (`#tableau-de-bord`, `#rapport`, `#vehicule`), puis `#gps` et l'appel final (`/devis`, `/#formules`).
  - Tableau de bord : 4 KPI. La carte `LiveMap animate` ne montre que les véhicules en ligne. Un véhicule hors ligne s'affiche « position masquée », comme sur le vrai `/marque`.
  - Le tableau de bord contient aussi le tableau des objectifs (`ProgressBar` / `StatusPill`, dans un `overflow-x-auto`) et les km par jour en SVG, sans nouvelle dépendance.
  - Rapport : la sortie de `weeklyReportEmail(demoCampaign())` est affichée dans `<iframe srcDoc sandbox="allow-top-navigation-by-user-activation">`.
  - Dans ce HTML, le bouton « Ouvrir le tableau de bord » mène à `/demo#tableau-de-bord` (au lieu de `/marque`), et `<base target="_top">` est ajouté. Au-dessus, un en-tête façon client mail : expéditeur, destinataire en `.example`, date du lundi, objet réel.
  - Véhicule : `PlateTag`, `Odometer` (4 chiffres), tableau jour par jour (km, conduite, communes, heure de validation du trajet), carte du trajet de la semaine, objectif du véhicule et communes. Un encart s'adresse aux propriétaires.
- `src/components/site-chrome.tsx` : « Démo » ajouté à `NAV` (barre desktop et menu mobile).
- `src/app/page.tsx` : le bouton « Voir le tableau de bord » mène à `/demo` (avant : `/marque`, réservé aux comptes). Lien « Voir un exemple de rapport » ajouté vers `/demo#rapport`.
- `src/app/sitemap.ts` : `/demo` ajouté (mensuel, priorité 0.8).
- Aucun fichier hors périmètre touché. `src/lib/email/**` est seulement appelé ; `showcase.ts` n'a pas changé.

## Vérifications
- `npx tsc --noEmit` : OK (code de sortie 0).
- Script `tsx` dans le scratchpad (hors dépôt) : sommes des km cohérentes, sujet de l'e-mail « Votre semaine sur la route : 6 482 km, 2 objectifs atteints ». Le seul lien du rapport est `/demo#tableau-de-bord` et `<base target="_top">` est présent. L'encart « hors ligne » du rapport apparaît bien (Boxer #09).
- Rendu `renderToStaticMarkup` de la page hors Next : aucune erreur. Les 4 ancres sont présentes, avec 5 étiquettes « Exemple », l'iframe sandboxée et les 5 « Validé à ».
- Pas de `npm run build` ni de `npm run dev` (consigne). La page n'est pas visible tant que le serveur du port 3000 n'est pas reconstruit.
- Relecture à 375 px : tous les tableaux sont dans un `overflow-x-auto`, tous les blocs flex/grid ont `min-w-0`, et les KPI passent sur 2 colonnes. L'odomètre fait environ 200 px et l'iframe `w-full`. À confirmer en vrai par QA après reconstruction.

À vérifier par QA après `npm run build` :
1. `/demo` en 375 px et en 1440 px : `scrollWidth` doit être égal à la largeur.
2. Les véhicules roulent sur la carte du tableau de bord (et restent immobiles si `prefers-reduced-motion`).
3. Le clic sur le bouton du rapport dans l'iframe fait défiler la page parente jusqu'au tableau de bord.
4. Le lien « Démo » apparaît dans le menu mobile.
5. `/sitemap.xml` contient `/demo`.

## Risques et points ouverts
- **Fonction qui n'existe pas encore** : le vrai espace marque n'a pas de fiche hebdomadaire par véhicule. Il a la liste de la flotte, les objectifs et les km du jour. La section 03 est donc formulée « Ce que le GPS enregistre pour un véhicule » et ne promet pas cet écran. Proposition : créer `/marque/vehicules/[code]` (km et minutes par jour, communes, validations), ou garder la formulation actuelle.
- **Hauteur de l'iframe** : elle est fixe (1 180 px sur mobile, 1 000 px au-delà de `sm`), car on ne peut pas la mesurer sans script. Si le contenu dépasse, l'iframe défile à l'intérieur. La police Barlow n'est pas chargée dans l'iframe : on voit le repli Segoe UI / Helvetica, comme dans un vrai client mail.
- **Cohérence avec l'accueil** : même campagne, mêmes 6 482 km, 31 communes et 2/4 objectifs. Si `showcase` change, `/demo` suit, sauf les km par jour et par véhicule (`KM_PER_DAY`, `FLEET_INFO`) : il faut alors les réajuster à la main.
- Rafraîchissement quotidien (ISR) : sur DigitalOcean avec une seule instance, aucun souci. Avec plusieurs instances, les dates peuvent différer d'un jour entre elles, sans gravité.

## En attente de validation humaine
- Merge et déploiement (`main` redéploie la production).

## Demandes à dev / ads / social
- dev (optionnel) : fiche véhicule réelle dans l'espace marque (voir Risques).
- social / ads : utiliser `/demo` comme page d'atterrissage « preuve » (voir ci-dessous).

## Pour le marketing
**Ce que ça change.** Une marque peut voir, avant même de demander un devis, exactement ce qu'elle recevra : le tableau de bord avec la carte, les objectifs du contrat qui passent au vert, et le rapport du lundi tel qu'il arrive dans sa boîte mail. Un propriétaire y voit que le GPS valide ses objectifs tout seul (« vous n'avez rien à cocher »). Plus besoin de compte pour cliquer sur « Voir le tableau de bord » depuis l'accueil.

**À montrer.**
- Page : `https://adsauto.be/demo`. Ancres : `#tableau-de-bord`, `#rapport`, `#vehicule`, `#gps`.
- Captures à faire après déploiement :
  1. La carte animée avec les véhicules qui roulent dans les zones ciblées (vidéo courte de 5 à 8 s, idéale pour une story ou un Reel).
  2. Le tableau « Objectifs du contrat » avec les étiquettes vertes « Atteint ».
  3. L'e-mail du lundi (bloc `#rapport`).
  4. La ligne « Trajet A → B validé à 10 h 42 » de la fiche véhicule.
- Chiffres : **tous fictifs**, à présenter uniquement comme « exemple » (6 482 km, 31 communes, 2/4 objectifs, 810 km pour un véhicule). Aucun chiffre réel n'existe encore. Ne pas les reprendre dans une pub sans la mention « Exemple ».
- Message conseillé : « Voyez votre rapport avant de signer. » / « Chaque kilomètre prouvé, voici à quoi ça ressemble. »
