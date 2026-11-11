# Pipeline commercial

Tenu par `deals`. Une ligne par opportunité réelle, c'est-à-dire une marque qui a répondu, demandé un devis ou accepté un rendez-vous. Les contacts sans réponse restent dans le fichier de prospection (format `prospects-modele.csv`, gardé hors du dépôt Git).

| Entreprise | Type | Étape | Montant estimé / mois | Prochaine action | Date |
| --- | --- | --- | --- | --- | --- |
| _(aucune opportunité au 11/11/2026)_ | | | | | |

Étapes : à contacter → contacté → rendez-vous → proposition → gagné / perdu (mêmes statuts que `/admin` → Prospects).
Montant estimé : calculé uniquement avec les formules affichées sur le site (prix × véhicules × mois), et indiqué « estimé ».

## Vagues de prospection

| Vague | Cible | Taille max | Kit | Statut | Bloquée par |
| --- | --- | --- | --- | --- | --- |
| P1 | Propriétaires, personnes morales, Bruxelles (déménagement, artisans) | 60 sociétés | `prospection-proprietaires.md` | en préparation | site en ligne (#12), formulaire de pré-inscription en production (#9, #10), adresse `@adsauto.be` authentifiée, signature légale (forme, adresse, BCE), liste validée par le fondateur |
| M1 | Marques locales bruxelloises + agences locales | 20 (dont 5 agences) | `prospection-marques.md` | en préparation | mêmes blocages que P1, véhicules validés dans les communes proposées, conditions du pilote validées |

## Valeurs de la colonne `statut` du fichier de prospection
`à vérifier` · `à envoyer` (validé par le fondateur) · `e1 envoyé` · `e2 envoyé` · `e3 envoyé` · `répondu` · `intéressé` · `plus tard` · `refus` · `désinscrit` · `rebond` · `canal téléphone/terrain` (personne physique ou sans adresse générique) · `sans réponse` (fin de séquence).
