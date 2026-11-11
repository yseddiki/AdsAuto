---
mission: lancement (tâche #9, plus les ajouts deals, qa, fondateur et finance reçus en cours de route, dont #16)
agent: dev
date: 2026-11-11
statut: à relire (corrections qa faites)
pour: qa (contre-relecture), puis orchestrateur (merge et migration après validation humaine), deals, finance, ads, social
---

## Résumé
- Un propriétaire de camionnette peut maintenant se pré-inscrire en 1 minute, sans compte, sur `/proprietaires#inscription`. La provenance (UTM, `ref`) est enregistrée et la personne apparaît dans l'admin « Candidats propriétaires » : suivi, filtres, export CSV, liaison automatique quand elle crée son compte.
- Conformité de la prospection : page publique `/desinscription` avec liste d'opposition, accusé de réception unique, export admin et blocage des envois commerciaux. Les devis enregistrent aussi leurs UTM. Les formulaires publics ont une limite de débit.
- Décisions du fondateur appliquées. Pro GPS (boîtier) est « En développement » et refusé côté serveur. L'exploitant est une personne physique (`COMPANY_KIND`). Le régime TVA est réglé à un seul endroit (`COMPANY_VAT_REGIME`, franchise possible). `COMPANY_PHONE` est ajouté. Le site ne promet plus de boîtier.

## Livrables
Travail fusionné par l'orchestrateur dans la branche `lancement` (worktree `C:\youssef\AdsAuto-lancement`), non poussée. Les corrections qa sont dans le commit `a8c00d7` sur `lancement` (voir « Corrections qa » en fin de document). Commits d'origine, faits sur `preinscription-proprietaires` à partir de `main` :
- `0d65d76` : pré-inscription, table `owner_leads`, e-mails, admin « Candidats propriétaires ».
- `8e32e85` : liste d'opposition, UTM des devis, limite de débit, pages légales dynamiques, libellés de l'accueil et du devis, `.gitignore` des prospects.
- `03ff470` : Pro GPS en développement, personne physique, régime TVA, `COMPANY_PHONE`.

**Migrations (additives uniquement)**
- `drizzle/0005_preinscription_proprietaires.sql` : type `owner_lead_status` et table `owner_leads`.
- `drizzle/0006_optouts_utm_devis.sql` : table `email_optouts`, plus 3 colonnes nullables `utm_*` sur `quote_requests`.
- (`0007_suivi_trajets` : autre dev.)
- `drizzle/0008_journal_candidats.sql` (correction qa B2) : colonne `events jsonb not null default '[]'` sur `owner_leads`.

**Fichiers principaux**
- Pré-inscription :
  - `src/app/proprietaires/owner-lead-form.tsx`, `src/app/proprietaires/page.tsx` (section `#inscription` ; les boutons du haut, du simulateur et du bas y mènent)
  - `src/app/api/preinscription/route.ts`
  - `src/lib/owner-leads.ts` (options et validation), `src/lib/owner-leads-db.ts` (enregistrement et liaison)
  - `src/lib/utm.ts` (lecture des UTM dans le navigateur, gardés pour la session)
- Admin :
  - `src/app/admin/candidats/` : liste, filtres statut, secteur, commune et source, suivi (statut, note, prochain contact), tableau « Par vague d'e-mails », export `export/route.ts`, liste d'opposition et export `opposition/route.ts`
  - onglet ajouté dans `src/app/admin/layout.tsx` (pastille = nouveaux candidats)
  - deux lignes dans « À faire » de `src/app/admin/page.tsx` : nouveaux candidats, candidats à recontacter
- Liaison au compte : `src/app/actions.ts`. `completeSignup` passe le candidat à « compte créé » si l'e-mail est le même, et `setVehicleStatus` le passe à « véhicule validé ».
- E-mails :
  - dans `src/lib/email/lifecycle-templates.ts` : `ownerLeadInternalEmail` (envoyé à `ADSMOVE_OPS_EMAIL`), `ownerLeadConfirmationEmail` (lien vers `/inscription?role=prestataire`, simulateur présenté comme une estimation, aucun montant), `optOutAckEmail`
  - toutes les mises en page portent maintenant la mention d'identité légale en pied (`src/lib/email/templates.ts`)
- Désinscription :
  - `src/app/desinscription/page.tsx` et `actions.ts`
  - `src/lib/optouts.ts` : `isOptedOut(email)`, `optedOutAmong()`, `registerOptOut()`, `listOptOuts()`
  - `sendProposal` (admin) refuse d'envoyer à une adresse de la liste d'opposition
- Devis :
  - `src/lib/quote.ts`, `src/app/devis/quote-form.tsx` et `src/app/api/devis/route.ts` : UTM, `replyTo` vers `ADSMOVE_SALES_EMAIL` sur la confirmation, limite de débit
  - la provenance s'affiche dans `/admin/devis`, dans les notes et l'historique du prospect créé, et dans l'e-mail interne
- Limite de débit : `src/lib/rate-limit.ts`, en mémoire. Elle s'applique à `/api/devis`, `/api/preinscription` et `/desinscription` : 30 requêtes et 5 envois valides par IP sur 10 minutes, IP lue dans `do-connecting-ip`.
- Pro GPS :
  - `src/lib/plans.ts` : `available: false` sur `pro`, plus `AVAILABLE_PLANS`, `isPlanAvailable` et `PLAN_IN_DEVELOPMENT`
  - refus côté serveur dans `src/app/commander/actions.ts`, dans `saveProposal`, `sendProposal` et `markProposalShared` (`src/app/admin/actions.ts`), et dans `acceptProposal` (`src/lib/sales.ts`)
  - affichage « En développement » + « Être prévenu » (vers `/devis`) sur l'accueil, `/commander`, `/proprietaires`, `/demo` et dans les CGV
- Identité et TVA :
  - `src/lib/config.ts` : `COMPANY.kind`, `COMPANY.phone`, `legalIdentity()`, `contractParty()`, `VAT_REGIME`, `VAT_FRANCHISE_NOTICE`, `vatTerms()`, `withExcl()`, `exclAndIncl()`
  - `orderTotals(..., vatRate)` dans `plans.ts`
  - Stripe : aucune taxe en franchise (`src/lib/stripe.ts`)
  - pris en compte dans le contrat PDF, les CGV, les mentions légales, la confidentialité, `/commander`, `/commandes/[id]`, les propositions (admin et publique) et les e-mails
- Config : `.env.example` et `.do/app.yaml`. Ajout de `COMPANY_KIND=personne-physique` et `COMPANY_VAT_REGIME=assujetti`. La valeur `COMPANY_LEGAL_FORM=SRL` est retirée. Les variables `COMPANY_*` passent en `RUN_AND_BUILD_TIME`.
- Divers :
  - les pages `/mentions-legales`, `/conditions-generales`, `/confidentialite` et `/demo` sont rendues à chaque visite (`force-dynamic`)
  - accueil : « Voir les véhicules » quand il y a 0 ou 1 véhicule
  - `/devis` ne promet plus de boîtier
  - `.gitignore` : `team/deals/prospects*.csv`, avec l'exception `!team/deals/prospects-modele.csv`
  - politique de confidentialité : pré-inscription, liste d'opposition, durées de conservation
  - données démo et `scripts/flow-test.ts` passés en Essentiel

## Vérifications
- `npm run typecheck` et `npm run build` passent après chaque commit. `/proprietaires` reste statique.
- `npm run test:flow` passe : « Tout est vert » (proposition Essentiel → acceptation → contrat → paiement → flocage → versements → GPS).
- Navigateur headless (Chrome), `next dev -p 3100`, base PGlite démo :
  - Mobile 390 px sur `/proprietaires?utm_source=email&utm_campaign=vague1&utm_content=bouton-haut`. Un envoi vide affiche 9 erreurs ; un envoi rempli affiche l'écran « Pré-inscription envoyée ».
  - Dans `/admin/candidats`, la ligne affiche « Source : email · vague1 · bouton-haut ». Le filtre `campagne:vague1` fonctionne. Le changement de statut et la note sont enregistrés, et le bandeau de confirmation s'affiche. La ligne « nouveau(x) candidat(s) » apparaît dans « À faire ».
  - L'export CSV renvoie 200 pour un admin et 403 sans session. Une cellule qui commence par `=` est neutralisée (préfixe `'`).
  - Logs : `[email:dry-run] Candidat : … → contact@adsauto.be` et `[email:dry-run] Pré-inscription reçue … → <candidat>`. Un renvoi avec la même adresse ne crée pas de doublon, ne réécrit pas la fiche et ne renvoie pas la confirmation. Depuis la correction qa B2, le renvoi va dans le journal automatique et non plus dans la note.
  - `/desinscription?e=…` : l'adresse est pré-remplie et un clic suffit. L'accusé de réception part une seule fois, même après deux demandes. L'export de la liste d'opposition fonctionne. `?err=__proto__` n'affiche rien.
  - Un devis venu de `?utm_source=email&utm_campaign=vague1&utm_content=marques` affiche sa provenance dans `/admin/devis` et dans les notes du prospect.
  - Limite de débit : la 6e requête invalide passait d'abord en 429. La règle a été corrigée (30 essais, 5 envois valides) pour qu'une personne qui corrige ses erreurs ne soit pas bloquée.
- `next start` avec `COMPANY_VAT_REGIME=franchise` et `COMPANY_KIND=personne-physique` (par défaut) :
  - mentions légales : « Ads Auto est la dénomination commerciale de Youssef Seddiki, entreprise personne physique, numéro d'entreprise BCE … » et la mention de franchise ;
  - CGV : la mention de franchise est présente et aucun « HTVA » n'apparaît ;
  - accueil et `/commander` : aucun « HTVA », pas de ligne TVA, mention de franchise affichée. Pro GPS apparaît en carte « En développement » non commandable, et `?formule=pro` revient à Essentiel.
  - Aucun « SRL » ne s'affiche en mode personne physique.
- Serveurs de test arrêtés. Le port 3100 est libre.

## En attente de validation humaine
- Merge de la branche, puis **migrations 0005, 0006 et 0008 en production** (et 0007 de l'autre dev). Elles sont additives (2 tables, 1 type enum, 3 colonnes nullables, 1 colonne avec valeur par défaut) et le job « migrate » les applique.
- **DigitalOcean (à faire dans le panneau, je n'ai rien modifié)** :
  - ajouter `COMPANY_KIND=personne-physique` et `COMPANY_VAT_REGIME` (assujetti ou franchise : décision de finance) ;
  - supprimer `COMPANY_LEGAL_FORM=SRL` ;
  - renseigner `COMPANY_ADDRESS`, `COMPANY_VAT` et `COMPANY_PHONE` ;
  - passer les variables `COMPANY_*` en portée « Run and build time ».
  
  `.do/app.yaml` est à jour, mais l'app existante ne relit pas la spec toute seule : il faut `doctl apps update <id> --spec .do/app.yaml` après validation. Attention, cela réécrit les variables déclarées dans la spec.
- **Finance** : valider le libellé exact `VAT_FRANCHISE_NOTICE` (`src/lib/config.ts`) et le choix assujetti ou franchise. En franchise, Stripe n'ajoute plus de taxe. Vérifier aussi que `STRIPE_TAX_RATE_ID` et `STRIPE_AUTOMATIC_TAX` sont cohérents côté Stripe.
- Faire relire par un juriste les textes légaux modifiés : identité de l'exploitant, responsable du traitement, mention TVA et durées de conservation.

## Demandes à dev / ads / social
- **qa**, à vérifier en priorité :
  - le contrôle admin des 2 routes CSV, qui ne passent pas par le layout ;
  - la validation et la limite de taille de `/api/preinscription` ;
  - l'absence de redirection ouverte dans `updateOwnerLead` (filtres relus via `readFilters`) ;
  - l'anti-formule du CSV ;
  - le refus de `pro` côté serveur dans les 5 points d'entrée (commande, création, envoi et partage de proposition, acceptation) ;
  - `vatTerms()` côté navigateur : la page serveur passe le régime en prop, et un composant qui l'oublierait retomberait sur « assujetti » ;
  - la limite de débit en mémoire : elle est remise à zéro à chaque déploiement et propre à chaque instance.
  - Contre-relecture des corrections : voir « Corrections qa » ci-dessous.
- **Autre dev (GPS)** :
  - les mentions de boîtier de `add-vehicle-form.tsx` et de `api/vehicules/route.ts` sont déjà corrigées dans `89de868` ;
  - le seed démo garde `V002` en mode `boitier` ;
  - les libellés internes (`tracking-section`, admin véhicules) ne sont pas touchés.
- **deals** :
  - avant chaque vague, croiser le fichier de prospects avec l'export `/admin/candidats/opposition` ;
  - `isOptedOut()` n'est branché que sur l'envoi de proposition depuis l'admin. Les e-mails de prospection écrits à la main (brouillons Gmail) doivent être vérifiés à la main.
- Hors périmètre, à décider :
  - pas de purge automatique des candidats sans suite (politique : 3 ans) ;
  - les coûts floqueur restent affichés « HTVA » dans l'admin : ce sont des prix fournisseur ;
  - un ancien brouillon de proposition Pro GPS ne peut plus être envoyé et doit être refait en Essentiel.

## Pour le marketing
**Ce qui change pour un prestataire (artisan, déménageur, livreur).** Il n'a plus besoin de créer un compte pour montrer son intérêt. Depuis l'e-mail, sur son téléphone, il ouvre la page, touche « Inscrire mon véhicule » et remplit un formulaire d'une minute : nom, téléphone, commune, type et nombre de véhicules, kilomètres par jour, secteur. Il reçoit un e-mail qui explique la suite (nous l'appelons, il crée son espace s'il veut gagner du temps, il accepte ou refuse chaque campagne) et un lien vers le simulateur, présenté comme une estimation et pas comme une garantie. Un lien de désinscription sert à ne plus recevoir nos e-mails : un clic suffit.

**URL à mettre dans les e-mails de prospection :**
```
https://adsauto.be/proprietaires?utm_source=email&utm_campaign=<vague>&utm_content=<lien>#inscription
```
- `utm_source` : toujours `email` pour la prospection par e-mail (par ex. `linkedin` ou `flyer` pour d'autres canaux).
- `utm_campaign` : la vague, en minuscules sans espace, par ex. `vague1-demenageurs-bxl`, `vague2-artisans-liege`. Le tableau « Par vague d'e-mails » de l'admin regroupe les candidats sur cette valeur.
- `utm_content` (facultatif) : quel lien de l'e-mail a été cliqué, par ex. `lien-texte` ou `bouton`.
- `ref` (facultatif) : un code libre, par ex. `?ref=salon-batibouw`.
- Garder `#inscription` à la fin : la page s'ouvre directement sur le formulaire. La provenance est gardée pendant la visite, même si la personne passe d'abord par le simulateur.
- Exemple : `https://adsauto.be/proprietaires?utm_source=email&utm_campaign=vague1&utm_content=bouton#inscription`
- Pour les marques, le même format marche sur `/devis` (`utm_source`, `utm_campaign`, `utm_content`), et la provenance s'affiche dans la demande et le prospect.

**Lien de désinscription à mettre dans chaque e-mail commercial :**
```
https://adsauto.be/desinscription?e=<adresse du destinataire>
```
Encoder l'adresse si elle contient un `+` (`%2B`). Sans `?e=`, la page propose de saisir son adresse.

**À montrer :**
- Capture mobile du formulaire `/proprietaires#inscription` (gros boutons, une colonne) et de l'écran « Pré-inscription envoyée ».
- Côté interne seulement, pas en public : le tableau « Par vague d'e-mails » de `/admin/candidats`.
- Chiffres réels disponibles : nombre de candidats par vague, comptes créés, véhicules validés (admin, export CSV). Il n'y en a encore aucun en production. Ne pas publier de chiffre avant les premières vagues.
- Message pour les marques : l'offre vendue aujourd'hui est **Essentiel**, avec un suivi GPS par l'application du chauffeur. Ne pas promettre de boîtier : Pro GPS est « en développement ».

## Corrections qa
Rapport : `team/handoffs/2026-11-11-preinscription-qa.md` (verdict « À corriger »). Toutes les corrections sont dans le commit `a8c00d7` sur `lancement`.

**B1 (liaison candidat → compte)**
- `CurrentUser` expose maintenant `emailVerified` (`src/lib/auth.ts`). C'est l'e-mail vérifié par Auth0 ; les comptes démo comptent comme vérifiés.
- `linkOwnerLeadToProvider({ email, providerId, emailVerified })` (`src/lib/owner-leads-db.ts`) ne relie la fiche (« Compte créé » + `providerId`) que si l'adresse est vérifiée.
- Si l'adresse n'est pas vérifiée, le statut et la liaison ne changent pas. Seul un événement est ajouté au journal automatique : « Compte prestataire créé avec cette adresse, non vérifiée par Auth0 : fiche non reliée ».
- Appel modifié dans `completeSignup` (`src/app/actions.ts`).
- Limite connue : quelqu'un qui vérifie son adresse plus tard n'est pas relié automatiquement. L'admin voit l'événement au journal et peut passer la fiche à « Compte créé » à la main.

**B2 (note admin effaçable)**
- Nouvelle colonne `owner_leads.events` (jsonb, migration additive `0008_journal_candidats.sql`). `npm run db:generate` n'a produit que cette colonne, sans migration parasite.
- Les renvois du formulaire public vont dans ce journal, qui garde les 10 derniers événements (`OWNER_LEAD_MAX_EVENTS`).
- La note de l'admin n'est plus jamais modifiée par le formulaire public : seul `updateOwnerLead` (admin) l'écrit.
- Le journal s'affiche replié sous chaque candidat dans `/admin/candidats` et sort dans une colonne « Journal automatique » de l'export CSV.

**P1 (Stripe en régime assujetti)**
Solution choisie : **bloquer Stripe**. C'est la plus sûre :
- aucun encaissement d'un mauvais montant ;
- aucune facture Stripe sans ligne de TVA ;
- le montant du contrat reste juste.

Fonctionnement :
- `STRIPE_CONFIGURED` est maintenant `clé Stripe présente ET STRIPE_TAX_READY` (`src/lib/config.ts`).
- `STRIPE_TAX_READY` vaut vrai en franchise, ou en assujetti si `STRIPE_TAX_RATE_ID` est renseigné ou `STRIPE_AUTOMATIC_TAX=true`.
- Clé présente sans gestion de la TVA :
  - `STRIPE_BLOCKED` est vrai ;
  - la commande passe en « facture à régler par virement » (`/commandes/[id]?paiement=virement`, logique existante) ;
  - un avertissement `[stripe] Paiement en ligne désactivé…` est journalisé au démarrage ;
  - `/api/health` renvoie `stripeBlocked: true` et `vatRegime`.

À faire avant d'activer le paiement en ligne en assujetti : créer un taux TVA 21 % dans Stripe et renseigner `STRIPE_TAX_RATE_ID` (ou activer Stripe Tax), puis vérifier que `/api/health` renvoie `stripe: true, stripeBlocked: false`.

**Mineurs**
1. Date invalide (`2026-13-45`, `2026-02-30`) : `isRealDate()` (`src/lib/owner-leads.ts`) renvoie le message « Date de prochain contact invalide. » au lieu d'une erreur 500.
2. Compteur « à recontacter » : la règle est unique (`LEAD_FOLLOW_UP_STATUSES` et `isLeadDue()` : nouveau, contacté, compte créé, avec une date atteinte). Elle est utilisée par l'accueil admin (requête SQL) et par `/admin/candidats`.
   - Un candidat « Nouveau » avec une date dépassée apparaît maintenant aussi dans « À recontacter ». Il compte donc aussi dans la ligne « nouveaux candidats ».
3. CSV : un numéro `+32 470 12 34 56` (seulement des chiffres et séparateurs, 6 à 30 caractères après le `+`) sort sans apostrophe. Les vraies formules restent neutralisées : `=…`, `+1+1`, `+cmd|…`, `@SUM`, `-2+3`.
4. Confirmation de pré-inscription : `isOptedOut()` est consulté. Une adresse désinscrite ne la reçoit pas, mais l'équipe est quand même prévenue.
5. Mentions de boîtier dans `add-vehicle-form.tsx` et `api/vehicules/route.ts` : déjà corrigées par l'autre dev (`89de868`), rien à faire.
6. Ancienne commande Pro « à payer » : `startPayment` (`src/app/commandes/actions.ts`) la refuse. La page `/commandes/[id]?paiement=indisponible` affiche « La formule Pro GPS n'est pas encore disponible : cette commande ne peut pas être payée… » et propose Essentiel.
7. Effet d'un changement de régime TVA (documenté, pas de code) :
   - `COMPANY_VAT_REGIME` est lu à chaque rendu. Le changer modifie aussitôt l'affichage des montants sur `/commandes/[id]`, les propositions et les nouveaux e-mails, **y compris pour les campagnes existantes**.
   - Leur contrat PDF déjà généré garde l'ancien régime, et un abonnement Stripe déjà créé garde son montant et sa taxe.
   - Changer de régime ne doit donc se faire qu'avec finance : refaire ou avenanter les contrats en cours, et mettre à jour les abonnements Stripe en cours dans le tableau de bord Stripe.
   - Les nouveaux contrats prennent le nouveau régime.

**Production, à vérifier seulement**
- Limite de débit : vérifier une fois en production que DigitalOcean pose bien l'en-tête `do-connecting-ip` et écrase celui envoyé par le client. Par exemple, journaliser temporairement les en-têtes reçus par `/api/health`, ou comparer avec une requête qui envoie un faux `do-connecting-ip`.
- Si l'en-tête est absent, la limite retombe sur `x-forwarded-for`, que le client peut falsifier.

**Vérifications** (worktree `C:\youssef\AdsAuto-lancement`)
- `npm run typecheck` : OK.
- `npm run build` : OK.
- `npm run test:flow` : « Tout est vert ». 9 contrôles ajoutés :
  - note admin intacte après 15 renvois de taille maximale ;
  - journal plafonné à 10 ;
  - pas de doublon ;
  - adresse non vérifiée : non reliée et notée au journal, pas dans la note ;
  - adresse vérifiée : reliée ;
  - CSV `+32` sans apostrophe ;
  - formules neutralisées.
- `npx next dev -p 3100` puis `BASE_URL=http://localhost:3100 npm run simulate:trip` : « Tout est vert » (39 OK) sur une base PGlite neuve.
  - Le script n'est pas idempotent : relancé sur une base qui a déjà servi (`.data/pglite` du worktree, ou une 2e fois), il échoue sur « objectif de test de V001 pas encore compté », car la campagne de test de V001 existe déjà.
  - C'est sans lien avec ces corrections. Pour le relancer, utiliser un `PGLITE_DIR` vide.
- `/api/health` en local : `stripe: false, stripeBlocked: false, vatRegime: "assujetti"`.
- Aucune clé SendGrid ajoutée. Serveur arrêté, port 3100 libre.
