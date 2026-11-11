---
mission: lancement — kit de prospection (tâche #11)
agent: deals
date: 2026-11-11
statut: à valider (humain)
pour: orchestrateur, fondateur ; puis finance, dev
---

## Résumé
Kit de prospection par e-mail prêt pour les propriétaires (objectif : pré-inscriptions) et pour les marques (objectif : devis et pilotes). Il repose sur des vagues courtes et personnalisées, envoyées uniquement aux adresses génériques de personnes morales, préparées en brouillons Gmail et envoyées par le fondateur. Pas d'envoi de masse. Le cadre légal belge a été vérifié sur les textes : CDE art. XII.12, XII.13, I.18, XV.70 et XV.120 (Justel), AR du 4/4/2003 avec son rapport au Roi, conditions de l'open data BCE. Rien n'a été envoyé, aucun brouillon Gmail n'a été créé, personne n'a été contacté.

## Livrables
- `team/deals/regles-envoi.md` : pourquoi pas de « bombardement » ; cadre légal (textes cités) ; RGPD ; **11 points à faire confirmer par un juriste** ; expéditeur `@adsauto.be` avec SPF, DKIM et DMARC chez Infomaniak (options Google Workspace ou messagerie Infomaniak) ; gestion des désinscriptions (accusé de réception, liste d'opposition) ; cadence 10-15 puis 20-25, puis 30 nouveaux contacts par jour au maximum ; processus brouillons → envoi par le fondateur → lecture des réponses par Claude.
- `team/deals/prospection-proprietaires.md` : cibles priorisées (NACE 49.420, 43.2x/43.3x/43.9x, 53.200, 49.410, 81.x, 56.21, 47.76), communes bruxelloises, sources légales, méthode de tri (personne morale + adresse générique), séquence e1/e2/e3 avec 2 objets chacun et les liens UTM `proprietaires-v1`, script d'appel de 30 s, message WhatsApp/SMS à n'envoyer qu'après accord.
- `team/deals/prospection-marques.md` : priorité aux marques locales puis aux agences locales, cibles, grille de qualification, séquence e1 (`/demo`), e2 et e3 (`/devis`) avec les UTM `marques-v1`, **proposition de campagne pilote à valider** (tarif du site, aucune remise par défaut), script LinkedIn en 3 temps.
- `team/deals/prospects-modele.csv` : 27 colonnes, 2 lignes marquées « EXEMPLE ».
- `team/deals/pipeline.md` : aucune opportunité réelle ; ajout du suivi des vagues P1 et M1 et de la liste des statuts.

## Vérifications
- Chiffres et conditions repris du code : `src/lib/plans.ts` (Essentiel 249 € et Pro GPS 349 € HTVA par véhicule et par mois **par défaut**, réglables par variable d'environnement ; durées 1, 3, 6, 12 mois ; TVA 21 % ; flocage sous 21 jours), `src/app/proprietaires/page.tsx` (0 € de flocage, virement mensuel, conditions, FAQ), `earnings.ts` (simulateur = estimation, pas une offre), `src/app/page.tsx` (formules, devis sous 24 h, plus de 20 véhicules = sur mesure), `src/lib/quote.ts`. **Aucun montant de revenu propriétaire dans les messages.** Le seul calcul de prix (747 € HTVA) est marqué « exemple ».
- Textes de loi lus le 11/11/2026 dans la version consolidée Justel du CDE et dans la copie du M.B. de l'AR du 4/4/2003 (etaamb). Conditions de l'open data BCE lues sur le site du SPF Économie : « Personal data may not be reused for direct marketing purposes ».
- `brand.md` respecté : vouvoiement par e-mail, preuve plutôt que superlatif, pas de revenu garanti, pas de client cité, campagne « Brasserie Nova » traitée comme fictive.

## En attente de validation humaine
1. **Expéditeur** : Google Workspace ou messagerie Infomaniak sur `adsauto.be` ; configuration SPF, DKIM et DMARC ; **remplissage de la forme juridique, de l'adresse du siège et du n° BCE/TVA** (encore des espaces réservés dans `src/lib/config.ts`). C'est bloquant : sans eux, aucun e-mail conforme n'est possible.
2. **Périmètre de la vague 1** : P1 (60 propriétaires personnes morales à Bruxelles) et M1 (20 marques, dont 5 agences), exclusion des indépendants en personne physique du canal e-mail, date de départ (après la mise en ligne du site et du formulaire).
3. **Campagne pilote marques** : nombre de véhicules, durée minimale (1 ou 3 mois), remise ou non, contrepartie (référence avec accord écrit), et nombre de véhicules validés à atteindre dans une commune avant de démarcher les marques de cette commune.
4. Consultation d'un juriste sur les 11 points de `regles-envoi.md` § 2.6.

## Demandes à finance / ads / dev
- **finance** : confirmer les prix de production (`PLAN_ESSENTIEL_EUR`, `PLAN_PRO_EUR`) ; dire si un pilote d'un mois est rentable vu le coût du flocage, et sinon fixer la durée minimale du pilote ; proposer une grille de remise pilote et de commission agence (ou dire « aucune ») ; chiffrer Google Workspace face à la messagerie Infomaniak.
- **dev** :
  1. le formulaire de pré-inscription doit enregistrer `utm_source`, `utm_campaign` et `utm_content` même avec l'ancre `#inscription` placée après les paramètres, et accepter `utm_source=whatsapp|sms|linkedin` ; filtre par `utm_campaign` dans `/admin` ;
  2. enregistrer les mêmes paramètres sur `/devis`, transmis avec la demande et visibles dans `/admin` → Demandes de devis ; noter aussi la page d'arrivée `/demo` ;
  3. page `/desinscription` (adresse ou domaine → liste d'opposition en base, confirmation à l'écran et accusé de réception par e-mail), pour remplacer le lien `mailto:` ;
  4. ajouter au `.gitignore` un motif pour le fichier réel des prospects (par ex. `team/deals/prospects*.csv` avec une exception `!team/deals/prospects-modele.csv`) ;
  5. plus tard : un script pour trier un export BCE open data (personnes morales actives, codes NACE et codes postaux visés).
- **ads / social** : aucune demande bloquante. Les messages des publicités propriétaires doivent reprendre les mêmes formulations (pas de montant, « nous constituons la flotte bruxelloise ») et le canal entrant reste le principal moyen de toucher les indépendants en personne physique.
