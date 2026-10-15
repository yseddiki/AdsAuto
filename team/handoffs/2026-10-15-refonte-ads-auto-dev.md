---
mission: refonte-ads-auto
agent: dev
date: 2026-10-15
statut: à relire
pour: qa, puis orchestrateur (social, ads pour les visuels)
---

## Résumé
Le nom visible « Adsmove » est remplacé par « Ads Auto » dans `src/` et `README.md` : site, metadata, e-mails, expéditeur par défaut.
Le site public reprend l'identité « la plaque » : tokens blanc, béton, bordeaux, bleu bande, encre et vert validé ; Barlow et Barlow Condensed ; rayons de 4 et 8 px ; aucun jaune, aucun dégradé.
Les dessins de camionnettes, les eyebrows et les cartes arrondies génériques ont disparu. L'accueil a été refait autour d'un compteur kilométrique (odomètre) et de la vraie carte GPS.

## Livrables
Branche `equipe-agents`, un commit local, rien de poussé.
- `src/app/page.tsx` : accueil refait.
  - Hero aligné à gauche, avec le compteur `Odometer` qui affiche `showcase.kmThisWeek` sur 6 chiffres. Dessous : communes couvertes et objectifs atteints x/y.
  - Bande encre avec la carte LiveMap et les objectifs.
  - Les 4 étapes en liste à filets, puis le tableau comparatif (colonne Ads Auto marquée d'un filet bordeaux).
  - Fiches plaque des véhicules, section prestataires sur fond béton, appel final.
- `src/components/odometer.tsx` (nouveau) : défilement des chiffres en CSS seul. C'est la seule animation de l'accueil, et elle est coupée si l'utilisateur a activé `prefers-reduced-motion`.
- `src/components/vehicle-card.tsx` : fiche plaque. Mini-plaque `PlateTag` (bande bleue « B » + code V0xx en bordeaux), modèle, métier et ville, km/semaine et surface en chiffres tabulaires, statut, bouton « Réserver ».
- `src/components/illustrations.tsx` : supprimé (VanArt, TruckArt, LaneDash, « VOTRE MARQUE ICI »).
- `src/components/live-map-impl.tsx` : nouvelles couleurs (zones en bleu bande, trajets en bordeaux, véhicules blancs, hors ligne en gris) et nouveau prop `animate`. L'accueil passe `animate={false}` pour qu'il n'y ait qu'une animation par page ; l'espace marque reste animé.
- `src/app/globals.css` : ajout des classes `.tag`, `.choice`, `.choice-on` et `.choice-off`, et `text-wrap: balance` sur h1/h2. Les tokens de la plaque étaient déjà en place.
- `src/app/layout.tsx` : titre « Ads Auto, la pub qui roule », `themeColor` #16181D (encre).
- `src/components/site-chrome.tsx` : logo `/brand/adsauto-plaque.svg`. L'ancien chemin `adsmove-plaque.svg` n'existait pas, le logo était donc cassé. Sous 640 px, « Se connecter » passe dans la barre de liens. Pied de page : « © 2026 Ads Auto ».
- Alignés sur les nouveaux tokens, sans refonte : `/vehicules` (page et galerie), `/devis` (page et formulaire, champs 4 px), `/marque`, `/prestataire` (dessin de camionnette retiré), `/admin`, `/connexion`, `/inscription`.
- `src/lib/email/templates.ts` : palette de la plaque, plus aucun jaune. Barlow avec repli Helvetica. En-tête encre avec une plaque « ADS-AUTO » en HTML (pas d'image, donc rien n'est bloqué par les clients mail).
- `src/lib/email/send.ts` : nom d'expéditeur par défaut « Ads Auto ».
- `README.md` : titre et textes renommés.

Bug corrigé au passage : `/marque` et `/prestataire` appelaient `<Logo size dark>`, des props qui n'existent plus. Le typecheck échouait avant ce commit.

## Vérifications
- `npm run typecheck` : OK.
- `npm run build` : OK, 17 routes.
- `grep -rn "Adsmove" src README.md` : aucun résultat. Plus aucune trace de #FFB81C, d'Archivo ni des tokens `signal`, `asphalt`, `route`, `surface` ou `raised` dans `src/`.
- Captures Playwright en 1440 et 390 de `/`, `/vehicules`, `/devis`, `/marque`, `/prestataire`, `/connexion` et de l'aperçu e-mail du rapport hebdo, dans `/tmp/claude-0/-home-claude/3833259b-76ba-534e-875e-4b41ac310328/scratchpad/after/`. Le proxy de l'environnement bloque Google Fonts (403) ; Barlow a donc été injecté depuis les fichiers `@fontsource` (npm) pendant les captures, uniquement pour vérifier. Le code charge toujours Google Fonts comme demandé.
- Largeur de 360 px : `scrollWidth` vaut 360 sur les 6 pages, donc pas de scroll horizontal.
- Contrastes AA vérifiés : blanc sur bordeaux, blanc sur vert validé (badge « Atteint » sur fond encre), gris secondaire sur béton, filets clairs sur encre.
- Focus : contour de 3 px en bleu bande, déjà global.
- Les tuiles OpenStreetMap ne chargent pas dans ce bac à sable. Les zones et les trajets s'affichent bien.

## En attente de validation humaine
- Merge sur `main` (ce qui redéploie la production), après relecture QA.
- **Domaine final** : tant qu'il n'est pas confirmé, toutes les occurrences d'`adsmove.be` sont laissées telles quelles.
  - `src/components/site-chrome.tsx:82` : `contact@adsmove.be`, affiché dans le pied de page.
  - `src/app/api/devis/route.ts:41` : repli de `ADSMOVE_SALES_EMAIL`, `contact@adsmove.be`.
  - `src/app/api/vehicules/route.ts:84` : repli de `ADSMOVE_OPS_EMAIL`, `contact@adsmove.be`.
  - `src/lib/email/send.ts:21` : repli de `SENDGRID_FROM_EMAIL`, `no-reply@adsmove.be`.
  - `src/lib/auth.ts:30` : e-mail des comptes démo, `demo-<role>@adsmove.be`.
  - `src/lib/db/seed.ts:80, 81, 91, 145` : e-mails des comptes de démo (seed).
  - `README.md:37, 38, 46, 81, 82, 83` : Auth0 (callback et logout), exemple curl GPS, domaine DigitalOcean et Infomaniak, SendGrid, `APP_URL`.
  - `.do/app.yaml:49, 52, 85, 88, 95, 97` : `APP_URL`, `NEXT_PUBLIC_SITE_URL`, expéditeur, e-mail commercial, `domain: adsmove.be` et `www.adsmove.be`. C'est la spec de production : à modifier uniquement après validation.
- Identifiants techniques volontairement non renommés : cookie `adsmove_demo`, global `__adsmoveDb`, package npm `adsmove`, `name: adsmove` dans `.do/app.yaml`, variables `ADSMOVE_*`.

## Demandes à dev / ads / social
- Proposition à décider, non faite : héberger Barlow nous-mêmes (`next/font` ou `@fontsource`) au lieu de Google Fonts. Ça ajoute une dépendance, mais ça supprime l'appel à Google (point RGPD connu en Europe) et la dépendance réseau.
- Le compteur affiche une campagne d'exemple (`showcase.kmThisWeek`, 6 482 km). Le jour où une vraie campagne autorise la publication de ses chiffres, il suffit de brancher la vraie valeur.
- `social`/`ads` : utiliser le compteur (cases encre, chiffres blancs) et la mini-plaque comme motifs visuels, plutôt que des illustrations.

## Pour le marketing
- **Pour une marque**, on ne promet plus « de la visibilité » : on montre une preuve. Dès l'arrivée sur le site, un compteur kilométrique affiche les km prouvés par GPS d'une campagne, avec les communes couvertes et les objectifs atteints. Juste en dessous, la carte et la liste des objectifs du contrat, marqués « Atteint » quand le GPS les valide.
- **Pour un prestataire**, sa camionnette devient une « fiche plaque » : code véhicule, km par semaine, surface, statut. C'est la façon dont la marque le voit et le réserve.
- **À montrer** :
  - capture du hero de `/` avec le compteur (desktop 1440 px) ;
  - capture de la bande carte et objectifs ;
  - capture de la galerie `/vehicules` ;
  - courte vidéo écran de 2 s du défilement du compteur au chargement.
- **Chiffres** : 6 482 km, 31 communes et 2/4 objectifs sont des chiffres **d'exemple** (campagne fictive Brasserie Nova). Les marquer « exemple » dans tout visuel. Le nombre de véhicules de la galerie vient de la base de démo : vérifier en production avant de le citer.
