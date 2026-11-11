# Modèle financier

Tenu par `finance`. Chaque chiffre : source ou « hypothèse ». Version 1 du 11/11/2026.
Statut, TVA, paiement des propriétaires : **`statut-et-tva.md`**. Je ne suis pas comptable : tout ce qui touche à la fiscalité est à faire valider.

## Hypothèses

| Code | Paramètre | Valeur | Source / statut |
| --- | --- | --- | --- |
| P | Prix Essentiel, par véhicule et par mois | 249 € HTVA | `.do/app.yaml` (`PLAN_ESSENTIEL_EUR`), `src/lib/plans.ts` |
| — | Prix Pro GPS | non vendu (boîtier en développement) | fondateur, 11/11/2026 |
| R | Rémunération du propriétaire, camionnette, Bruxelles | 95 € par mois | **Hypothèse** : milieu de la fourchette de 85 à 105 € donnée par `earnings.ts` à 400 km par semaine. Grille du simulateur **non validée**. |
| S | Frais Stripe par paiement mensuel | ≈ 6 € | Tarif public Stripe BE : carte EEE 1,5 % + 0,25 €, Billing 0,7 % (calcul : 5,73 € sur 249 €) |
| F | Flocage tout compris (conception, impression, pose, retrait) | 400 / 800 / 1 500 € HTVA | **Hypothèses**, à remplacer par 2 devis de floqueurs |
| CF | Coûts fixes mensuels (DigitalOcean, SendGrid, Auth0, domaine, messagerie, Metricool) | à relever | Factures : à collecter. DigitalOcean : `apps-s-1vcpu-1gb-fixed` + PostgreSQL + Spaces (`.do/app.yaml`) |
| TVA | Régime d'Ads Auto | assujetti normal (recommandé) | `statut-et-tva.md` § 1, à valider par le comptable |

## Marge par véhicule (assujetti, propriétaire particulier, sans coûts fixes)

Contribution avant flocage = P − R − S = 249 − 95 − 6 = **148 € par mois** (hypothèses).

| F | 1 mois | 3 mois | 6 mois | 12 mois | Mois pour amortir le flocage |
| --- | --- | --- | --- | --- | --- |
| 400 € | −252 € | +44 € | +488 € | +1 376 € | 2,7 |
| 800 € | −652 € | −356 € | +88 € | +976 € | 5,4 |
| 1 500 € | −1 352 € | −1 056 € | −612 € | +276 € | 10,1 |

- Avec un propriétaire **société assujettie**, la marge est identique en régime assujetti (TVA récupérée).
- **En franchise**, il faut ajouter 21 % au flocage et aux factures des propriétaires assujettis (voir `statut-et-tva.md` § 1.2).

## Prix plancher (pour `deals`)

> prix mensuel minimum HTVA = R + S + F ÷ durée (sans coûts fixes ni publicité)

| F | 1 mois | 3 mois | 6 mois | 12 mois |
| --- | --- | --- | --- | --- |
| 400 € | 501 € | 234 € | 168 € | 134 € |
| 800 € | 901 € | 368 € | 234 € | 168 € |
| 1 500 € | 1 601 € | 601 € | 351 € | 226 € |

Le prix de 249 € couvre le plancher dans ces cas seulement : 3 mois avec F ≤ ≈ 440 € ; 6 mois avec F ≤ ≈ 890 € ; 12 mois avec F ≤ ≈ 1 780 €.

## Seuil de rentabilité

Véhicules floqués en permanence nécessaires pour couvrir CF :
> CF ÷ (148 − F ÷ 12), en campagnes de 12 mois

**Exemple** avec CF = 150 € par mois (hypothèse) et F = 800 € : 150 ÷ 81,3 ≈ **2 véhicules**. À recalculer quand CF sera relevé sur les factures, en y ajoutant la publicité (chiffres de `ads`).

## Repères

- Seuil de la franchise TVA (25 000 € HTVA par an) ≈ **100 véhicules-mois** à 249 €.
- Cotisations INASTI (complémentaire, 2026) : 0 € sous 1 922,16 € de revenu net annuel, puis 20,5 %. Provisoire en début d'activité : 98,51 € par trimestre.
