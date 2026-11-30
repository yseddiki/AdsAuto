---
mission: business plan (tâche #24)
agent: finance
date: 2026-11-13
statut: à valider (humain)
pour: orchestrateur, fondateur ; puis deals, dev
---

## Résumé
Business plan complet dans `team/finance/business-plan.md` : marché, offre et prix (voiture, tarification par emplacement), économie par véhicule, coûts fixes, 3 scénarios sur 24 mois, acquisition, statut, risques, décisions et jalons. Conclusion principale : avec le flocage « compris » et des contrats de 6 mois, la croissance consomme de la trésorerie pendant 17 à 19 mois et aucun scénario n'est remboursé à 24 mois ; si le flocage est facturé à la marque, le besoin tombe à environ 4 000 €. Aucun prix n'est engagé : tout est proposition ou hypothèse, et **aucun devis de floqueur n'existe**.

## Livrables
- `team/finance/business-plan.md` (nouveau, version 1).
- `team/finance/modele.md` (version 2) : correction d'une incohérence. Les frais Stripe étaient calculés sur le montant hors TVA (5,73 €) alors que le paiement se fait TVA comprise (6,88 €). Contribution 147,12 € au lieu de 148 € ; tableaux de marge, de prix plancher et seuil recalculés ; ligne « coûts fixes » remplie (237,13 €).
- Rien n'est commité.

**Chiffres clés**

| Chiffre | Valeur | Statut |
| --- | --- | --- |
| Prix Essentiel | 249 € HTVA par véhicule et par mois | Sourcé (`.do/app.yaml`) |
| Contribution avant flocage | 147,12 € par mois (camionnette, 2 emplacements) ; 146,87 € en moyenne sur le mix | Hypothèses (rémunération 95 €, mix) |
| Flocage moyen | 952,50 €, amorti en 6,5 mois | Hypothèse, aucun devis |
| Coûts fixes | 237,13 € par mois (outils 49,29 € sourcés par prix publics ; 187,84 € en hypothèse ou INASTI) | Mixte |
| Besoin de trésorerie maximal, flocage compris | 14 762 € (prudent), 28 326 € (central), 48 167 € (ambitieux) | Calcul sur hypothèses |
| **Seuil de rentabilité** | **11 véhicules en campagne en permanence** (coûts fixes + 500 € de publicité, flocage amorti sur 12 mois) ; 4 sans publicité ; 48 pour 2 500 € par mois au fondateur ; aucun seuil si les contrats durent 6 mois sans renouvellement | Calcul sur hypothèses |

**Propositions de prix (à valider, non engagées)** : voiture 149 € (2 flancs) et 249 € (complet) ; camionnette 249 € et 399 € ; camion 349 € et 549 €. Grille « socle 49 € + prix par emplacement » alignée sur les 5 emplacements de `src/lib/vehicle-options.ts`. Rémunération propriétaire : voiture 50 à 85 €, camionnette 95 à 140 €, camion 170 à 240 €.

## Vérifications
- Tous les tableaux chiffrés (marges, planchers, coûts fixes, scénarios, seuils) sont produits par un script Python, avec contrôle ligne par ligne : chiffre d'affaires − rémunérations − Stripe − flocage = marge ; marge − coûts fixes − publicité = résultat ; cumul à M24 = somme des résultats − investissements. Les grilles par emplacement sont contrôlées (socle + emplacements = prix affiché).
- Recalcul manuel de quelques valeurs (147,12 € ; 5,4 mois ; 237,13 € ; seuil de 11) et du simulateur (`earnings.ts`) pour Bruxelles à 400 km par semaine.
- Relecture contre `brand.md` : aucun revenu garanti, aucun client cité, chiffres marqués « hypothèse » ou sourcés.
- **Limite importante** : les pages web n'ont pas pu être ouvertes depuis cette session (réseau restreint). Les chiffres de marché et les prix d'outils viennent des extraits de résultats de recherche du 13/11/2026. Chaque chiffre porte son URL, mais **tous sont à revérifier sur la page** avant un usage externe (banque).

## En attente de validation humaine
Les 5 décisions du fondateur (business plan § 9.2) :
1. Flocage compris ou facturé à part (frais de pose). Recommandation : facturé pour moins de 12 mois et pour tout flocage complet.
2. Durée minimale : retirer 1 mois ; 6 mois pour 2 emplacements ; 12 mois pour un flocage complet.
3. Grille par véhicule et par emplacement, et grille des propriétaires (voiture à créer, camion à arbitrer), après 2 devis de floqueurs.
4. Statut : assujetti à la TVA, comptable, BCE, adresse, téléphone ; voitures de particuliers en attente de l'avis du comptable.
5. Enveloppe de trésorerie et heures par semaine, qui fixent le critère d'arrêt.

À faire valider par un comptable ou un juriste : régime TVA, qualification des paiements aux particuliers, taxes communales, traitement comptable du flocage (charge immédiate ou étalée), assurance.

**Non sourcé (écrit « non trouvé » ou « hypothèse » dans le plan)** :
- taille du marché belge de la publicité sur véhicules ; prix d'une campagne sur bus, tram ou taxi en Belgique ;
- nombre de camionnettes en Région bruxelloise ;
- prix de flocage en Belgique (seuls des repères français existent) ; aucun repère pour le camion ;
- prix annonceur des concurrents, sauf Wrapify ; existence d'un concurrent belge direct ;
- taux de réponse et de signature en prospection, coût par inscription en publicité ;
- prix du domaine, de l'outil Peppol, du comptable, de l'assurance, de l'abonnement Claude ;
- chiffre UMA de 158 millions € : vu dans une publication LinkedIn seulement.

## Demandes à dev / ads / social / deals
- **deals** : obtenir 2 devis de floqueurs bruxellois (voiture, camionnette, camion ; 2 emplacements et complet ; retrait compris). Utiliser les prix plancher du business plan § 4.3. Ne proposer aucun contrat d'un mois ni de trois mois sans frais de pose, tant que le fondateur n'a pas tranché.
- **dev** (après décision du fondateur seulement) : prix par type et par emplacement ; grille voiture dans `earnings.ts` ; option « frais de pose » ; retrait de la durée d'un mois de `MONTH_OPTIONS`.
- **ads** : fournir un coût réel par inscription de propriétaire et par demande de devis dès la première campagne, pour remplacer H9 et H17.
- **social** : aucune.
