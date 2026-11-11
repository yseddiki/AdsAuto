---
mission: lancement, tâche #10 (relecture de la branche preinscription-proprietaires)
agent: qa
date: 2026-11-11
statut: À corriger
pour: dev (corrections), puis orchestrateur
entrée: team/handoffs/2026-11-11-preinscription-dev.md (worktree C:\youssef\AdsAuto-preinscription)
---

# Verdict : **À corriger**

2 problèmes bloquants (moyens, corrections courtes), 1 point de configuration Stripe à régler avant la production, 7 points mineurs.

Le reste tient. J'ai vérifié chaque point en exécutant le code, pas seulement en le lisant :
- le contrôle admin des exports CSV ;
- la neutralisation des formules dans les CSV ;
- la validation de `/api/preinscription` et de `/desinscription` ;
- l'absence de redirection ouverte ;
- le refus de Pro GPS aux 5 points d'entrée ;
- `vatTerms()` dans les deux régimes ;
- les migrations ;
- l'absence de « SRL » et de promesse de boîtier ;
- l'affichage mobile à 375 px.

Base de référence : `git diff main...HEAD`, 4 commits (`0d65d76`, `8e32e85`, `03ff470`, `11d1545`).

---

## Bloquants (à corriger avant la PR)

### B1. La liaison candidat → compte accepte un e-mail non vérifié : on peut « prendre » le candidat d'un autre
- **Où** :
  - `src/app/actions.ts:88` : `linkOwnerLeadToProvider(user.email, created)` ;
  - `src/lib/owner-leads-db.ts:180-190`.
- **Ce qui se passe** : `getCurrentUser()` ne renvoie pas `emailVerified`. Pourtant `src/lib/auth.ts:25` le lit, et il est exigé pour le rôle admin (`auth.ts:69`). La liaison se fait donc avec n'importe quelle adresse que la personne a déclarée chez Auth0.
- **Scénario** :
  1. Un vrai candidat, `jean@demenagements.be`, se pré-inscrit. Il est « Nouveau » et doit être appelé.
  2. Un tiers crée un compte Auth0 (base de données, sans valider l'e-mail) avec `jean@demenagements.be`, puis termine l'inscription prestataire.
  3. La fiche de Jean passe à « Compte créé ». Elle n'est plus dans « Nouveaux à appeler », et « Voir la fiche propriétaire » mène au prestataire du tiers. Si un véhicule du tiers est validé, elle passe à « Véhicule validé » et fausse le tableau « Par vague d'e-mails ».
- **Preuve** : script `tsx` sur PGlite en mémoire. `linkOwnerLeadToProvider("VICTIME@example.be", <autre prestataire>)` donne `compte-cree`, avec `providerId` = l'autre prestataire. Aucun contrôle d'identité.
- **Correction suggérée** :
  - exposer `emailVerified` dans `CurrentUser` ;
  - n'appeler `linkOwnerLeadToProvider` que si `emailVerified === true` ;
  - sinon, au plus, ajouter une note « compte créé avec cette adresse (non vérifiée) » sans changer le statut ni `providerId`.

### B2. N'importe qui peut effacer la note de suivi de l'admin en renvoyant le formulaire public
- **Où** : `src/lib/owner-leads-db.ts:27`, `note: [existing.note, resent].filter(Boolean).join("\n").slice(-4000)`.
- **Ce qui se passe** : chaque renvoi avec la même adresse (candidat « Nouveau » ou « Contacté ») ajoute une ligne à la note, qui est le **même champ** que la note de l'admin. Ensuite, `slice(-4000)` garde la **fin** de la note. La note de l'admin, au début, disparaît.
- **Scénario** :
  1. L'admin note « rappeler après 17 h, client chaud » et passe la fiche à « Contacté ».
  2. Un tiers qui connaît l'adresse renvoie le formulaire 7 à 12 fois, avec des champs longs (nom 120, commune 80, utm 4 × 100).
  3. La note de l'admin est effacée.
  
  La limite de débit (5 envois valides par IP et par 10 min) ne fait que ralentir : il suffit de 2 IP, ou de 20 min.
- **Preuve** : serveur local sur le port 3100. J'ai enregistré la note de l'admin avec l'action `updateOwnerLead`, puis fait 12 renvois de `zoe@example.be`. Dans l'export CSV, `NOTE ADMIN` est absente et la ligne fait 4 596 caractères.
- **Correction suggérée** (au choix) :
  - ne jamais tronquer le début : garder la note admin intacte et limiter le journal des renvois (par ex. les 5 derniers) ;
  - ou mettre les renvois dans un champ séparé (`resubmissions`) ou dans une table d'activité ;
  - ou au minimum ne plus rien ajouter au-delà d'un plafond au lieu de couper le début.

---

## À régler avant la production (point existant, pas introduit par la branche)

### P1. En régime « assujetti », Stripe peut encaisser le montant hors TVA alors que le contrat annonce la TVA comprise
- **Où** :
  - `src/lib/stripe.ts:31` et `:49` ;
  - `.do/app.yaml`, qui ne déclare ni `STRIPE_TAX_RATE_ID` ni `STRIPE_AUTOMATIC_TAX` ;
  - `.env.example:62-63`, avec `STRIPE_AUTOMATIC_TAX=false` et un taux vide.
- **Scénario** :
  1. Avec `COMPANY_VAT_REGIME=assujetti` et la config Stripe actuelle, `/commander` affiche « Par mois TVAC 1 506,45 € ».
  2. Le contrat PDF dit « TVA (21 %) … total … TVAC ».
  3. Mais la session Checkout est créée sans `tax_rates` ni `automatic_tax` : elle encaisse 1 245 € par mois.
- **En franchise**, tout est cohérent. J'ai vérifié l'affichage, le PDF, les e-mails et Stripe : aucune taxe, et le montant est le même partout.
- **À faire** : avant de lancer en assujetti, finance ou l'orchestrateur renseigne `STRIPE_TAX_RATE_ID` (ou `STRIPE_AUTOMATIC_TAX=true`) dans DigitalOcean. Une amélioration possible côté dev : journaliser un avertissement au démarrage si le régime est assujetti sans configuration de taxe Stripe.

---

## Mineurs (non bloquants)

1. **`/admin/candidats` renvoie une erreur 500 pour une date impossible**. Dans `src/app/admin/candidats/actions.ts:33`, `DATE_RE` accepte `2026-13-45`, puis Postgres lève `date/time field value out of range` et l'action renvoie 500 au lieu de « Date de prochain contact invalide. ».
   - Réservé à l'admin, et le sélecteur de date du navigateur l'empêche. C'est reproduit en postant le formulaire.
   - Correction : vérifier la date avec `new Date(next + "T00:00:00Z")` et comparer avec `toISOString().slice(0, 10)`.
2. **Le compteur « à recontacter » diffère entre l'accueil admin et la page Candidats**.
   - `src/app/admin/page.tsx:39` compte les statuts `('contacte', 'compte-cree')`.
   - `src/app/admin/candidats/page.tsx:37` compte en plus `nouveau`.
   - Scénario : un candidat « Nouveau » avec une date de prochain contact dépassée apparaît dans la page, mais pas dans « À faire ».
3. **Les numéros « +32 … » apparaissent avec une apostrophe dans le CSV**. `src/lib/csv.ts:7` préfixe `'` devant `+`, donc tous les numéros internationaux sortent en `'+32 470 12 34 56`. Excel et LibreOffice gardent l'apostrophe visible quand on ouvre un CSV.
   - La neutralisation des formules est correcte : `=HYPERLINK(...)`, `+cmd|...`, `@SUM`, `-x` et `=1+2` dans les UTM sont tous neutralisés.
   - Correction possible : pour la colonne Téléphone seulement, ne pas préfixer une valeur qui correspond à `^\+[\d ()./-]+$`.
4. **Limite de débit : repli sur l'IP** (`src/lib/rate-limit.ts:37`).
   - Si l'en-tête `do-connecting-ip` est absent, le code lit le premier élément de `x-forwarded-for`, que le client peut falsifier. Une IP différente à chaque requête contourne alors la limite : en local, j'ai fait 12 envois en changeant `x-forwarded-for`.
   - Sans aucun en-tête, tout le monde partage la clé `inconnue`, et 5 envois suffisent à bloquer tout le monde pendant 10 min.
   - À vérifier une fois en production que DigitalOcean pose bien `do-connecting-ip` et écrase celui du client. Je ne l'ai pas testé : pas d'action sur la production.
5. **La confirmation de pré-inscription part sans consulter la liste d'opposition** (`src/app/api/preinscription/route.ts:56`).
   - Scénario : `x@y.be` se désinscrit, puis un tiers pré-inscrit `x@y.be`. L'adresse reçoit l'e-mail de confirmation, qui contient aussi un argumentaire.
   - Une seule fois par adresse tant que la fiche est ouverte, puis à nouveau si la fiche est « Écartée » : une nouvelle ligne est créée.
   - Suggestion : `if (!(await isOptedOut(l.email)))` avant la confirmation.
6. **Promesse de boîtier dans l'espace prestataire**. `src/app/prestataire/add-vehicle-form.tsx:78` affiche encore « application sur mon téléphone ou boîtier installé par Ads Auto ». C'est le même formulaire que `src/app/api/vehicules/route.ts:66`, déjà connu : à traiter avec lui. Ce n'est pas une page publique.
7. **Données déjà en base**, à savoir pour l'exploitation :
   - une campagne Pro créée avant le merge, à l'état « à payer », reste payable : `src/app/commandes/actions.ts` ne vérifie pas `available`. Il n'y en a sans doute aucune en production ;
   - si l'on change `COMPANY_VAT_REGIME` alors que des campagnes existent, `/commandes/[id]` recalcule l'affichage avec le nouveau régime, alors que leur contrat PDF signé garde l'ancien.

---

## Ce qui a été vérifié et tient

**Point 1, accès aux exports CSV et formules**
- `/admin/candidats/export` et `/admin/candidats/opposition` renvoient 403 sans session, 403 pour une marque, 403 pour un prestataire, et 200 pour un admin.
- La page `/admin/candidats` sans session redirige vers `/connexion` (307).
- L'action `updateOwnerLead` appelée par une marque redirige vers `/connexion`.
- Les formules sont neutralisées, voir le mineur 3.

**Point 2, validation**
- `/api/preinscription` :
  - corps `{}`, `null`, tableau : 422 avec 9 erreurs ;
  - corps qui n'est pas du JSON : 400 ;
  - `consent: "true"` (texte) : refusé ;
  - `vehicleCount` à 2.5 : refusé ;
  - `__proto__`, `toString`, `constructor` comme type, km ou secteur : refusés ;
  - téléphone `=1+1…` : refusé ;
  - pot de miel : 200 sans rien enregistrer ;
  - corps de 50 Mo : 400 en 0,6 s.
- `/desinscription` :
  - `?err=__proto__`, `constructor`, `toString`, `hasOwnProperty` ou `<script>` n'affichent rien, seuls les 3 codes connus s'affichent ;
  - `?e="><img onerror>` est échappé ;
  - une adresse invalide renvoie `?err=invalide` ;
  - un `source` arbitraire est ramené à `formulaire` ;
  - un doublon n'envoie qu'un seul accusé ;
  - la 6e demande valide depuis la même IP renvoie `err=limite`.
- Pas de redirection ouverte dans `updateOwnerLead`. J'ai essayé `filters` = `https://evil.example`, `//evil.example`, `commune=//evil.example`, `#@evil` et `%0d%0aSet-Cookie`. Le résultat reste toujours `/admin/candidats?…`, avec des valeurs encodées.

**Point 3, Pro GPS refusé aux 5 points d'entrée.** Toutes les tentatives de contournement échouent :
- **Commande** : POST sans JavaScript de `/commander` avec `plan=pro`, `Pro` ou `__proto__`. Résultat : « Choisissez une formule disponible. », et `essentiel` passe (303).
- **Création de proposition** : POST de `plan=pro`. Résultat : erreur sur `plan`.
- **Envoi et partage** : sur un ancien brouillon Pro et une ancienne proposition Pro envoyée, insérés directement en base, « Envoyer » et « J'ai partagé le lien » sont refusés, avec le bon message.
- **Acceptation** : `acceptProposal` sur une proposition Pro au statut `envoyee` ou `vue` renvoie une erreur, et le statut reste `envoyee`.
- `/commander?formule=pro` revient à Essentiel.

**Point 4, `vatTerms()`**
- En assujetti :
  - accueil : 249 € HTVA ;
  - `/commander` : HTVA, TVA 21 %, TVAC (1 245 / 261,45 / 1 506,45) ;
  - proposition publique et proposition admin : 600 € HTVA · 726 € TVAC ;
  - CGV : prix hors TVA ;
  - contrat PDF : contient HTVA, TVAC et 21 %.
- En franchise, avec `next start` :
  - nulle part HTVA, TVAC ou 21 % ;
  - la mention de franchise apparaît sur l'accueil, `/commander`, la proposition, les CGV, les mentions légales, le PDF et les e-mails « commande reçue » et « proposition acceptée » ;
  - Stripe n'ajoute pas de taxe.
- Repli si la prop manque : `vatRegime` est obligatoire au typage dans `order-form` et `proposal-builder` (sinon `typecheck` échoue). Ce sont les 2 seuls composants navigateur qui utilisent ces helpers, et les 2 reçoivent la prop. En franchise, `/commander` affiche bien 1 245 € sans TVA.

**Point 6, migrations**
- J'ai pris une base PGlite neuve, appliqué les migrations de `main` (0000 à 0004), inséré un devis, puis appliqué celles de la branche.
- Résultat : 7 migrations appliquées, le devis est toujours là (1 ligne, `utm_source` null), et `owner_leads` et `email_optouts` existent.
- `drizzle-kit generate`, lancé dans une copie hors du dépôt, répond « No schema changes ».
- Les migrations sont purement additives : 1 type, 2 tables, 3 colonnes qui acceptent null, 1 clé étrangère `ON DELETE set null`, 3 index.

**Point 7, « SRL », capital et boîtier**
- Avec `COMPANY_KIND=personne-physique`, aucun « SRL », « capital » ou « [FORME JURIDIQUE] » sur l'accueil, `/proprietaires`, `/devis`, `/demo`, les mentions légales, les CGV, la confidentialité, `/desinscription`, `/commander`, la proposition, le contrat PDF et les 9 aperçus d'e-mails.
- « SRL » n'apparaît plus dans `src/` que dans un placeholder de l'admin flocage, qui est le nom d'un fournisseur.
- Le boîtier n'apparaît sur les pages publiques que dans les cartes ou lignes Pro GPS marquées « En développement » ou « Pas encore disponible », sur l'accueil, `/commander`, `/proprietaires`, `/demo` et les CGV.
- Rien dans les e-mails ni dans les contrats.

**Point 8, mobile à 375 px** (Chrome headless isolé)
- `scrollWidth` vaut 375 pour une largeur de 375 sur `/proprietaires#inscription` (avant et après un envoi vide), `/desinscription` et `/devis` : pas de défilement horizontal.
- Un envoi vide affiche 8 erreurs : le nombre de véhicules est réglé à 1 par défaut.
- Un envoi rempli affiche « Pré-inscription envoyée ».

---

## Vérifications lancées

| Vérification | Résultat |
| --- | --- |
| `npm run typecheck` | OK (exit 0) |
| `npm run build` | OK (exit 0). `/proprietaires` est statique, les pages légales et `/desinscription` sont dynamiques |
| `npm run test:flow` | « Tout est vert » |
| Migration de `main` vers la branche sur PGlite, avec des données | OK, sans perte |
| `drizzle-kit generate` (dans une copie hors du dépôt) | aucun écart entre le schéma et les migrations |
| Test réel du formulaire en mobile (375 px), **avec UTM** (arrivée par `?utm_source=email&utm_campaign=vague-mobile&utm_content=bouton-haut&ref=salon`, puis passage par une URL sans paramètre) | Enregistré avec `email / vague-mobile / bouton-haut / salon` : la provenance est bien gardée pendant la visite |
| Même test **sans UTM**, dans un nouvel onglet | Enregistré en Direct, avec des champs utm vides |
| Test réel de `/desinscription?e=…%2B…` | Adresse pré-remplie avec le `+`, un clic, puis « C'est noté » (`?fait=1`) et un seul accusé |
| Devis avec UTM | La provenance « email · vague-devis · marques » s'affiche dans `/admin/devis` |
| E-mails | Aucun vrai envoi : pas de clé SendGrid, seulement des logs `[email:dry-run]` |

Conditions du test :
- `next start -p 3100`, d'abord en assujetti puis en `COMPANY_VAT_REGIME=franchise` ;
- base PGlite dans le dossier temporaire, hors du worktree ;
- connexion démo par cookie.

Le worktree est propre (`git status` vide) : les scripts temporaires ont été supprimés. Les serveurs (3100) et Chrome headless (9333) sont arrêtés, et les ports sont libres.
