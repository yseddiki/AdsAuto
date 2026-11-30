---
mission: inscription-vehicule (emplacements de flocage)
agent: dev
date: 2026-11-13
statut: à relire (qa), puis à valider (humain) pour le merge et la migration 0009
pour: qa (relecture), orchestrateur, finance (prix voiture, surface), ads, social, deals
---

## Résumé
- N'importe qui peut pré-inscrire une **voiture, une camionnette ou un camion, de toute marque**, depuis un téléphone, en 3 étapes courtes :
  1. le véhicule : type, marque avec autocomplétion et saisie libre, modèle, couleur, km par jour ;
  2. les emplacements : schéma cliquable, **2 minimum** ;
  3. les coordonnées.
- Le propriétaire choisit **où il accepte un flocage** : capot, flanc gauche, flanc droit, arrière, vitre arrière. Le schéma change selon le type. Le camion à caisse n'a pas de vitre arrière.
- Le serveur refuse moins de 2 emplacements, ou un emplacement qui n'existe pas pour ce type.
- Même formulaire et même schéma dans l'espace prestataire (« Mettre un véhicule en ligne »). Si le compte est relié à une pré-inscription, le formulaire est pré-rempli avec ses données.
- Admin :
  - « Candidats propriétaires » (liste, export CSV) et fiches véhicule montrent type, marque, modèle, couleur et emplacements en étiquettes ;
  - **filtre par emplacement accepté** (et par type) dans les candidats ;
  - la liste des véhicules et le constructeur de proposition affichent aussi type et emplacements.

## Livrables
Branche `claude/focused-johnson-ok6hmh`, non poussée. L'essentiel du code est déjà dans les deux instantanés pris par l'orchestrateur pendant que je travaillais : `2d07898` et `f0dc356`, « non relu par qa ». Mes corrections de fin de mission (schéma de la camionnette, message « au moins 2 » effacé, zone « Cabine », captures refaites) et ce handoff sont dans l'arbre de travail. Ils sont **à commiter** : la création du commit m'a été refusée par le contrôle des permissions.

**Migration (additive uniquement) : `drizzle/0009_emplacements_flocage.sql`**
- `ALTER TYPE vehicle_kind ADD VALUE 'car'`.
- `owner_leads` : colonnes nullables `vehicle_make`, `vehicle_model`, `vehicle_color`, `placements text[]`.
- `vehicles` : colonnes nullables `make`, `placements text[]`.
- Générée par `npm run db:generate`, puis renommée (`_journal.json` aligné). Aucune suppression, aucun `NOT NULL` ajouté, aucune réécriture de données.

**Nouveaux fichiers**
- `src/lib/vehicle-options.ts`, module partagé, chargeable par le navigateur. Il contient :
  - les types voiture / camionnette / camion, avec leur correspondance `car` / `van` / `truck` ;
  - la lecture de l'ancienne valeur `utilitaire` comme « Voiture » ;
  - 9 couleurs avec pastille ;
  - 41 marques pour la `<datalist>` ;
  - les emplacements, avec libellés selon le type et une indication de visibilité factuelle, sans chiffre ;
  - `parsePlacements()`, la validation serveur ;
  - `DEFAULT_SURFACE_M2`.
- `src/components/placement-picker.tsx` : le schéma SVG au trait.
  - Zones sélectionnées en bordeaux, avec une coche.
  - Compteur « N sélectionnés · 2 minimum », en `aria-live`.
  - Bouton « Tout le véhicule ».
  - Cases à cocher équivalentes sous le schéma : le SVG est `aria-hidden`, les cases servent au clavier et aux lecteurs d'écran.

**Fichiers modifiés**
- Pré-inscription :
  - `src/app/proprietaires/owner-lead-form.tsx` : 3 étapes, barre de progression (`role=progressbar`), focus sur le titre de l'étape, retour à la première étape en erreur, saisie conservée. UTM, champ piège et compteur de véhicules sont conservés.
  - `src/lib/owner-leads.ts` : validation de marque, modèle, couleur et emplacements.
  - `src/lib/owner-leads-db.ts` : enregistrement des nouveaux champs, plus `ownerLeadVehicleFor()` pour le pré-remplissage.
  - `src/app/api/preinscription/route.ts` : récapitulatif dans les e-mails.
- Espace prestataire :
  - `src/app/prestataire/add-vehicle-form.tsx` et `page.tsx` : pré-remplissage seulement pour le premier véhicule d'un compte relié à une pré-inscription.
  - `src/app/api/vehicules/route.ts` : type, marque, couleur et emplacements validés côté serveur. `model` garde « Marque Modèle » pour l'affichage existant. La surface vient de `DEFAULT_SURFACE_M2`.
- E-mails, dans `src/lib/email/lifecycle-templates.ts` :
  - confirmation au candidat et notification à l'équipe : lignes « Marque et modèle » et « Emplacements acceptés » ;
  - pour une voiture, la confirmation ne renvoie pas vers le simulateur (voir Risques) ;
  - l'e-mail interne « Nouveau véhicule à vérifier » liste aussi les emplacements.
- Admin :
  - `src/app/admin/candidats/page.tsx`, `filters.ts`, `export/route.ts` : filtres `type` et `emplacement`, valeurs validées sur liste blanche ; 4 colonnes CSV ajoutées ;
  - `src/app/admin/vehicules/page.tsx` et `[code]/page.tsx` : type, couleur et étiquettes d'emplacements. Pour un ancien véhicule : « Non renseigné (inscrit avant le choix des emplacements) » ;
  - `src/app/admin/propositions/nouvelle/` : type et emplacements de chaque véhicule proposable.
- Partout où `van` / `truck` étaient énumérés :
  - `src/lib/types.ts` : `VehicleKind` inclut `car` ;
  - galerie `/vehicules` : filtre « Voitures », colonne « voitures » dans les chiffres seulement s'il y en a ;
  - `vehicle-card.tsx` : pour une voiture, « Demander un devis » au lieu de « Réserver » ;
  - proposition publique : libellé « Voiture » ;
  - `/commander` : **voitures exclues** de la liste et des véhicules souhaités (`commander/page.tsx`, `commander/actions.ts`). Aucun prix modifié ;
  - données démo (`seed.ts`) : emplacements sur les 72 véhicules, 3 voitures V073 à V075, couleurs en identifiants.
- Textes :
  - `src/app/proprietaires/page.tsx` : titre « avec votre véhicule », « Voiture, camionnette ou camion, de toute marque », « Vous choisissez les emplacements », conditions « Plaque belge, toute marque » et « Au moins 2 emplacements », « 3 étapes » au lieu de « 1 minute » ;
  - note sous le simulateur : il ne couvre pas encore les voitures ;
  - `src/app/confidentialite/page.tsx` : nouvelles données collectées (marque, modèle, couleur, emplacements).
- Test : `scripts/flow-test.ts` compte 6 contrôles de plus (emplacements enregistrés dans l'ordre et nettoyés, refus avec 1 seul emplacement, vitre arrière refusée pour un camion, `utilitaire` lu comme voiture, marque, modèle et couleur exigés).
- Captures dans `team/handoffs/captures/2026-11-13-*-375.png`, en particulier :
  - `etape-2-emplacements-375.png` (voiture) ;
  - `etape-2-camionnette-375.png` et `etape-2-camion-375.png` ;
  - `prestataire-emplacements-375.png` ;
  - `admin-candidats-375.png` et `admin-fiche-vehicule-375.png`.

## Vérifications
Faites réellement :
- `npm run typecheck` : OK.
- `npm run build` : OK, `/proprietaires` reste statique. Les seuls warnings viennent d'Auth0 (`dpopUtils`) et existaient déjà.
- `npm run test:flow` : « Tout est vert », 35 contrôles OK.
- `npm run simulate:trip` (`BASE_URL=http://localhost:3100`, base PGlite neuve) : « Tout est vert », 49 contrôles OK. Le script attend réellement environ 12 minutes (coupure de suivi simulée). Sur une base déjà utilisée, il échoue, comme avant (voir le handoff du 11/11).
- Serveurs de test arrêtés, port 3100 libre. La base Postgres locale `adsauto_mig` est une base jetable du service local, sans lien avec la production.
- Migration sur **Postgres 16 réel** (service local, base jetable `adsauto_mig`) :
  - 0000 à 0008 appliquées pour reproduire l'état de production, puis un ancien véhicule (`color='Gris clair'`) et un ancien candidat (`utilitaire`) insérés, puis 0009 appliquée : OK ;
  - les anciennes lignes gardent leurs valeurs, nouvelles colonnes à NULL ;
  - insertion d'un véhicule `car` avec `placements` : OK ; `enum_range` = `{van,truck,car}` ;
  - base neuve avec `npm run db:migrate` : 10 migrations, OK.
  - Le migrateur drizzle passe toutes les migrations dans une seule transaction. `ADD VALUE` y est permis depuis Postgres 12, tant que la valeur n'est pas utilisée dans la même transaction, ce qui est le cas ici.
- Migration sur **PGlite** : base neuve créée par `next dev` (migrations puis données démo avec des voitures), OK.
- **Playwright, iPhone 13 émulé ramené à 375 px**, `next dev -p 3100`, base PGlite neuve : **43 contrôles OK**.
  - Étape 1 envoyée vide : 5 erreurs, on reste à l'étape 1.
  - Voiture avec un seul emplacement : refus, message, on reste à l'étape 2. Le message disparaît dès qu'un 2e emplacement est choisi.
  - Schéma et cases restent synchronisés. « Tout le véhicule » donne 5 emplacements. Les cases se cochent au clavier (Espace).
  - Zones du schéma ≥ 44 px pour les 3 types. Cases et boutons ≥ 44 px. Pas de défilement horizontal à 375 px.
  - En passant de camionnette à camion, la vitre arrière est retirée de la sélection.
  - Étape 3 avec un e-mail invalide : erreur sur le champ, saisie des étapes 1 et 3 conservée. Après correction : « Pré-inscription envoyée », sans bouton simulateur pour une voiture.
  - API, appelée directement :
    - 1 emplacement : 422 ;
    - camion avec vitre arrière : 422 ;
    - `placements` qui n'est pas une liste : 422 ;
    - champ piège rempli : 200 silencieux.
  - Admin démo :
    - la ligne affiche « 1 × voiture », « Dacia Sandero · bleu », les étiquettes « Portières gauche » et « Arrière (coffre ou hayon) », et la source UTM ;
    - le filtre `emplacement=capot` exclut ce candidat, `emplacement=arriere&type=voiture` le garde ;
    - le CSV contient les nouvelles colonnes.
  - Pages `/admin/vehicules`, `/admin/vehicules/V074`, `/admin/propositions/nouvelle` et `/vehicules` : 200.
  - Prestataire démo : une Peugeot 208 avec 1 emplacement est refusée par le serveur. Avec 2, elle est envoyée et apparaît dans l'admin « À vérifier » avec « Voiture · noir », « Capot » et « Portières droite ». Sa fiche indique 3 m².
  - Console : aucune erreur JavaScript. Trois types de messages sont exclus du contrôle :
    - les 422 que le test déclenche exprès ;
    - les ressources externes bloquées par le bac à sable (`ERR_TUNNEL`) ;
    - un avertissement d'hydratation dû au `caret-color` que Playwright injecte pour ses captures. Une visite des mêmes pages sans capture ne montre aucune erreur.
  - Logs `[email:dry-run]` : notification équipe, confirmation candidat, « Nouveau véhicule à vérifier » et « Véhicule reçu » sont partis.
- Captures relues. Elles m'ont fait corriger trois défauts :
  1. sur la camionnette, la vitre était dessinée dans la zone « Arrière » et les deux se fondaient une fois sélectionnées : zones maintenant séparées ;
  2. le message « au moins 2 » restait affiché à côté d'un compteur correct ;
  3. la zone avant du camion s'appelait « Avant », comme l'indication d'orientation : renommée « Cabine ».

Non vérifié :
- **Pré-remplissage depuis une pré-inscription dans un vrai navigateur.** Le prestataire démo a déjà des véhicules et aucune fiche candidat reliée. La liaison exige une adresse vérifiée par Auth0, que je n'ai pas en local. Seuls le typage et la requête sont faits.
- Lecteur d'écran réel (VoiceOver, TalkBack) : seulement la structure (fieldset, légende, cases natives, `aria-live`, `role=progressbar`).
- Rendu des e-mails dans un vrai client mail : seulement le dry-run.
- Postgres de production (DigitalOcean) : je n'y ai pas touché. La version est à confirmer, Postgres 12 minimum (voir plus bas).

## En attente de validation humaine
- **Merge** de la branche, après relecture qa.
- **Migration 0009 en production** : additive, appliquée par le job « migrate » au déploiement. Elle exige Postgres 12 ou plus. À vérifier avec `doctl databases get <id>` ; les bases Managed de DigitalOcean sont en 13 ou plus. Une fois `car` ajouté à l'enum, cette valeur ne peut plus en être retirée simplement. Un retour en arrière du code reste possible tant qu'aucune voiture n'est enregistrée.
- **Prix des voitures (finance)** : aucune voiture dans le calcul automatique de `/commander`, aucun prix modifié. Le business plan finance parle de « prix par emplacement » : à brancher plus tard dans une tâche dédiée.

## Hypothèses
- **Surface voiture = 3 m²** (`DEFAULT_SURFACE_M2.car`, `src/lib/vehicle-options.ts`) : valeur prudente (portières des deux côtés et arrière), **non validée**. À confirmer par la finance et un floqueur. Camionnette 8 et camion 20 restent inchangés.
- La surface ne tient pas encore compte des emplacements choisis : une camionnette avec 2 emplacements est enregistrée à 8 m². C'est à revoir avec la finance si les prix passent par emplacement.
- L'ancien type « Voiture utilitaire » (`utilitaire`) s'affiche « Voiture ». Le formulaire ne le propose plus et le serveur ne l'accepte plus en entrée.
- Les anciennes couleurs en texte libre (« Blanc », « Gris clair ») s'affichent telles quelles. Les nouvelles sont stockées en identifiants (`blanc`, `gris`…).

## Risques
- **Simulateur de gains** : il ne connaît que camionnette et camion. Je ne l'ai pas modifié, mais j'ai évité l'incohérence :
  - une note sous le simulateur dit qu'il ne couvre pas encore les voitures ;
  - l'écran de fin et l'e-mail de confirmation d'une voiture ne renvoient pas vers le simulateur.
  - À la finance de décider s'il faut un modèle voiture.
- **Constructeur de proposition (admin)** : les voitures y sont proposables et le prix y est libre. Un admin pourrait donc mettre une voiture dans une proposition au prix d'une camionnette. Le type est affiché pour l'éviter. Pas de blocage, à discuter.
- `/devis` (choix « Camionnettes / Camions / Mixte ») et la page d'accueil côté marques parlent encore uniquement de camionnettes et de camions. C'est volontaire : l'offre vendue aux marques ne change pas tant que le prix voiture n'est pas fixé. Même chose pour le contrat PDF, les CGV et le choix de rôle à l'inscription (« J'ai une camionnette ou un camion »). **À mettre à jour quand la finance aura fixé le prix voiture ; un juriste doit relire les CGV et le contrat.**
- La limite de débit, le champ piège et l'anti-doublon restent inchangés. Le journal du renvoi ajoute marque, modèle et nombre d'emplacements (500 caractères au plus).

## Demandes à dev / ads / social
- **qa**, à vérifier en priorité :
  - `parsePlacements` : liste blanche selon le type, au plus 20 valeurs lues, doublons retirés ;
  - validation de `make`, `model`, `color` dans `/api/vehicules` et `/api/preinscription` ;
  - filtres `type` et `emplacement` validés sur liste blanche (pas de redirection ouverte dans `updateOwnerLead`) ;
  - colonnes CSV ajoutées passées par l'anti-formule existant ;
  - pré-remplissage seulement depuis une fiche reliée (adresse vérifiée).
- **finance** : prix et surface des voitures, puis prix par emplacement si retenu.
- **deals** : on peut maintenant filtrer les candidats par emplacement accepté (par ex. « arrière ») pour proposer les véhicules qui correspondent à une marque.

## Pour le marketing
**Ce qui change pour un propriétaire.**
- Toute voiture, camionnette ou camion, de n'importe quelle marque, peut être inscrit. On n'est plus limité aux utilitaires.
- Sur son téléphone, il répond à 3 petites étapes :
  - son véhicule : type, marque, modèle, couleur ;
  - **où il accepte un flocage**, en touchant le schéma de son véhicule : capot, côtés, arrière, vitre arrière, 2 au minimum ;
  - ses coordonnées.
- Il décide de ce qui peut être floqué, rien n'est posé ailleurs. Chaque emplacement indique simplement qui le voit, par exemple « Arrière : vu par les véhicules qui suivent, dans la circulation et aux feux ».

**Ce qui change pour une marque.** Ads Auto connaît, pour chaque véhicule, les emplacements autorisés. Nous pouvons donc proposer les véhicules qui acceptent les emplacements les plus visibles pour la campagne, par exemple l'arrière pour être vu dans les embouteillages.

**À montrer :**
- Capture mobile de l'étape « Emplacements » : `team/handoffs/captures/2026-11-13-etape-2-emplacements-375.png` (voiture), plus les versions camionnette et camion. Elles viennent de l'environnement de démo : refaire une capture propre en production après déploiement, sans la pastille « N » de Next.js en mode développement.
- Messages possibles, sans chiffre : « Voiture, camionnette ou camion : toutes les marques sont acceptées », « Vous choisissez où on floque, 2 emplacements minimum », « Inscription en 3 étapes depuis votre téléphone ».
- **À ne pas dire** :
  - aucun montant pour les voitures : le simulateur ne les couvre pas et la finance n'a pas fixé de prix ;
  - aucun chiffre d'audience par emplacement ;
  - pas de « 1 minute » : le parcours compte maintenant 3 étapes.
- Côté marques, ne pas annoncer de campagnes sur voitures avant que la finance ait fixé leur prix.
- Chiffres réels : nombre de candidats par type et par emplacement accepté (admin « Candidats propriétaires », filtres et export CSV). Aucun en production pour l'instant.
