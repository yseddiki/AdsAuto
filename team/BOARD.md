# Tableau de l'équipe

Mis à jour par l'orchestrateur. Une ligne par tâche.

| # | Mission | Tâche | Agent | Dépend de | Statut | Handoff |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Mise en place | Créer l'équipe d'agents et le protocole | orchestrateur | — | fait | — |
| 2 | Refonte Ads Auto | Audit site + marché (Wrapify, Carvertise) | orchestrateur | — | fait | — |
| 3 | Refonte Ads Auto | Identité « plaque » : logo, couleurs, typo | orchestrateur | 2 | fait | `team/brand.md` |
| 4 | Refonte Ads Auto | Renommage Ads Auto + refonte du site | dev | 3 | fait | `handoffs/2026-10-15-refonte-ads-auto-dev.md` |
| 5 | Refonte Ads Auto | Relecture | qa | 4 | fait (OK, 4 points corrigés) | `handoffs/2026-10-15-refonte-ads-auto-qa.md` |
| 6 | Refonte Ads Auto | Domaine final adsauto.be (acheté chez Infomaniak) + photos réelles des véhicules | humain | — | domaine fait, DNS + photos à faire (humain) | — |
| 7 | Pilotage | Revue horaire IT/Marketing/Ads/Deals/Finance (issue #2) | orchestrateur | — | fait | — |
| 8 | Lancement prospection | Audit « prêt à lancer ? » (site, parcours propriétaire, suivi, infra) | orchestrateur | — | fait | compte rendu à l'humain |
| 9 | Lancement prospection | Inscription rapide d'un véhicule sans compte (`/proprietaires/inscrire`) + rattachement au compte + listing admin | dev | 8 | en cours | `handoffs/2026-11-11-inscription-rapide-suivi-web-dev.md` |
| 10 | Lancement prospection | Bouton « Démarrer le trajet » : suivi GPS depuis le navigateur dans l'espace prestataire | dev | 8 | en cours | idem |
| 11 | Lancement prospection | Séquences e-mails marques + propriétaires, cadre légal, plan d'envoi, listes de cibles sourcées | deals | 8 | en cours | `handoffs/2026-11-11-prospection-emails-deals.md` |
| 12 | Lancement prospection | Relecture code + sécurité des tâches 9 et 10 | qa | 9, 10 | à faire | `handoffs/2026-11-11-inscription-rapide-suivi-web-qa.md` |
| 13 | Lancement prospection | Mise en production (DigitalOcean, Auth0, SendGrid, DNS adsauto.be) + merge sur `main` | humain | 12 | à valider | `INFRA.md` |
| 14 | Lancement prospection | Brouillons Gmail par lots, après validation des textes et mise en ligne du formulaire | deals + humain | 11, 13 | à valider | — |
