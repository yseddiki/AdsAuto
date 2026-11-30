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
| 8 | Lancement | Audit « prêt à lancer ? » du site (build, parcours, prod, manques) | qa | — | fait (pas prêt : DNS, Auth0, SendGrid, identité légale, bug pages légales) | `handoffs/2026-11-11-lancement-qa.md` |
| 9 | Lancement | Pré-inscription propriétaire sans compte (formulaire `/proprietaires` → listing admin, source de la vague) | dev | — | fait (branche preinscription-proprietaires, 11d1545) | `handoffs/2026-11-11-preinscription-dev.md` |
| 10 | Lancement | Relecture de la pré-inscription | qa | 9 | fait — corrigé sur `lancement` (a8c00d7, migration 0008) | `handoffs/2026-11-11-preinscription-qa.md` |
| 11 | Lancement | Kit de prospection (le fondateur envoie lui-même ; Claude fournit le prompt) : cibles, listes, séquences e-mail propriétaires + marques, règles légales BE | deals | — | à valider (humain) | `handoffs/2026-11-11-prospection-deals.md` |
| 12 | Lancement | DNS adsauto.be → app DigitalOcean (zone gérée chez DigitalOcean : A racine, www, MX/SPF/DKIM Infomaniak recopiés) | humain | — | fait 11/11 — www actif, racine en cours de certificat | — |
| 15 | Lancement | SendGrid : domaine adsauto.be authentifié (id 33956491) | humain | — | fait 11/11 (validé) | — |
| 13 | Lancement | App web mobile installable (PWA) du chauffeur : Démarrer / Terminer, GPS du téléphone, km calculés, carte OpenStreetMap, campagne de test → tableau de bord marque | dev | — | fait (branche suivi-gps-web, 89de868) | `handoffs/2026-11-11-suivi-gps-web-dev.md` |
| 14 | Lancement | Relecture du suivi GPS web | qa | 13 | fait — corrigé (01bc008), fusionné dans `lancement`, simulate:trip 49/49 | `handoffs/2026-11-11-suivi-gps-web-qa.md` |
| 16 | Lancement | Boîtier GPS « en développement » partout (on vend l'app seule) ; identité « personne physique » + régime TVA dans les pages légales, contrats, e-mails | dev | 9, 13 | en cours | handoffs #9 et #13 |
| 17 | Lancement | Indépendant complémentaire : TVA (franchise ou assujetti), mentions légales, paiement des propriétaires, infos à demander | finance | — | à valider (humain) — reco : assujetti TVA ; vague 1 propriétaires entreprises seulement | `handoffs/2026-11-11-statut-tva-finance.md` |
| 18 | Lancement | Fusion des branches #9 et #13 dans `lancement` (worktree `../AdsAuto-lancement`), migrations renumérotées 0005-0007 ; typecheck, build, test:flow, simulate:trip OK | orchestrateur | 9, 13 | fait — corrections qa incluses (d8c6b3a), migrations 0005-0008 | — |
| 19 | Lancement | Test réel sur iPhone (mode d'emploi `team/TEST-IPHONE.md` sur la branche `lancement`) | humain | 18 | à faire — en production après déploiement (validé par le fondateur le 11/11) | — |
| 20 | Lancement | Production : app adsauto-frontend + cluster Managed PostgreSQL adsauto-db, Auth0, SendGrid ; /api/health OK (postgres, auth0, email) | humain + orchestrateur | 18 | fait 11/11 | — |
| 21 | Lancement | À faire avant prospection : infos légales (BCE, adresse, tél.), rotation clé SendGrid + secret Auth0, régime TVA, flocage à part ?, secrets GitHub CRON_SECRET/APP_URL | humain | — | à faire | — |
| 22 | Inscription véhicule | Tout véhicule (voiture, camionnette, camion), marque, modèle, couleur, choix d'au moins 2 emplacements de flocage sur un schéma interactif ; visible dans l'admin | dev | 9 | fait — corrections qa faites, à valider (humain) avant merge | `handoffs/2026-11-13-emplacements-flocage-dev.md` |
| 23 | Inscription véhicule | Relecture code + sécurité | qa | 22 | fait — OK avec réserves (2 à corriger, 4 mineurs) | `handoffs/2026-11-13-emplacements-flocage-qa.md` |
| 24 | Business plan | Business plan Ads Auto (marché, offre, prix, coûts, 3 scénarios, seuil de rentabilité, risques) | finance | — | à valider (humain) — 5 décisions | `handoffs/2026-11-13-business-plan-finance.md` |
| 25 | Prospection | Tâche planifiée : recherche quotidienne de sociétés propriétaires de véhicules (liste sourcée, aucun envoi) | orchestrateur | 11 | fait — lun-ven 13 h 22, sans connecteur Drive (liste dans le rapport) | — |
