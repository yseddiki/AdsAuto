---
mission: lancement · tâche #14 relecture suivi-gps-web
agent: qa
date: 2026-11-11
statut: À corriger
pour: orchestrateur, puis dev
branche: suivi-gps-web (worktree C:\youssef\AdsAuto-suivi, commit 89de868)
---

# Verdict : **À corriger**

Il y a **2 problèmes bloquants**. Le premier touche à l'intégrité des km vus par une vraie marque, le second efface des données d'une vraie campagne. Le reste tient :
- route `/api/conduite` solide (rôle, origine, JSON, taille, bornes des horodatages) ;
- pas d'IDOR entre prestataires, aperçu marque réservé à l'admin ;
- `ingestPositions` sans régression pour Traccar et les boîtiers ;
- km estimés bien à part, service worker propre, en-têtes corrects.

Chaque problème ci-dessous a été **reproduit** sur `next dev -p 3300`, avec une base PGlite jetable et sans `SENDGRID_API_KEY`. Scripts : `C:\Users\Yseddiki\AppData\Local\Temp\claude\c26447dc3da21ba0\521eb552-49f9-43f1-80da-d546a5d9e790\scratchpad\attack.mjs`, `backdate2.mjs`, `delete.mjs` et `ux375.mjs`.

---

## Bloquant

### B1. L'admin peut injecter des km dans la **vraie** campagne d'un propriétaire, et piloter son trajet
**Fichiers :**
- `src/lib/trips.ts:56-64` (`driverVehicles`, cas admin) ;
- `src/lib/trips.ts:84` (le filtre `isTest` ne masque que l'affichage) ;
- `src/lib/trips.ts:264-265` (`tripForUser`) ;
- `src/lib/trips.ts:349` (`ingestPositions(trip.vehicleId, …)`) ;
- `src/app/admin/campagnes/page.tsx:24-28` (`testable` propose tous les véhicules de propriétaires, y compris ceux en vraie campagne) ;
- `src/app/admin/vehicules/[code]/page.tsx:143`.

**Cause.** Pour l'admin, l'accès porte sur le *véhicule*, du moment qu'il a une campagne de test active. Or `daily_stats` et `updateKmObjectives` comptent **par véhicule**, toutes campagnes confondues. Une campagne de test posée sur un véhicule déjà engagé dans une vraie campagne ouvre donc la vraie campagne à l'admin.

**Scénario (reproduit) :**
1. L'admin crée une campagne de test sur V001 (Karim, vraie campagne Brasserie Nova), depuis la fiche véhicule ou depuis Campagnes.
2. `GET /api/conduite` en admin renvoie `V001[Marque test]` : l'écran ne montre que « Marque test ».
3. L'admin démarre sur V001 et envoie des points depuis son propre téléphone.
4. Résultat :
   - `kmToday` de V001 passe de 174,71 à 175,64 ;
   - l'objectif **réel** « Rouler 120 km dans Bruxelles » de Brasserie Nova passe de 174 à 175 ;
   - ces km apparaissent dans le tableau de bord et le rapport de la marque ;
   - la même chose vaut pour les objectifs de zone (passages, stationnement, trajet A → B), qui partagent `ingestPositions`.
5. Karim démarre un trajet sur V001. L'admin, avec `tripId`, reçoit 200 sur `points` (1 point stocké dans le trajet de Karim) et 200 sur `end` : **l'admin termine le trajet de Karim**.

Cela contredit la règle du handoff dev (« un admin ne peut pas injecter de positions dans la campagne réelle d'un propriétaire ») et la promesse « chaque kilomètre prouvé ».

**Correction suggérée :**
- (a) Côté admin, n'autoriser `/conduite` que sur les véhicules `is_test = true` (le « véhicule de test à mon nom »).
- (b) Ou bien refuser la création d'une campagne de test sur un véhicule déjà en campagne réelle `active` ou `en-preparation`. Dans les deux cas, dans `tripForUser`, l'admin ne doit jamais toucher un trajet dont `userId` n'est pas le sien.

### B2. `deleteTestCampaign` efface les km et positions **réels** d'une campagne terminée, et les trajets réels du propriétaire
**Fichiers :**
- `src/lib/test-campaign.ts:110-115` : `realLinks` ne regarde que `active` et `en-preparation`, pas `terminee` ;
- `src/lib/test-campaign.ts:120-124` : la suppression porte sur des plages de dates *par véhicule*, sans distinguer la source ;
- `src/lib/trips.ts:74` et `:246` : `campaignId = v.campaigns[0]`, trié par `startDate desc`, donc la campagne de test, créée aujourd'hui, passe **avant** la vraie.

**Scénario (reproduit) :**
1. V001 est dans la vraie campagne Brasserie Nova et dans une campagne de test créée aujourd'hui. Karim roule.
2. L'admin termine Brasserie Nova (statut `terminee`), puis clique « Supprimer la campagne de test ».
3. Résultat sur V001 : `kmToday` passe de **175,6 à 0,0** et `kmWeek` de 421,6 à 246,0.
   - `daily_stats` est effacé depuis `camp.startDate`, y compris les 172 km de la journée **d'avant** la campagne de test ;
   - les positions GPS sont effacées depuis `camp.createdAt` ;
   - **tous** les trajets du véhicule depuis cette date sont supprimés.
   - Le rapport final de Brasserie Nova et l'historique « Mes trajets » de Karim perdent ces données.
4. Même quand la vraie campagne est encore `active`, la ligne 120 (`trips.campaignId = camp.id`) supprime les **vrais trajets de Karim**, car ils ont été rattachés à la campagne de test (`v.campaigns[0]`).

**Correction suggérée :**
- Ne jamais supprimer `daily_stats` ou `gps_positions` d'un véhicule qui n'est pas `is_test`. On peut se contenter de délier ce véhicule, ou ne supprimer que les données d'une période où il n'avait **aucune** autre campagne (statuts `terminee` compris), ce qui demande un suivi par campagne.
- Côté trajets, rattacher `trips.campaignId` en priorité à la vraie campagne : `order by is_test asc`, comme `getProviderView`.
- Aucun garde-fou de statut avant suppression (la campagne peut encore être active) : acceptable si l'effacement est corrigé.

---

## Majeur (non bloquant, à traiter vite)

### M1. Objectif « km » : il compte **tous** les km du jour (ou de la semaine) du véhicule, pas ceux de la campagne *(point demandé par l'orchestrateur)*
**Fichier :** `src/lib/gps.ts:119-123`, `updateKmObjectives` : `sum(daily_stats.km)` du véhicule depuis `today` ou `monday`, sans plancher sur `startDate`, `wrappedOn` ni campagne. Même chose pour `kmThisWeek` du tableau de bord marque (`src/lib/data.ts:93-98`).

**Le code existe déjà sur `main` : ce n'est pas une régression de la branche, mais la campagne de test l'aggrave.**

**Réponses aux deux questions :**
- **Vraie campagne qui démarre en cours de journée : oui, les km d'avant le démarrage comptent.** `ingestPositions` (`gps.ts:54`) garde déjà les positions quand la campagne est `en-preparation`, même si le flocage n'est pas posé (`wrapStatus` ≠ `retire`). Les km roulés le matin, véhicule **pas encore floqué**, entrent donc dans `daily_stats`. Dès le passage en `active`, ils comptent pour l'objectif du jour, pour un objectif hebdomadaire depuis le lundi, et pour les km de la semaine que voit la marque.
- **Véhicule dans deux campagnes le même jour : oui, ses km comptent intégralement pour les deux.** `daily_stats` est par véhicule, et `updateKmObjectives` parcourt les objectifs de toutes les campagnes actives du véhicule. Exemple observé : V001 affiche `Rouler 5 km (test) = 174/5` dès la création de la campagne de test, et `Rouler 120 km (Brasserie Nova) = 174/120`. Un seul trajet de 2,7 km a fait avancer les deux.

**Effets :**
- l'objectif de test sur un véhicule réel est « Atteint » dès sa création, ce qui rend le test inutile ;
- une marque peut se voir créditer des km roulés sans son flocage.

**Gravité :** Majeur (exactitude des chiffres promis à la marque), pré-existant.

**Correction suggérée :** pour l'objectif d'une campagne, compter à partir de `max(début de période, campaign.startDate, campaign_vehicles.wrappedOn)`. Pour le jour de démarrage, il faut l'heure de démarrage et le détail des positions (horodatées) plutôt que `daily_stats`. Ou bien n'enregistrer de km qu'avec un flocage `pose`.

### M2. Chrono « Conduite » qui déborde sur la carte voisine à 375 px
**Fichiers :** `src/app/conduite/driver-app.tsx:561` (`grid-cols-3`) et `:673` (`text-[30px]`).

Mesuré en Chrome headless à 375 px :
- la cellule offre 83 px utiles ;
- « 0:00:04 » occupe 96 px (déborde dès la première seconde) ;
- « 10:05:09 » occupe 111 px et **chevauche** la carte « Objectif du jour » (capture `ux/4-valeurs-longues.png`) ;
- « 1 234,5 » passe sur deux lignes.

Pas de défilement horizontal de la page (`scrollWidth` = 375), mais c'est le chiffre central de l'écran.

**Correction :** `text-[clamp(20px,7vw,30px)]`, ou format « 1 h 05 » pendant le trajet, ou 2 colonnes + 1 ligne.

Le reste est conforme à l'exigence du fondateur :
- un seul gros bouton principal à la fois (Démarrer, Arrêt ou Reprendre en 96 px de haut, Terminer en secondaire, 56 px, contour) ;
- confirmation seulement pour Terminer ;
- toutes les cibles font au moins 48 px ;
- aucun débordement horizontal, ni dans le guide, ni à l'état prêt, en trajet, en arrêt ou au récapitulatif.

---

## Mineur

### m1. Démarrage antidaté de 2 h, puis 2 h de km envoyés en une seule requête
**Fichiers :** `src/lib/trips.ts:243` et `:324`. Reproduit sur un véhicule de test neuf (V074) :
- `start` avec `at = maintenant − 2 h` ;
- un seul `POST points` de 495 points à environ 145 km/h ;
- résultat : **247,2 km mesurés en environ 1 s**, comptés dans `daily_stats` et les objectifs.

Le plancher (dernière position connue) empêche de recompter une même période. Le maximum reste donc borné par le temps réel × 150 km/h (au pire 300 km d'un coup après 2 h sans position). C'est de la fraude que le handoff signale déjà comme hors champ, mais l'API la rend triviale, sans faux GPS.

**Suggestion :**
- marquer pour revue les trajets dont les points arrivent en masse longtemps après leur `recordedAt` ;
- ou réduire l'antidatage de Démarrer à quelques minutes, puisque la file locale garde de toute façon l'heure des points.

### m2. Un point à +5 min bloque les points suivants du véhicule
**Fichiers :** `src/lib/gps.ts:38` (tolérance +5 min) et `src/lib/trips.ts:324` (plancher). Reproduit :
- un point à +4,5 min est stocké (`lastPointAt` dans le futur) ;
- le point « maintenant » envoyé ensuite donne `stored 0` ;
- pendant environ 5 min, les points de l'écran **et ceux de Traccar** pour ce véhicule sont perdus. Cela ne touche que le véhicule lui-même (horloge de téléphone décalée).

**Suggestion :** borner le futur à environ 30 s pour `/api/conduite`.

### m3. Traccar pendant un trajet : les positions mises en mémoire avant le début du trajet sont jetées (régression légère)
**Fichier :** `src/lib/trips.ts:324`. `addTripPoints` filtre `> seg.startedAt − 10 s`.

Scénario : Traccar Client a des positions hors ligne, roulées **avant** que le chauffeur appuie sur Démarrer, et ne les envoie qu'après. Ces positions ne sont plus enregistrées ni comptées, alors qu'elles l'étaient avant via `ingestPositions`.

### m4. Deux Démarrer simultanés sur **deux véhicules différents** du même compte : deux trajets ouverts
**Fichier :** `src/lib/trips.ts:235-249`. La vérification `openTripFor` puis `insert` n'est pas atomique entre véhicules. L'index unique protège seulement le cas d'un même véhicule : 6 Démarrer simultanés sur V001 donnent 1 seul trajet (test OK). Le second trajet reste ouvert jusqu'à la clôture automatique à 12 h. Cas rare.

### m5. Divers
- Un véhicule réel avec une vraie campagne et une campagne de test peut recevoir deux rappels d'inactivité, un normal et un « [Test] » (`src/lib/inactivity.ts:46-53`, une ligne par lien de campagne).
- Le rapport d'une vraie campagne mentionne les minutes de suivi interrompu des trajets de test du même véhicule (`untrackedMinutes` par véhicule).
- Une campagne de test sur le véhicule réel d'un propriétaire sans vraie campagne fait garder **toutes** ses positions Traccar pendant 30 jours. À signaler au propriétaire (RGPD), ou à exclure avec la correction B1 (b).
- Le service worker garde le nom de cache `adsauto-coquille-v1` en dur : si `hors-ligne.html` ou les icônes changent sans que `sw.js` change, l'ancienne version reste en cache. Ce n'est pas un blocage, puisque `sw.js` est servi en `no-store` avec `skipWaiting` et `clients.claim`.

---

## Vérifié et conforme

### 1. Route `/api/conduite`
| Cas | Réponse |
| --- | --- |
| Sans session | 401 |
| Compte marque | 403 |
| Autre origine | 403 |
| Corps non JSON | 415 |
| JSON invalide | 400 |
| Plus de 200 ko | 413 |
| 501 points | 422 |
| `lat` non numérique | 422 |
| Point en 2030 ou daté d'il y a 3 jours | ignoré (`stored 0`) |
| `start` avec `at` en 2030 ou en 2000 | ramené à maintenant ou à maintenant − 2 h |
| `stop` avec `at` en 2000 | ramené au plancher |
| 100 GET en 1 min | 85 × 200 puis 15 × 429 |

Le `Cache-Control: no-store` est présent.

### 2. IDOR entre prestataires et aperçu marque
- Entre prestataires : start, points et end sur le véhicule ou le trajet d'un autre donnent 404 (script dev, confirmé).
- `/marque/apercu/[id]` : compte marque → 307 vers `/espace`.
- `/marque/apercu/[id]/rapport` : marque ou prestataire → 303 vers `/connexion`.
- Admin : 200.

### 3. Finances
- `admin/page.tsx:22` exclut `isTest` du revenu et de la marge.
- `computePayouts` filtre `is_test = false`.
- La page campagne masque l'économie d'une campagne de test.
- La galerie `/vehicules` et l'accueil n'affichent ni « Marque test » ni V073 ou V074.
- La campagne de test a `monthlyPriceCents` à null.
- Seul défaut : l'effacement, voir B2.

### 4. Non-régression de `ingestPositions`
- `countedStepKm` reprend exactement l'ancienne condition (`gapMin` ∈ ]0 ; 30], vitesse ≤ 150 km/h, pas ≥ 30 m).
- Les routes Traccar et `/api/gps` n'envoient jamais `segmentStart`.
- L'insertion liste explicitement les colonnes (`segmentStart` et `gap` ne vont pas en base).
- L'e-mail « objectif atteint » part une seule fois (`notifyReachedOnce` inchangé).
- Le `test:flow` existant est vert (passages par zone détectés, objectif signalé).
- Dédoublonnage : un point Traccar envoyé pendant que l'écran envoie donne `stored 0`. Quand Traccar prend le relais, il ne reste qu'une source, grâce au plancher `prev`. Pas de double comptage observé.

### 5. Km estimés
- Ils restent dans `trips.kmEstimated` et les segments `non-suivi`.
- Ils n'entrent jamais dans `daily_stats` ni dans les objectifs.
- Côté marque, seule la mention « Suivi interrompu X min » apparaît.
- Scénario 1 de la simulation : 2,96 km estimés à part et km du jour = km mesurés du trajet.

### 6. Clôture et unicité
- `closeStaleTrips` termine les trajets restés ouverts au dernier point après 12 h (cron, GET et Démarrer).
- Index unique partiel `trips_one_open_per_vehicle` : 6 Démarrer simultanés donnent 1 trajet. Attention : sous PGlite, les requêtes sont sérialisées, mais l'index et le `catch` couvrent aussi Postgres.

### 7. Service worker (`public/sw.js`)
- Ne met en cache que `/hors-ligne.html`, le SVG du logo et `icon-192.png`.
- Navigations toujours servies par le réseau, POST ignorés, autres origines ignorées.
- Pas de cache de page authentifiée ni d'API.
- `sw.js` est servi en `no-cache, no-store, must-revalidate`.

### 8. `next.config.ts`
- `Permissions-Policy: geolocation=(self), …` vérifié sur `/conduite`.
- `*.trycloudflare.com` n'apparaît que si `NODE_ENV !== "production"` (`allowedDevOrigins` et `serverActions.allowedOrigins`).

### 9. UX à 375 px
Conforme, sauf M2. Captures dans `…\scratchpad\ux\` (1 à 7).

---

## Vérifications lancées
| Commande | Résultat |
| --- | --- |
| `npm run typecheck` | OK (exit 0) |
| `npm run build` | OK (exit 0). Seuls avertissements : Auth0 `dpopUtils` « Critical dependency », habituels |
| `npm run test:flow` | « Tout est vert » |
| `npm run simulate:trip` (`next dev -p 3300`, PGlite jetable, sans SendGrid) | **34/34 OK** |
| Scripts d'attaque QA (B1, B2, m1, m2, m4, bornes, débit) | résultats ci-dessus |
| Chrome headless 375 × 812 (CDP) : guide, prêt, en trajet, en arrêt, confirmation, récap | M2 |

- **Aucun vrai e-mail** : 4 lignes `[email:dry-run]` dans les logs, aucune clé SendGrid.
- Serveur 3300 et Chrome (port 9333) arrêtés.
- Worktree non modifié (`git status` propre).

**Non testé :** GPS sur un vrai iPhone (Wake Lock, `visibilitychange`, invite de localisation iOS, mode standalone). Ce test reste à faire par le fondateur, après correction de B1 et B2.

## Pour dev (ordre conseillé)
1. B1 : admin limité aux véhicules `is_test` (ou pas de campagne de test sur un véhicule en vraie campagne), et `tripForUser` admin limité à ses propres trajets.
2. B2 : `deleteTestCampaign` ne touche jamais `daily_stats` ni `gps_positions` d'un véhicule réel, et `trips.campaignId` va à la vraie campagne en priorité.
3. M2 : taille du chrono.
4. M1 : décision produit à prendre avec l'orchestrateur (point pré-existant). Plancher de comptage sur le démarrage de la campagne et la pose du flocage.
5. m1 à m5 selon le temps disponible.
