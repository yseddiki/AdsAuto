---
mission: lancement — statut, TVA, paiement des propriétaires (tâche #17)
agent: finance
date: 2026-11-11
statut: à valider (humain + comptable)
pour: orchestrateur, fondateur ; puis dev (#16), deals
---

## Résumé
La note `team/finance/statut-et-tva.md` couvre la TVA (franchise ou assujetti), les mentions légales d'une personne physique, le paiement des propriétaires, le statut complémentaire (INASTI, SRL, assurances), les réponses à `deals` et la liste des informations à demander au fondateur. Chaque point est classé « sûr » (avec sa source) ou « à confirmer » (comptable ou juriste). Le modèle `team/finance/modele.md` est rempli pour la première fois, sur des hypothèses marquées comme telles. Aucun code n'a été modifié, rien n'a été engagé.

## Livrables
- `team/finance/statut-et-tva.md` (note complète, avec ses sources)
- `team/finance/modele.md` (hypothèses, marge par véhicule, prix plancher, seuil de rentabilité)

## Vérifications
- Sources officielles consultées le 11/11/2026 :
  - efacture.belgium.be et einvoice.belgium.be : Peppol obligatoire **même en franchise** ; autofacturation possible via Peppol, avec accord préalable et acceptation de chaque facture ;
  - SPF Finances : régime SME, franchise UE à 100 000 € ;
  - business.belgium.be : BCE 111,50 €, compte professionnel conseillé, insaisissabilité ;
  - SPF Économie, guidelines du 28/09/2026 (art. XII.6 CDE) : adresse du lieu d'activité, e-mail **et téléphone**, n° d'entreprise ;
  - INASTI, *Cotisations 2026* : 0 € sous 1 922,16 €, 20,5 % / 14,16 %, provisoire de 98,51 € par trimestre ;
  - Sénat, question n° 5-10412 : précompte mobilier retenu par le débiteur pour la location de biens mobiliers ;
  - Cour constitutionnelle n° 93/2014 : l'art. 90, 5° CIR 92 ne vise que les emplacements immobiliers ;
  - règlements-taxes d'Anderlecht, de la Ville de Bruxelles, d'Uccle et de Woluwe-Saint-Pierre sur les véhicules publicitaires.
- Points tirés de sources secondaires, donc **à confirmer** : règle de dépassement du seuil (10 %), libellé exact de la mention de franchise, hausse à 26 000 € en 2027 (votée le 17/09/2026, publication non vérifiée), fin des fiches 281.50 quand il y a une facture.
- Code relu : `plans.ts` (`VAT_RATE` 0,21 en dur), `stripe.ts` (`STRIPE_TAX_RATE_ID` optionnel), `payouts.ts` (aucune retenue ni facture), `.do/app.yaml` (249 / 349, **`COMPANY_LEGAL_FORM = SRL`, faux pour une personne physique**).

## En attente de validation humaine
1. **Régime TVA** : `finance` recommande l'assujetti normal (Ads Auto paie le flocage et des propriétaires sociétés ; en franchise, l'écart est de 168 à 288 € par véhicule sur 6 mois dans l'exemple). Décision du fondateur avec son comptable.
2. **Propriétaires particuliers** : ne rien signer avec un particulier avant l'avis écrit du comptable (précompte mobilier de 30 % probablement à retenir par Ads Auto), idéalement avec une décision du SDA. **Vague 1 : propriétaires entreprises seulement.**
3. **Pilote** : un pilote d'un mois perd de l'argent au tarif affiché, quel que soit le coût de flocage. Proposition : 3 mois minimum, en panneaux latéraux. Aucune remise, aucune commission d'agence.
4. **Dépenses** : Google Workspace Business Starter (81,60 € par an HTVA en engagement annuel, à revérifier), inscription BCE, outil de facturation Peppol, devis de 2 floqueurs, assurance RC.
5. Les **10 informations** du § 6 de la note (signataire, adresse, n° BCE/TVA, régime, dénomination inscrite oui ou non, forme juridique à corriger, téléphone…).

## Demandes à dev / deals
- **dev** (tâche #16, sans urgence de code avant la décision TVA) :
  - remplacer `COMPANY_LEGAL_FORM = SRL` (`.do/app.yaml` l. 117-119) par une mention de personne physique, ou ne plus l'afficher ;
  - ajouter `COMPANY_VAT_REGIME` : si `franchise`, `VAT_RATE` = 0, pas de taux Stripe, mention « Régime particulier de franchise des petites entreprises » et suppression de « HTVA / + TVA 21 % » ;
  - si `assujetti`, `STRIPE_TAX_RATE_ID` (21 % exclusif) ;
  - ajouter un champ téléphone dans les mentions légales ;
  - présenter les documents Stripe comme des reçus, la facture légale passant par un outil Peppol ;
  - **plus tard** : retenue de précompte et autofacturation dans `payouts`, selon l'avis du comptable.
- **deals** :
  - utiliser la formule de prix plancher (`modele.md`) avant tout devis ;
  - ne pas proposer de pilote d'un mois au tarif du site ;
  - **ne pas recruter de particuliers** dans la vague 1 ;
  - aucun objectif de trajet dans les conventions des particuliers ;
  - vérifier la taxe communale sur les véhicules publicitaires de la commune avant de vendre une campagne.
