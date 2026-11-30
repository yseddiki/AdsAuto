# Modèle financier

Tenu par `finance`. Chaque chiffre : source ou « hypothèse ». Version 2 du 13/11/2026 (version 1 du 11/11/2026).
Plan complet (marché, grille par véhicule et par emplacement, scénarios sur 24 mois) : **`business-plan.md`**.

> **Correction du 13/11/2026.** Les frais Stripe se calculent sur le montant payé, TVA comprise (301,29 € pour 249 € HTVA), et non sur le montant hors TVA. Ils valent donc 6,88 € et non 5,73 €. La contribution passe de 148 € à 147,12 € par mois ; tous les tableaux ci-dessous sont recalculés. `statut-et-tva.md` (version 1) garde l'ancien chiffre : l'écart est de moins d'un euro par véhicule et par mois.
Statut, TVA, paiement des propriétaires : **`statut-et-tva.md`**. Je ne suis pas comptable : tout ce qui touche à la fiscalité est à faire valider.

## Hypothèses

| Code | Paramètre | Valeur | Source / statut |
| --- | --- | --- | --- |
| P | Prix Essentiel, par véhicule et par mois | 249 € HTVA | `.do/app.yaml` (`PLAN_ESSENTIEL_EUR`), `src/lib/plans.ts` |
| — | Prix Pro GPS | non vendu (boîtier en développement) | fondateur, 11/11/2026 |
| R | Rémunération du propriétaire, camionnette, Bruxelles | 95 € par mois | **Hypothèse** : milieu de la fourchette de 85 à 105 € donnée par `earnings.ts` à 400 km par semaine. Grille du simulateur **non validée**. |
| S | Frais Stripe par paiement mensuel | 6,88 € | Tarif public Stripe BE : carte EEE 1,5 % + 0,25 €, Billing 0,7 %, appliqués au montant TVA comprise (calcul : 2,2 % × 301,29 € + 0,25 €) |
| F | Flocage tout compris (conception, impression, pose, retrait) | 400 / 800 / 1 500 € HTVA | **Hypothèses**, à remplacer par 2 devis de floqueurs |
| CF | Coûts fixes mensuels (outils, comptable, assurance, Peppol, INASTI) | 237,13 € | Prix publics et hypothèses détaillés dans `business-plan.md` § 5.1. Factures réelles : à collecter. Spaces n'est pas activé (`.do/app.yaml`). |
| TVA | Régime d'Ads Auto | assujetti normal (recommandé) | `statut-et-tva.md` § 1, à valider par le comptable |

## Marge par véhicule (assujetti, propriétaire particulier, sans coûts fixes)

Contribution avant flocage = P − R − S = 249 − 95 − 6,88 = **147,12 € par mois** (hypothèses).

| F | 1 mois | 3 mois | 6 mois | 12 mois | Mois pour amortir le flocage |
| --- | --- | --- | --- | --- | --- |
| 400 € | −253 € | +41 € | +483 € | +1 365 € | 2,7 |
| 800 € | −653 € | −359 € | +83 € | +965 € | 5,4 |
| 1 500 € | −1 353 € | −1 059 € | −617 € | +265 € | 10,2 |

- Avec un propriétaire **société assujettie**, la marge est identique en régime assujetti (TVA récupérée).
- **En franchise**, il faut ajouter 21 % au flocage et aux factures des propriétaires assujettis (voir `statut-et-tva.md` § 1.2).

## Prix plancher (pour `deals`)

> prix mensuel minimum HTVA = R + S + F ÷ durée, arrondi à l'euro supérieur (sans coûts fixes ni publicité)

| F | 1 mois | 3 mois | 6 mois | 12 mois |
| --- | --- | --- | --- | --- |
| 400 € | 502 € | 236 € | 169 € | 136 € |
| 800 € | 902 € | 369 € | 236 € | 169 € |
| 1 500 € | 1 602 € | 602 € | 352 € | 227 € |

Le prix de 249 € couvre le plancher dans ces cas seulement : 3 mois avec F ≤ ≈ 440 € ; 6 mois avec F ≤ ≈ 880 € ; 12 mois avec F ≤ ≈ 1 765 €.

## Seuil de rentabilité

Véhicules floqués en permanence nécessaires pour couvrir CF :
> CF ÷ (147,12 − F ÷ 12), en campagnes de 12 mois

Avec CF = 237,13 € par mois et F = 800 € : 237,13 ÷ 80,45 = 2,9, soit **3 camionnettes à 2 emplacements**, sans publicité. Avec le mix de véhicules et 500 € de publicité par mois : **11 véhicules** (`business-plan.md` § 6.6). À recalculer avec les factures réelles et les chiffres de `ads`.

## Repères

- Seuil de la franchise TVA (25 000 € HTVA par an) ≈ **100 véhicules-mois** à 249 €.
- Cotisations INASTI (complémentaire, 2026) : 0 € sous 1 922,16 € de revenu net annuel, puis 20,5 %. Provisoire en début d'activité : 98,51 € par trimestre.
