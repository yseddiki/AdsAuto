# Business plan Ads Auto

Tenu par `finance`. Version 1 du 13/11/2026. Document de travail : **aucun prix n'est engagé**, tout est à valider par le fondateur.

**Comment lire ce document**

- **Sourcé** : le chiffre vient du code, d'un fichier du dépôt ou d'une page web citée (`[S…]`, liste en fin de document).
- **Hypothèse** : le chiffre est un choix de travail, numéroté `H1` à `H17`. Il doit être remplacé par un devis, une facture ou un résultat réel.
- **Non trouvé** : je n'ai pas trouvé de source fiable. Je ne donne pas d'estimation à la place.
- Les pages web n'ont pas pu être ouvertes depuis cette session (réseau restreint). Les chiffres web viennent des **extraits des résultats de recherche du 13/11/2026**. Ils sont donc tous **à revérifier sur la page** avant de les montrer à une banque.
- Tous les totaux ont été recalculés par un script (voir « Vérifications » à la fin). Montants en euros hors TVA, sauf mention contraire.
- **Je ne suis pas comptable.** Les points fiscaux, sociaux et juridiques sont à faire valider (section 8).

---

## 1. Résumé

**Problème.** Une marque locale qui veut être vue dans une commune a peu de choix : affichage cher et peu ciblé, ou publicité en ligne. Elle ne peut pas vérifier où sa publicité a réellement circulé. De leur côté, des milliers de véhicules roulent chaque jour avec des flancs vides.

**Solution.** Ads Auto met en relation des propriétaires de véhicules (voitures, camionnettes, camions) et des marques. Le propriétaire choisit au moins 2 emplacements (capot, flancs, arrière, vitre arrière). La marque paie par véhicule et par mois. L'application web du chauffeur enregistre les kilomètres par le GPS du téléphone. La marque suit sa campagne dans un tableau de bord et reçoit un rapport chaque lundi.

**Modèle.** Ads Auto encaisse un prix mensuel par véhicule (formule Essentiel : **249 € HTVA**, sourcé : `.do/app.yaml`). Il reverse une rémunération mensuelle au propriétaire et paie le flocage. La marge par véhicule est ce qui reste.

**Où on en est (13/11/2026).** Le site est en production depuis le 11/11/2026. **Aucun client, aucun véhicule payant, aucun chiffre d'affaires.** Le fondateur est seul, indépendant à titre complémentaire, à Bruxelles. La formule Pro GPS (boîtier) est « en développement » et ne se vend pas. Les kits de prospection sont prêts mais rien n'a été envoyé.

**Ce que disent les chiffres (hypothèses à confirmer).**

| Chiffre clé | Valeur | Statut |
| --- | --- | --- |
| Prix Essentiel | 249 € HTVA par véhicule et par mois | Sourcé (code) |
| Contribution par véhicule et par mois, avant flocage | 146,87 € en moyenne ; 147,12 € pour une camionnette à 2 emplacements | Hypothèses H1 à H5 |
| Coût moyen d'un flocage | 952,5 € ; il faut 6,5 mois pour l'amortir | Hypothèse H3, **aucun devis** |
| Coûts fixes | 237,13 € par mois | Outils sourcés ; comptable, assurance, Peppol en hypothèse |
| **Seuil de rentabilité** | **11 véhicules en campagne en permanence** (coûts fixes + 500 € de publicité, flocage amorti sur 12 mois) ; 4 sans publicité ; 48 pour dégager 2 500 € par mois au fondateur | Calcul sur hypothèses |
| Besoin de trésorerie maximal, flocage compris dans le prix | 14 762 € (prudent), 28 326 € (central), 48 167 € (ambitieux) | Calcul sur hypothèses |
| Besoin de trésorerie maximal, flocage facturé à la marque | environ 4 000 € dans les trois scénarios | Calcul sur hypothèses |

**Le point central.** Avec le flocage « compris » et des contrats de 6 mois, le véhicule moyen **perd de l'argent** s'il n'est pas renouvelé (−71 € sur 6 mois). La croissance consomme alors de la trésorerie pendant 17 à 19 mois, et **aucun des trois scénarios n'est remboursé à 24 mois**. Si le flocage est facturé à la marque à la commande, le projet se finance presque seul.

**Ce qu'il faut pour démarrer.**

1. Une identité légale complète : numéro BCE, adresse, téléphone, régime TVA, comptable (section 8).
2. **Deux devis de floqueurs** : c'est la donnée qui manque le plus.
3. Une décision sur le flocage : compris ou facturé à part (section 9, décision 1).
4. Environ 2 312 € d'investissements de départ (hypothèse) et 237 € par mois de coûts fixes.
5. Une enveloppe de trésorerie décidée à l'avance, avec un critère d'arrêt (section 9).

---

## 2. Marché belge

### 2.1 Publicité extérieure

| Donnée | Chiffre | Source et réserve |
| --- | --- | --- |
| Publicité extérieure (OOH), Belgique et Luxembourg, 2025 | **158 millions €**, +13 % sur un an | UMA, Benchmark OOH 2025, cité dans une publication LinkedIn [S1]. Rapport UMA non consulté : **à vérifier**. |
| Même marché selon Statista | ≈ 380 millions € en 2023 ; 161,8 millions $ en 2024 dans une autre série | [S2]. Périmètres différents : **non comparable** au chiffre UMA. |
| Part du digital dans l'OOH | « juste sous 30 % » au 1er semestre 2024 (UMA) ; 37 % selon une autre source non datée | [S3], [S4]. Les deux sources divergent. |
| Part du digital dans tout le marché publicitaire belge | plus de 40 % pour la première fois | UMA et UBA, cités par The Brussels Times [S5] |
| Taille du marché de la publicité **sur véhicules** en Belgique | **non trouvé** | — |
| Prix d'une campagne de publicité sur bus, tram ou taxi en Belgique | **non trouvé** | — |

Lecture : la publicité extérieure belge pèse de l'ordre de 150 à 400 millions € par an selon la source. Ads Auto vise une niche de ce marché. **Je ne chiffre pas cette niche** : aucune source ne le permet.

### 2.2 Parc de véhicules (l'offre possible)

| Donnée | Chiffre | Source |
| --- | --- | --- |
| Voitures particulières en Belgique, au 1/8/2026 | 6 201 805 | Statbel, repris par Forum for the Future [S6] |
| Parc total, motos comprises, au 1/8/2026 | 8 165 971 | [S6] |
| Véhicules utilitaires pour le transport de marchandises | « plus d'un million » ; 986 069 cité pour 2024 | [S6] ; second chiffre lu dans un extrait de presse, page exacte non confirmée |
| Bruxelles : voitures par ménage | 0,55 ; 56 % des ménages sans voiture en 2024 | Belga [S7], VRT [S7] |
| Nombre de camionnettes en Région bruxelloise | **non trouvé** | À relever dans les tableaux Statbel |

Lecture : l'offre de véhicules n'est pas le facteur limitant en Belgique. À Bruxelles, les voitures de particuliers sont moins nombreuses qu'ailleurs : les véhicules de sociétés (artisans, livreurs) restent la cible la plus logique.

### 2.3 Concurrents et modèles comparables

| Acteur | Pays | Modèle | Chiffres relevés | Source |
| --- | --- | --- | --- | --- |
| **Uber (campagne sur les véhicules de ses chauffeurs)** | Belgique | Autocollants sur les véhicules des chauffeurs | **175 € par mois et par véhicule**, hors TVA, pour chaque mois avec au moins 100 courses | Page de l'offre Uber [S8] |
| MobilAd | Belgique | Régie visant les automobilistes : « Truck Media », parkings, pompes | Prix : non trouvé | Fiche Trustpilot [S19] |
| Cars4Publicity | Belgique | Société inscrite à la BCE ; activité **non vérifiée** | — | [S19] |
| Plateforme belge avec kilomètres prouvés par GPS sur des véhicules de tiers | Belgique | — | **non trouvé** (cela ne prouve pas qu'il n'y en a pas) | — |
| Wrapify | États-Unis | Voitures de particuliers, suivi par application | Annonceur : 5 000 à 6 000 $ par mois pour 10 véhicules sur 12 semaines, soit **500 à 600 $ par véhicule et par mois** (calcul). Conducteur : 196 à 452 $ par mois selon la couverture | Page tarifaire Wrapify [S9] ; guides [S10] |
| Carvertise | États-Unis | Voitures de particuliers | Conducteur : 100 à 300 $ par mois. Prix annonceur : non trouvé | Guides [S10] |
| Adverttu, devenu Drovo | Royaume-Uni | Voitures de particuliers et VTC | Conducteur : jusqu'à 150 £ par mois. **Le client paie le graphisme et la pose.** | Presse [S11] |
| Car Quids | Royaume-Uni | Voitures de particuliers | Conducteur : 100 à 200 £ par mois | Presse [S11] |
| Pub-Car | France | Autocollants sur voitures de particuliers | Conducteur : 60 € (un côté), 70 € (un côté + vitre arrière), 80 € (deux côtés), 100 € (deux côtés + vitre arrière) par mois | The Connexion [S12] |
| Loopicom | France | Idem | Conducteur : 50 € par mois au minimum, campagnes de 1 à 3 mois | [S12] |
| HaulerAds, Truckable | Canada, États-Unis | Publicité sur camions avec mesure de l'audience | Prix : non trouvé | [S21] |

Quatre enseignements :

1. **Le prix de 249 € est bas** face au seul prix annonceur trouvé (Wrapify, 500 à 600 $ par voiture). Mais c'est un marché américain et une seule source.
2. **La rémunération proposée aux propriétaires est dans la norme** : 50 à 100 € par mois en France pour une voiture, 175 € chez Uber en Belgique pour un chauffeur professionnel.
3. **Au Royaume-Uni, la pose est payée par le client**, pas par la plateforme. C'est le point qui pèse le plus sur la trésorerie d'Ads Auto (section 6).
4. **Le secteur est fragile** : un guide français signale des régies disparues, dont Yocar, liquidée [S12]. Un mémoire de l'UCLouvain pose la question « la publicité rémunérée sur les véhicules des particuliers est-elle un business viable ? » [S20]. Je n'ai pas pu lire ses conclusions.

Point de vigilance réglementaire : en France, la publicité sur véhicules est encadrée [S12]. En Belgique, plusieurs communes bruxelloises taxent les véhicules publicitaires (`statut-et-tva.md` § 3.3). Montants et redevable : **non vérifiés**.

---

## 3. Offre et prix

### 3.1 Ce qui est vendu aujourd'hui

| Élément | Valeur | Source |
| --- | --- | --- |
| Formule Essentiel | 249 € HTVA par véhicule et par mois, quel que soit le véhicule | `.do/app.yaml`, `src/lib/plans.ts` |
| Contenu | Panneaux floqués, suivi GPS par l'application, tableau de bord, rapport du lundi | `src/lib/plans.ts` |
| Durées | 1, 3, 6 ou 12 mois | `MONTH_OPTIONS` |
| Flocage | Compris, posé sous 21 jours après paiement | `WRAP_DELAY_DAYS`, site |
| Pro GPS (boîtier) | 349 € dans le code, **non vendu** | `src/lib/plans.ts` |
| Rémunération propriétaire | Simulateur : camionnette 60 € + 0,015 € par km ; camion 110 € + 0,025 € par km ; facteur ville. **Aucune grille pour la voiture.** | `earnings.ts`, grille non validée |

### 3.2 Proposition : un prix par type de véhicule et par emplacement

Principe proposé : **prix mensuel = socle par véhicule + prix de chaque emplacement choisi.** Le socle couvre le suivi GPS, le tableau de bord et la gestion. Minimum : 2 emplacements, dont au moins un flanc ou l'arrière.

**Grille de prix proposée (H1), en € HTVA par mois**

| Véhicule | Socle | Flanc (chacun) | Arrière | Capot ou cabine | Vitre arrière | **2 flancs** | **Complet** |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Voiture | 49 | 50 | 40 | 30 | 30 | **149** | **249** |
| Camionnette | 49 | 100 | 70 | 30 | 50 | **249** | **399** |
| Camion | 49 | 150 | 130 | 70 | — | **349** | **549** |

Pourquoi ces niveaux :

- **Camionnette à 2 flancs = 249 €.** C'est le prix actuel. Rien ne change pour l'offre déjà affichée (« panneaux floqués »).
- **Voiture à 2 flancs = 149 €**, soit 60 % du prix d'une camionnette. La surface est plus petite, mais les coûts par véhicule ne baissent pas en proportion (rémunération minimale du propriétaire, suivi, gestion). En dessous de 149 €, une campagne de 6 mois ne couvre plus le flocage (plancher : 113 € sur 6 mois, tableau 4.3).
- **Voiture complète = 249 €.** Le prix reste sous le seul repère annonceur trouvé (500 à 600 $ chez Wrapify [S9]).
- **Complet = environ 1,6 fois le prix de 2 flancs.** Le supplément doit payer un flocage beaucoup plus cher (H3).
- Le prix du camion est le moins étayé : la surface va « jusqu'à 20 m² » (commentaire de `earnings.ts`), mais je n'ai trouvé aucun prix de marché.

### 3.3 Rémunération du propriétaire (H2)

Principe proposé : **l'estimation du simulateur vaut pour 2 emplacements. Chaque emplacement en plus ajoute un supplément fixe.** Le bonus kilométrique du simulateur reste inchangé.

| Véhicule | 2 emplacements (milieu de fourchette, Bruxelles, 400 km par semaine) | Arrière en plus | Capot ou cabine en plus | Vitre arrière en plus | **Complet** | Origine |
| --- | --- | --- | --- | --- | --- | --- |
| Voiture | 50 € | +15 € | +10 € | +10 € | **85 €** | **Nouvelle grille à créer** : base 30 € + 0,010 € par km (fourchette 45 à 55 €). Repères : 50 à 100 € en France [S12] |
| Camionnette | 95 € | +25 € | +10 € | +10 € | **140 €** | Simulateur actuel : fourchette 85 à 105 € (`modele.md`) |
| Camion | 170 € | +50 € | +20 € | — | **240 €** | Simulateur actuel : fourchette 150 à 185 € |

- Ces montants sont des **hypothèses**, pas des offres. Le site interdit de promettre un revenu garanti (`brand.md`).
- La part du prix reversée va de 34 % (voiture) à 49 % (camion à 2 flancs). **Le camion reverse trop** : soit son prix monte, soit sa grille baisse. À arbitrer.

### 3.4 Coût du flocage (H3) : aucun devis à ce jour

| Véhicule | 2 emplacements | Complet | Repères publics (France, TVA non précisée) |
| --- | --- | --- | --- |
| Voiture | 350 € | 1 300 € | Semi-covering : 500 à 1 200 € ; covering complet d'une citadine : 1 500 à 3 000 € [S13] |
| Camionnette | 800 € | 2 500 € | Marquage partiel : 900 à 1 500 € ; utilitaire moyen : 400 à 3 500 € ; fourgon long complet : 3 500 à 5 000 € [S13] |
| Camion | 1 500 € | 3 000 € | Non trouvé |

- Ces montants comprennent conception, impression, pose et retrait. Ce sont des **hypothèses à remplacer par 2 devis de floqueurs bruxellois**. Prix belges : **non trouvés**.
- `modele.md` retient 1 500 € pour un flocage complet de camionnette. Les repères publics sont plus hauts : je retiens 2 500 € ici et je montre la sensibilité (tableau 4.4).

### 3.5 Deux façons de facturer le flocage

| | Option A : flocage compris (site actuel) | Option B : frais de pose facturés à la commande |
| --- | --- | --- |
| Ce que paie la marque | Le prix mensuel seulement | Le prix mensuel + le coût du flocage, une fois |
| Durée minimale rentable | 6 à 12 mois selon le véhicule | 1 mois |
| Trésorerie | Ads Auto avance le flocage | La marque le paie avant la pose |
| Risque commercial | Faible : offre simple | Plus fort : ticket d'entrée plus élevé. Contredit « flocage compris » sur le site |
| Pratique observée | Site Ads Auto | Adverttu au Royaume-Uni [S11] |

**Recommandation `finance`** : option B pour tout contrat de moins de 12 mois et pour tout flocage complet. Option A possible pour 2 emplacements sur 12 mois. Variante intermédiaire : la marque paie la moitié du flocage. **Décision du fondateur** (section 9).

---

## 4. Économie par véhicule

Formule : **contribution par mois = prix − rémunération du propriétaire − frais Stripe.** La marge d'une campagne = contribution × durée − flocage. Régime : assujetti à la TVA (TVA récupérée).

Frais Stripe (H4) : carte européenne 1,5 % + 0,25 €, plus 0,7 % pour les abonnements [tarif public, `statut-et-tva.md`]. Ils se calculent **sur le montant TVA comprise**. Sur 249 € HTVA (301,29 € TVAC), cela fait 6,88 € et non 5,73 €. `modele.md` est corrigé sur ce point (version 2).

### 4.1 Par véhicule et par formule

| Véhicule et formule | Prix proposé | Rémunération propriétaire | Part du prix | Frais Stripe | Contribution par mois | Flocage (hypothèse) | Mois pour amortir | Durée minimale rentable |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Voiture, 2 emplacements | 149 € | 50 € | 34 % | 4,22 € | 94,78 € | 350 € | 3,7 | 4 mois, donc contrat de 6 mois |
| Voiture, complet | 249 € | 85 € | 34 % | 6,88 € | 157,12 € | 1 300 € | 8,3 | 9 mois, donc contrat de 12 mois |
| Camionnette, 2 emplacements | 249 € | 95 € | 38 % | 6,88 € | 147,12 € | 800 € | 5,4 | 6 mois, donc contrat de 6 mois |
| Camionnette, complet | 399 € | 140 € | 35 % | 10,87 € | 248,13 € | 2 500 € | 10,1 | 11 mois, donc contrat de 12 mois |
| Camion, 2 emplacements | 349 € | 170 € | 49 % | 9,54 € | 169,46 € | 1 500 € | 8,9 | 9 mois, donc contrat de 12 mois |
| Camion, complet | 549 € | 240 € | 44 % | 14,86 € | 294,14 € | 3 000 € | 10,2 | 11 mois, donc contrat de 12 mois |

### 4.2 Marge d'une campagne selon la durée, flocage compris (option A)

| Véhicule et formule | 1 mois | 3 mois | 6 mois | 12 mois |
| --- | --- | --- | --- | --- |
| Voiture, 2 emplacements | −255 € | −66 € | +219 € | +787 € |
| Voiture, complet | −1 143 € | −829 € | −357 € | +585 € |
| Camionnette, 2 emplacements | −653 € | −359 € | +83 € | +965 € |
| Camionnette, complet | −2 252 € | −1 756 € | −1 011 € | +478 € |
| Camion, 2 emplacements | −1 331 € | −992 € | −483 € | +534 € |
| Camion, complet | −2 706 € | −2 118 € | −1 235 € | +530 € |

Lecture :

- **Un mois perd de l'argent partout. Trois mois aussi.**
- **Six mois ne sont rentables que pour 2 emplacements sur voiture ou camionnette**, et de peu pour la camionnette (+83 €).
- Tout le reste demande **12 mois**.

Même tableau si le flocage est facturé à la marque (option B) :

| Véhicule et formule | 1 mois | 3 mois | 6 mois | 12 mois |
| --- | --- | --- | --- | --- |
| Voiture, 2 emplacements | +95 € | +284 € | +569 € | +1 137 € |
| Voiture, complet | +157 € | +471 € | +943 € | +1 885 € |
| Camionnette, 2 emplacements | +147 € | +441 € | +883 € | +1 765 € |
| Camionnette, complet | +248 € | +744 € | +1 489 € | +2 978 € |
| Camion, 2 emplacements | +169 € | +508 € | +1 017 € | +2 034 € |
| Camion, complet | +294 € | +882 € | +1 765 € | +3 530 € |

### 4.3 Prix plancher par mois, flocage compris (pour `deals`)

Prix minimum HTVA = rémunération + frais Stripe + flocage ÷ durée, arrondi à l'euro supérieur. Il ne couvre **ni les coûts fixes ni la publicité**.

| Véhicule et formule | 3 mois | 6 mois | 12 mois |
| --- | --- | --- | --- |
| Voiture, 2 emplacements | 171 € | 113 € | 84 € |
| Voiture, complet | 526 € | 309 € | 201 € |
| Camionnette, 2 emplacements | 369 € | 236 € | 169 € |
| Camionnette, complet | 985 € | 568 € | 360 € |
| Camion, 2 emplacements | 680 € | 430 € | 305 € |
| Camion, complet | 1 255 € | 755 € | 505 € |

### 4.4 Sensibilité au coût du flocage (camionnette, 2 emplacements, 249 €)

| Flocage (hypothèse) | 1 mois | 3 mois | 6 mois | 12 mois | Mois pour amortir |
| --- | --- | --- | --- | --- | --- |
| 400 € | −253 € | +41 € | +483 € | +1 365 € | 2,7 |
| 800 € | −653 € | −359 € | +83 € | +965 € | 5,4 |
| 1 500 € | −1 353 € | −1 059 € | −617 € | +265 € | 10,2 |
| 2 500 € | −2 353 € | −2 059 € | −1 617 € | −735 € | 17,0 |

Chaque tranche de 100 € sur le devis de flocage déplace l'amortissement d'environ 0,7 mois. **Le devis du floqueur décide de la rentabilité plus que le prix.**

---

## 5. Coûts fixes et investissements de départ

### 5.1 Coûts fixes mensuels (H10)

| Poste | € par mois HTVA | Source ou statut |
| --- | --- | --- |
| DigitalOcean App Platform (1 vCPU, 1 Go, `apps-s-1vcpu-1gb-fixed`) | 9,20 | hypothèse de change 1 $ = 0,92 € ; prix public 10 $ [S14] |
| DigitalOcean Managed PostgreSQL (1 Go) | 13,94 | prix public 15,15 $ [S15] ; `INFRA.md` dit « ≈ 15 $ » |
| SendGrid Essentials | 18,35 | prix public 19,95 $ [S16] ; plan gratuit devenu un essai de 60 jours selon [S16] |
| Auth0 | 0,00 | gratuit jusqu'à 25 000 utilisateurs actifs par mois [S17] |
| Metricool | 0,00 | plan gratuit [S18] ; plan payant (environ 16 € à 25 $ par mois selon [S18]) si la marque Ads Auto l'exige : à vérifier |
| Google Workspace Business Starter (1 utilisateur) | 6,80 | 6,80 € par utilisateur, engagement annuel (`statut-et-tva.md` § 5.4) |
| Domaine adsauto.be | 1,00 | **hypothèse** (≈ 12 € par an) : prix Infomaniak non relevé |
| Outil de facturation Peppol | 15,00 | **hypothèse** : outil à choisir avec le comptable |
| Comptable | 100,00 | **hypothèse** (1 200 € par an) : à remplacer par une offre |
| Assurance RC exploitation et professionnelle | 40,00 | **hypothèse** : à faire chiffrer par un courtier |
| Cotisation INASTI provisoire | 32,84 | 98,51 € par trimestre (INASTI 2026, `statut-et-tva.md` § 4.1) |
| **Total coûts fixes** | **237,13** | dont outils 49,29 € et autres 187,84 € |

À relever en plus, **non inclus** :

- **Abonnement Claude** (le projet est construit et piloté avec Claude Code) : montant non relevé, à lire sur la facture.
- DigitalOcean Spaces (5 $ par mois [S14]) : non activé aujourd'hui (`.do/app.yaml`).
- Stripe : pas d'abonnement, seulement des frais par paiement (déjà dans la marge).
- Publicité : comptée à part, par scénario (H9).
- Taxes communales sur les véhicules publicitaires : non chiffrées (section 8).

Repère : chaque tranche de 100 € de coûts fixes en plus demande 1,5 véhicule de plus au seuil de rentabilité.

### 5.2 Investissements de départ (H13)

| Poste | Montant | Source ou statut |
| --- | --- | --- |
| Inscription à la BCE par un guichet d'entreprises | 111,50 € | business.belgium.be (`statut-et-tva.md` § 2) |
| Activation de la TVA | 0 € en ligne | Idem |
| Relecture juridique : conditions générales, conventions, confidentialité, 11 points de `regles-envoi.md` | 1 500 € | **Hypothèse** : à faire chiffrer |
| Flocage d'un véhicule de démonstration (2 emplacements, voiture) | 350 € | **Hypothèse** H3 |
| Photos réelles pour le site | 150 € | **Hypothèse** |
| Divers (déplacements, impressions) | 200 € | **Hypothèse** |
| **Total** | **2 311,50 €** | |

Non inclus : dépôt de marque Benelux (facultatif, tarif non relevé) ; déclaration d'insaisissabilité devant notaire (tarif non relevé).

---

## 6. Plan sur 24 mois, trois scénarios

M1 = décembre 2026. M24 = novembre 2028.

### 6.1 Hypothèses

| N° | Hypothèse | Prudent | Central | Ambitieux |
| --- | --- | --- | --- | --- |
| H1 à H4 | Prix, rémunérations, flocage, frais Stripe | Sections 3 et 4, identiques dans les trois scénarios | | |
| H5 | Répartition des nouveaux véhicules | 50 % camionnette 2 flancs, 25 % voiture 2 flancs, 10 % camion 2 flancs, 10 % camionnette complète, 5 % voiture complète. Prix moyen : 249,00 € ; rémunération moyenne : 95,25 € | | |
| H6 | Durée des contrats | 6 mois pour 2 emplacements, 12 mois pour un flocage complet | | |
| H7 | Part des contrats renouvelés à l'échéance, sans nouveau flocage | 30 % | 50 % | 60 % |
| H8 | Nouveaux véhicules mis en campagne par mois | 0 jusqu'à M4 ; 1 de M5 à M12 ; 2 de M13 à M24 | 2 de M4 à M9 ; 4 de M10 à M15 ; 6 de M16 à M24 | 3 de M3 à M6 ; 6 de M7 à M12 ; 10 de M13 à M18 ; 15 de M19 à M24 |
| H9 | Budget publicité par mois | 100 € | 300 € ; 500 € dès M10 | 600 € ; 1 000 € dès M7 ; 1 500 € dès M13 |
| H10 | Coûts fixes | 237,13 € par mois, constants | | |
| H11 | Calendrier de trésorerie | Le flocage est payé le mois qui précède le démarrage. La marque paie chaque mois à partir du démarrage. Le propriétaire est payé chaque mois. | | |
| H12 | TVA | Assujetti, déclarations trimestrielles payées le mois suivant ; 70 % des rémunérations portent 21 % de TVA (propriétaires sociétés) ; un crédit de TVA est reporté, pas remboursé | | |
| H13 | Investissements de départ | 2 311,50 € payés avant M1 | | |
| H14 | Fondateur | **Non rémunéré.** Le résultat s'entend avant impôt et avant cotisations sociales autres que la cotisation provisoire | | |
| H15 | Non modélisés | Impayés, véhicules retirés en cours de contrat, flocages à refaire, taxes communales | | |
| H16 | Change | 1 $ = 0,92 € | | |
| H17 | Acquisition des marques | 3 véhicules par contrat ; 5 % des marques contactées signent | | |

Deux précisions :

- Le « résultat » est calculé **en trésorerie** : le flocage est compté quand il est payé. Un comptable pourrait l'étaler sur la durée du contrat (à valider).
- Le code prévoit que la marque paie **avant** la pose (`WRAP_DELAY_DAYS`). Si le premier mois est bien encaissé à la signature, le besoin de trésorerie baisse d'environ un mois de prix par véhicule. H11 est donc prudente.

### 6.2 Synthèse des trois scénarios (flocage compris, option A)

| | Prudent | Central | Ambitieux |
| --- | --- | --- | --- |
| Nouveaux véhicules, année 1 / année 2 | 8 / 24 | 24 / 66 | 48 / 150 |
| Véhicules en campagne, M12 / M24 | 6,8 / 17,7 | 21,4 / 59,5 | 43,9 / 147,1 |
| Chiffre d'affaires HTVA, année 1 / année 2 | 8 551 € / 42 973 € | 24 218 € / 131 383 € | 54 412 € / 292 657 € |
| Résultat, année 1 / année 2 | −8 523 € / −1 435 € | −19 420 € / 4 132 € | −35 575 € / 4 579 € |
| Résultat cumulé à M24 (investissements compris) | −12 270 € | −17 599 € | −33 308 € |
| **Besoin de trésorerie maximal** | **14 762 €** (M17) | **28 326 €** (M17) | **48 167 €** (M19) |
| Premier mois durablement positif | M19 (juin 2028) | M19 (juin 2028) | M20 (juil. 2028) |
| TVA restant due après M24 | 541 € | 2 135 € | 5 031 € |

### 6.3 Véhicules en campagne et trésorerie cumulée, mois par mois

Trésorerie cumulée = résultats cumulés − investissements de départ ± TVA en transit. Elle part de 0 € : c'est donc l'argent que le fondateur doit avoir apporté.

| Mois | | Prudent : véhicules | Prudent : trésorerie | Central : véhicules | Central : trésorerie | Ambitieux : véhicules | Ambitieux : trésorerie |
| --- | --- | --- | --- | --- | --- | --- | --- |
| M1 | déc. 2026 | 0,0 | −2 673 € | 0,0 | −2 873 € | 0,0 | −3 173 € |
| M2 | janv. 2027 | 0,0 | −3 034 € | 0,0 | −3 434 € | 0,0 | −7 492 € |
| M3 | févr. 2027 | 0,0 | −3 395 € | 0,0 | −6 300 € | 3,0 | −11 255 € |
| M4 | mars 2027 | 0,0 | −4 909 € | 2,0 | −8 796 € | 6,0 | −14 463 € |
| M5 | avr. 2027 | 1,0 | −6 238 € | 4,0 | −10 922 € | 9,0 | −17 115 € |
| M6 | mai 2027 | 2,0 | −7 381 € | 6,0 | −12 677 € | 12,0 | −22 670 € |
| M7 | juin 2027 | 3,0 | −8 340 € | 8,0 | −14 063 € | 18,0 | −27 513 € |
| M8 | juil. 2027 | 4,0 | −9 113 € | 10,0 | −15 077 € | 24,0 | −31 246 € |
| M9 | août 2027 | 5,0 | −9 701 € | 12,0 | −18 027 € | 29,0 | −34 041 € |
| M10 | sept. 2027 | 6,0 | −10 104 € | 15,2 | −20 580 € | 34,0 | −35 898 € |
| M11 | oct. 2027 | 6,4 | −10 422 € | 18,3 | −22 536 € | 38,9 | −36 816 € |
| M12 | nov. 2027 | 6,8 | −11 809 € | 21,4 | −23 896 € | 43,9 | −41 407 € |
| M13 | déc. 2027 | 8,2 | −12 927 € | 24,6 | −24 660 € | 51,9 | −44 993 € |
| M14 | janv. 2028 | 9,6 | −13 775 € | 27,8 | −24 827 € | 59,8 | −47 073 € |
| M15 | févr. 2028 | 11,0 | −14 354 € | 30,9 | −26 703 € | 67,0 | −47 800 € |
| M16 | mars 2028 | 12,4 | −14 663 € | 34,6 | −27 869 € | 74,2 | −47 175 € |
| M17 | avr. 2028 | 13,6 | −14 762 € | 38,4 | −28 326 € | 81,3 | −45 197 € |
| M18 | mai 2028 | 14,7 | −14 650 € | 42,1 | −28 073 € | 88,5 | −47 629 € |
| M19 | juin 2028 | 15,2 | −14 429 € | 45,8 | −27 111 € | 98,5 | −48 167 € |
| M20 | juil. 2028 | 15,7 | −14 099 € | 49,5 | −25 439 € | 108,5 | −47 320 € |
| M21 | août 2028 | 16,3 | −13 659 € | 53,2 | −23 058 € | 118,2 | −44 130 € |
| M22 | sept. 2028 | 16,8 | −13 109 € | 55,3 | −20 260 € | 127,8 | −39 108 € |
| M23 | oct. 2028 | 17,3 | −12 479 € | 57,4 | −19 095 € | 137,5 | −36 963 € |
| M24 | nov. 2028 | 17,7 | −11 729 € | 59,5 | −15 465 € | 147,1 | −28 276 € |

### 6.4 Détail par trimestre

Montants en euros HTVA. Marge = chiffre d'affaires − rémunérations − frais Stripe − flocage payé. Résultat = marge − coûts fixes − publicité.

**Scénario prudent**

| Période | Nouveaux véhicules | Véhicules en campagne (fin) | Chiffre d'affaires | Rémunérations | Frais Stripe | Flocage payé | Marge | Coûts fixes + publicité | Résultat | Résultat cumulé | Trésorerie (fin) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| T1 (M1 à M3) | 0 | 0,0 | 0 | 0 | 0 | 0 | 0 | 1 011 | −1 011 | −3 323 | −3 395 |
| T2 (M4 à M6) | 2 | 2,0 | 747 | 286 | 21 | 2 858 | −2 417 | 1 011 | −3 428 | −6 751 | −7 381 |
| T3 (M7 à M9) | 3 | 5,0 | 2 988 | 1 143 | 83 | 2 858 | −1 095 | 1 011 | −2 106 | −8 858 | −9 701 |
| T4 (M10 à M12) | 3 | 6,8 | 4 816 | 1 839 | 133 | 3 810 | −966 | 1 011 | −1 977 | −10 835 | −11 809 |
| T5 (M13 à M15) | 6 | 11,0 | 7 312 | 2 782 | 202 | 5 715 | −1 387 | 1 011 | −2 398 | −13 233 | −14 354 |
| T6 (M16 à M18) | 6 | 14,7 | 10 321 | 3 925 | 285 | 5 715 | 397 | 1 011 | −615 | −13 848 | −14 650 |
| T7 (M19 à M21) | 6 | 16,3 | 12 037 | 4 570 | 332 | 5 715 | 1 420 | 1 011 | 408 | −13 439 | −13 659 |
| T8 (M22 à M24) | 6 | 17,7 | 13 303 | 5 040 | 367 | 5 715 | 2 181 | 1 011 | 1 170 | −12 270 | −11 729 |
| **Année 1** | **8** | **6,8** | **8 551** | **3 267** | **236** | **9 525** | **−4 478** | **4 046** | **−8 523** | **−10 835** | **−11 809** |
| **Année 2** | **24** | **17,7** | **42 973** | **16 317** | **1 186** | **22 860** | **2 610** | **4 046** | **−1 435** | **−12 270** | **−11 729** |
| **24 mois** | **32** | **17,7** | **51 524** | **19 584** | **1 423** | **32 385** | **−1 867** | **8 091** | **−9 958** | **−12 270** | **−11 729** |

**Scénario central**

| Période | Nouveaux véhicules | Véhicules en campagne (fin) | Chiffre d'affaires | Rémunérations | Frais Stripe | Flocage payé | Marge | Coûts fixes + publicité | Résultat | Résultat cumulé | Trésorerie (fin) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| T1 (M1 à M3) | 0 | 0,0 | 0 | 0 | 0 | 1 905 | −1 905 | 1 611 | −3 516 | −5 828 | −6 300 |
| T2 (M4 à M6) | 6 | 6,0 | 2 988 | 1 143 | 83 | 5 715 | −3 953 | 1 611 | −5 564 | −11 392 | −12 677 |
| T3 (M7 à M9) | 6 | 12,0 | 7 470 | 2 858 | 206 | 7 620 | −3 214 | 1 611 | −4 825 | −16 217 | −18 027 |
| T4 (M10 à M12) | 12 | 21,4 | 13 760 | 5 253 | 380 | 11 430 | −3 303 | 2 211 | −5 514 | −21 732 | −23 896 |
| T5 (M13 à M15) | 12 | 30,9 | 20 954 | 7 989 | 579 | 13 335 | −948 | 2 211 | −3 160 | −24 891 | −26 703 |
| T6 (M16 à M18) | 18 | 42,1 | 29 052 | 11 066 | 802 | 17 145 | 40 | 2 211 | −2 172 | −27 063 | −28 073 |
| T7 (M19 à M21) | 18 | 53,2 | 37 603 | 14 312 | 1 038 | 17 145 | 5 107 | 2 211 | 2 896 | −24 167 | −23 058 |
| T8 (M22 à M24) | 18 | 59,5 | 43 774 | 16 641 | 1 209 | 17 145 | 8 779 | 2 211 | 6 568 | −17 599 | −15 465 |
| **Année 1** | **24** | **21,4** | **24 218** | **9 254** | **669** | **26 670** | **−12 374** | **7 046** | **−19 420** | **−21 732** | **−23 896** |
| **Année 2** | **66** | **59,5** | **131 383** | **50 008** | **3 628** | **64 770** | **12 978** | **8 846** | **4 132** | **−17 599** | **−15 465** |
| **24 mois** | **90** | **59,5** | **155 601** | **59 261** | **4 297** | **91 440** | **603** | **15 891** | **−15 288** | **−17 599** | **−15 465** |

**Scénario ambitieux**

| Période | Nouveaux véhicules | Véhicules en campagne (fin) | Chiffre d'affaires | Rémunérations | Frais Stripe | Flocage payé | Marge | Coûts fixes + publicité | Résultat | Résultat cumulé | Trésorerie (fin) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| T1 (M1 à M3) | 3 | 3,0 | 747 | 286 | 21 | 5 715 | −5 274 | 2 511 | −7 786 | −10 097 | −11 255 |
| T2 (M4 à M6) | 9 | 12,0 | 6 723 | 2 572 | 186 | 11 430 | −7 465 | 2 511 | −9 976 | −20 073 | −22 670 |
| T3 (M7 à M9) | 18 | 29,0 | 17 692 | 6 766 | 489 | 17 145 | −6 707 | 3 711 | −10 419 | −30 492 | −34 041 |
| T4 (M10 à M12) | 18 | 43,9 | 29 250 | 11 170 | 808 | 20 955 | −3 683 | 3 711 | −7 394 | −37 886 | −41 407 |
| T5 (M13 à M15) | 30 | 67,0 | 44 928 | 17 136 | 1 241 | 28 575 | −2 024 | 5 211 | −7 235 | −45 121 | −47 800 |
| T6 (M16 à M18) | 30 | 88,5 | 61 455 | 23 427 | 1 697 | 33 338 | 2 994 | 5 211 | −2 218 | −47 339 | −47 629 |
| T7 (M19 à M21) | 45 | 118,2 | 82 049 | 31 261 | 2 266 | 42 862 | 5 659 | 5 211 | 448 | −46 891 | −44 130 |
| T8 (M22 à M24) | 45 | 147,1 | 104 225 | 39 689 | 2 878 | 42 862 | 18 795 | 5 211 | 13 584 | −33 308 | −28 276 |
| **Année 1** | **48** | **43,9** | **54 412** | **20 793** | **1 503** | **55 245** | **−23 129** | **12 446** | **−35 575** | **−37 886** | **−41 407** |
| **Année 2** | **150** | **147,1** | **292 657** | **111 513** | **8 082** | **147 638** | **25 424** | **20 846** | **4 579** | **−33 308** | **−28 276** |
| **24 mois** | **198** | **147,1** | **347 069** | **132 306** | **9 586** | **202 882** | **2 295** | **33 291** | **−30 996** | **−33 308** | **−28 276** |

### 6.5 Ce que change la façon de facturer le flocage

| Variante (mêmes volumes) | | Prudent | Central | Ambitieux |
| --- | --- | --- | --- | --- |
| A. Flocage compris, contrats de 6 mois (base) | Besoin de trésorerie maximal | 14 762 € (M17) | 28 326 € (M17) | 48 167 € (M19) |
| | Résultat cumulé à M24 | −12 270 € | −17 599 € | −33 308 € |
| | Premier mois durablement positif | M19 | M19 | M20 |
| C. Flocage compris, engagement de 12 mois pour tous | Besoin de trésorerie maximal | 12 840 € (M15) | 23 760 € (M16) | 42 920 € (M14) |
| | Résultat cumulé à M24 | −4 190 € | −812 € | −3 816 € |
| | Premier mois durablement positif | M16 | M17 | M19 |
| B. Flocage facturé à la marque à la commande | Besoin de trésorerie maximal | 3 933 € (M5) | 4 186 € (M4) | 4 340 € (M3) |
| | Résultat cumulé à M24 | 20 115 € | 73 841 € | 169 575 € |
| | Premier mois durablement positif | M7 | M5 | M4 |

Lecture :

- **Variante A** (site actuel) : le besoin de trésorerie grandit avec le succès. Plus on signe, plus on avance de flocage.
- **Variante C** (12 mois pour tous) : le besoin reste élevé, mais le plan revient presque à l'équilibre à 24 mois.
- **Variante B** (flocage facturé) : le besoin tombe à environ 4 000 €, soit les investissements de départ et les premiers mois de coûts fixes. **Attention : les volumes sont supposés identiques.** Un ticket d'entrée plus élevé fera signer moins de marques. La variante B est donc une borne haute.

### 6.6 Seuil de rentabilité en nombre de véhicules

Nombre de véhicules **en campagne en permanence** pour couvrir les charges du mois. Contribution moyenne avant flocage : 146,87 € par véhicule et par mois (mix H5). Flocage moyen : 952,5 €.

| Durée de vie moyenne d'un flocage | Contribution nette par véhicule et par mois | Coûts fixes seuls (237 €) | + 300 € de publicité (537 €) | + 500 € de publicité (737 €) | + 500 € de publicité + 2 500 € pour le fondateur (3 237 €) |
| --- | --- | --- | --- | --- | --- |
| 6 mois | −11,88 € | jamais | jamais | jamais | jamais |
| 9 mois | 41,04 € | 6 | 14 | 18 | 79 |
| **12 mois** | 67,50 € | **4** | **8** | **11** | **48** |
| 18 mois | 93,95 € | 3 | 6 | 8 | 35 |
| Flocage facturé à la marque | 146,87 € | 2 | 4 | 6 | 23 |

- **Seuil retenu : 11 véhicules** (coûts fixes + 500 € de publicité, flocage amorti sur 12 mois).
- Si les contrats durent 6 mois sans renouvellement, **il n'y a pas de seuil** : chaque véhicule coûte plus qu'il ne rapporte.
- Pour que le fondateur en vive modestement (2 500 € par mois avant impôt et cotisations), il faut **environ 50 véhicules** en campagne en permanence, ou 23 si le flocage est facturé.
- Ce seuil vaut en régime stable. En phase de croissance, le résultat mensuel ne devient positif qu'à M19 dans le scénario central, avec 46 véhicules, parce que chaque nouveau véhicule coûte d'abord un flocage.

### 6.7 Seuils à surveiller

- Franchise TVA : 25 000 € de chiffre d'affaires par an, soit environ 100 véhicules-mois à 249 €. Sur l'année civile 2027 (M2 à M13), le scénario central atteint 30 403 € et la dépasse : cohérent avec le choix « assujetti ».
- Statut complémentaire : au-delà de 17 374,08 € de revenu net par an, les cotisations se calculent comme pour un indépendant à titre principal (INASTI 2026, `statut-et-tva.md` § 4.1).
- Passage en SRL : à étudier avec le comptable dès le scénario central en année 2 (`statut-et-tva.md` § 4.2).

---

## 7. Acquisition

Aucun chiffre réel n'existe : rien n'a encore été envoyé. Tout ce qui suit est **hypothèse**, à remplacer par le bilan de la vague 1.

### 7.1 Propriétaires (l'offre)

| Canal | Rythme | Coût | Statut |
| --- | --- | --- | --- |
| E-mail aux sociétés (adresses génériques de personnes morales seulement) | Vague 1 : 60 sociétés. 10 à 15 nouveaux contacts par jour, puis 20 à 25, puis 30 au maximum | 0 € hors temps du fondateur | Sourcé : `regles-envoi.md` § 5 |
| Terrain et appels (indépendants en personne physique, interdits par e-mail) | Selon le temps du fondateur | Déplacements | Hypothèse |
| Publicité Meta et réseaux sociaux (propriétaires qui s'inscrivent d'eux-mêmes) | Selon le budget | Coût par inscription : **non trouvé**, à mesurer | Hypothèse |
| Taux de réponse à un e-mail froid | **non trouvé** | — | À mesurer sur la vague 1 |

Un propriétaire inscrit ne coûte rien tant qu'il n'est pas en campagne : il n'est payé que floqué. Le risque est ailleurs : **un propriétaire inscrit qui attend trois mois sans campagne se désintéresse**.

### 7.2 Marques (la demande)

| | Prudent | Central | Ambitieux |
| --- | --- | --- | --- |
| Budget publicité, année 1 / année 2 | 1 200 € / 1 200 € | 4 200 € / 6 000 € | 9 600 € / 18 000 € |
| Publicité par nouveau véhicule, année 1 / année 2 | 150 € / 50 € | 175 € / 91 € | 200 € / 120 € |
| Contrats de marque à signer (3 véhicules par contrat), année 1 / année 2 | 3 / 8 | 8 / 22 | 16 / 50 |
| Marques à contacter (5 % de signature), année 1 / année 2 | 60 / 160 | 160 / 440 | 320 / 1 000 |

- Les deux dernières lignes reposent sur H17 (3 véhicules par contrat, 5 % de signature). **Ce taux n'est pas sourcé.**
- Dans le scénario central, il faut contacter 160 marques la première année, soit environ 13 par mois. C'est compatible avec la cadence d'envoi autorisée.
- Les agences peuvent apporter plusieurs marques d'un coup, mais demandent souvent une commission. Recommandation actuelle : aucune commission au lancement (`statut-et-tva.md` § 5.3).

### 7.3 Goulot d'étranglement probable

1. **Les marques, pas les véhicules.** Les comparables paient 50 à 175 € par mois pour attirer des conducteurs : l'offre répond vite. La demande est plus lente : une marque veut des véhicules dans **sa** commune, un prix, une preuve.
2. **Le temps du fondateur.** Il est seul et salarié par ailleurs. Chaque véhicule demande une prise de rendez-vous de pose, des photos, un suivi, un paiement mensuel et une facture. Le scénario ambitieux (15 véhicules nouveaux par mois, 147 en campagne) **n'est pas tenable seul**.
3. **La trésorerie**, si le flocage reste compris (section 6.5).
4. **Le floqueur** : délai promis de 21 jours. Un seul atelier partenaire limite le rythme.

---

## 8. Statut, TVA, assurance, contrats, RGPD

| Sujet | Ce qui existe | Ce qui reste à valider, et par qui |
| --- | --- | --- |
| Statut | Personne physique, indépendant complémentaire. « Ads Auto » est une dénomination commerciale. Le code affiche `COMPANY_KIND = personne-physique`. | Numéro BCE, adresse, téléphone à renseigner. Inscription de la dénomination. Clause d'exclusivité du contrat de travail. **Guichet, comptable.** |
| TVA | Recommandation : **assujetti normal** dès le premier contrat (`statut-et-tva.md` § 1). `COMPANY_VAT_REGIME = assujetti` dans `.do/app.yaml`. | Date d'effet, déclarations trimestrielles, libellés de facture. **Comptable.** |
| Factures | Peppol obligatoire entre entreprises belges depuis le 1/1/2026. Le reçu Stripe ne suffit pas. | Choix de l'outil Peppol, numérotation. **Comptable.** |
| Propriétaires sociétés | Ils facturent Ads Auto, ou autofacturation avec accord écrit. | Convention d'autofacturation, fiche 281.50. **Comptable.** |
| **Propriétaires particuliers** | **Point le plus risqué.** Qualification fiscale inconnue ; précompte mobilier de 30 % possible. Recommandation : entreprises seulement en vague 1. | Avis écrit, voire décision anticipée (SDA). **Comptable.** L'ouverture aux **voitures** rend ce point plus urgent : beaucoup de voitures appartiennent à des particuliers. |
| Véhicules en leasing ou de société | Rien dans les conventions. | Accord écrit du bailleur ou de l'employeur. **Juriste.** |
| Taxes communales | Règlements repérés à Anderlecht, Bruxelles-Ville, Uccle, Woluwe-Saint-Pierre. | Redevable, montant, véhicules visés. **Juriste**, avant de vendre une commune. |
| Assurance | Aucune police souscrite. | RC exploitation et professionnelle ; responsabilité du floqueur ; déclaration à l'assureur du propriétaire. **Courtier.** |
| Contrats | Modèles générés par le site (`src/lib/contract-pdf.ts`), signature électronique simple. | Relecture des conditions générales et des deux conventions. **Juriste.** |
| RGPD | Politique de confidentialité en ligne ; purge GPS à 13 mois et pièces d'identité à 30 jours codées. | Le téléphone suit la personne, pas le véhicule : proportionnalité à vérifier. Hébergement à Londres (décision d'adéquation). Registre des traitements. **Juriste.** |
| Prospection par e-mail | Cadre légal documenté (`regles-envoi.md`). | 11 points ouverts (§ 2.6). **Juriste.** |
| Contenus interdits | Aucune liste. | Alcool, jeux de hasard, tabac, professions réglementées. **Juriste.** |

---

## 9. Risques, décisions, jalons

### 9.1 Risques principaux et parades

| Risque | Effet | Parade |
| --- | --- | --- |
| Le flocage coûte plus cher que prévu | La marge disparaît (tableau 4.4) | 2 devis avant toute vente ; facturer la pose ; 2 emplacements d'abord |
| Les marques ne signent pas, ou seulement pour 1 à 3 mois | Aucun revenu, ou des campagnes à perte | Durée minimale ; frais de pose ; viser une commune à la fois |
| La marque ne renouvelle pas | Le flocage n'est amorti qu'une fois | Rapport du lundi, bilan de fin de campagne, relance un mois avant l'échéance |
| La trésorerie s'épuise en croissance | Arrêt forcé alors que les ventes montent | Enveloppe fixée à l'avance ; flocage facturé ; premier mois encaissé à la signature |
| Fraude ou oubli du suivi GPS | Kilomètres non prouvés, marque mécontente | Alerte « véhicule silencieux » (demandée à `dev`) ; photos mensuelles |
| Requalification fiscale des particuliers | Précompte, amendes, dépense non déductible | Entreprises seulement tant que le comptable n'a pas tranché |
| Taxe communale sur les véhicules publicitaires | Coût imprévu par véhicule | Vérifier avant de vendre une commune |
| Dégât à la peinture au retrait | Réclamation d'un propriétaire, responsabilité illimitée | Assurance, contrat avec le floqueur, photos avant et après |
| Fondateur seul et à temps partiel | Promesse « réponse sous 24 h » non tenue | Limiter le nombre de campagnes ouvertes ; automatiser les paiements |
| Un acteur établi copie l'offre | Perte de l'avantage | Vitesse locale, preuve GPS, relation avec les artisans |

### 9.2 Les 5 décisions à prendre maintenant

1. **Flocage : compris ou facturé à part ?** C'est la décision qui change le plus le plan : besoin de trésorerie de 28 326 € ou d'environ 4 000 € dans le scénario central. Recommandation : frais de pose facturés pour moins de 12 mois et pour tout flocage complet.
2. **Durée minimale.** Recommandation : retirer l'option 1 mois ; 3 mois seulement avec frais de pose ; 6 mois pour 2 emplacements ; 12 mois pour un flocage complet.
3. **Grille par véhicule et par emplacement** (tableau 3.2) **et grille des propriétaires** (tableau 3.3), dont une grille voiture à créer et le cas du camion à arbitrer. À valider **après** les 2 devis de floqueurs.
4. **Statut et périmètre de départ.** Confirmer « assujetti à la TVA », choisir un comptable, renseigner BCE, adresse et téléphone. Décider si les voitures de **particuliers** attendent l'avis du comptable (recommandé) ou non.
5. **Enveloppe et temps.** Combien le fondateur accepte-t-il d'avancer (par exemple 5 000 €, 15 000 € ou 30 000 €) et combien d'heures par semaine ? Ces deux chiffres fixent le scénario réaliste et le critère d'arrêt.

### 9.3 Jalons et critères « on continue / on arrête »

| Échéance | Ce qui doit être fait | On continue si | On arrête ou on change si |
| --- | --- | --- | --- |
| **30 jours** (13/12/2026) | Identité légale complète ; 2 devis de floqueurs reçus ; vague 1 envoyée (60 sociétés propriétaires, 20 marques) | **Au moins 10 véhicules pré-inscrits** de sociétés à Bruxelles **et au moins 3 rendez-vous** avec des marques | Moins de 5 véhicules **et** aucun rendez-vous après 2 vagues : revoir la cible et le message avant toute dépense |
| **90 jours** (11/02/2027) | Première campagne signée ; coût réel du flocage connu ; avis du comptable sur les particuliers | **Au moins 1 contrat payant** (2 véhicules ou plus, 3 mois ou plus, marge positive sur la durée) **et 30 véhicules pré-inscrits** | **Aucun contrat** après 60 marques contactées et 10 rendez-vous : arrêter la formule actuelle, tester une autre offre (frais de pose, autre cible) |
| **180 jours** (12/05/2027) | Premiers renouvellements à négocier ; marge réelle mesurée | **Au moins 6 véhicules en campagne payante** (niveau du scénario central à M6), marge réelle par véhicule positive, trésorerie avancée sous l'enveloppe | **Moins de 2 véhicules payants** (sous le scénario prudent), **ou** enveloppe dépassée : arrêt, ou poursuite seulement avec flocage facturé. Entre 2 et 5 véhicules : continuer en scénario prudent, sans publicité payante |

---

## Vérifications

- Tous les tableaux des sections 4, 5 et 6 sont produits par un script Python, pas calculés à la main. Le script contrôle pour chaque ligne : chiffre d'affaires − rémunérations − Stripe − flocage = marge ; marge − coûts fixes − publicité = résultat ; résultat cumulé à M24 = somme des résultats − investissements.
- Contrôles manuels : 249 − 95 − 6,88 = 147,12 € ; 800 ÷ 147,12 = 5,4 mois ; coûts fixes 9,20 + 13,94 + 18,35 + 6,80 + 1,00 + 15,00 + 100,00 + 40,00 + 32,84 = 237,13 € ; seuil (237,13 + 500) ÷ 67,50 = 10,9, soit 11 véhicules.
- Les grilles de la section 3 sont contrôlées par le script : socle + emplacements = prix « 2 flancs » et « complet ».
- Le simulateur a été recalculé à la main pour Bruxelles et 400 km par semaine : camionnette 85 à 105 €, camion 150 à 185 €.

## Sources web (extraits de résultats de recherche du 13/11/2026, pages non ouvertes)

- [S1] UMA, Benchmark OOH 2025, cité dans une publication LinkedIn : https://be.linkedin.com/in/arnaud-d-842b6482
- [S2] Statista, publicité extérieure en Belgique : https://statista.com/outlook/amo/advertising/out-of-home-advertising/belgium et https://www.statista.com/statistics/694101/ooh-ad-spending-in-belgium (seconde page vue par un miroir universitaire)
- [S3] The Media Leader Belgique, chiffres UMA du 1er semestre 2024 : https://be.themedialeader.com/?p=97589
- [S4] Billups, aperçu du marché belge et luxembourgeois : https://www.billups.com/articles/ooh-advertising-in-belgium-and-luxembourg-an-overview
- [S5] The Brussels Times, part du digital : https://brusselstimes.com/1504453/digital-advertising-accounts-for-over-40-of-belgian-media-advertising-market
- [S6] Forum for the Future, parc de véhicules Statbel au 1/8/2026 : https://blog.forumforthefuture.be/fr/article/pour-la-premiere-fois-plus-de-voitures-hybrides-et-electriques-que-de-vehicules-diesel-en-belgique/32416
- [S7] Belga : https://www.belganewsagency.eu/car-ownership-declines-in-brussels-while-flanders-continues-to-rely-on-cars ; VRT : https://www.vrt.be/vrtnws/nl/2025/09/11/meer-dan-de-helft-van-de-brusselse-gezinnen-bezit-geen-auto-en/
- [S8] Uber Belgique, offre de campagne publicitaire : https://earn.uber.com/fr-BE/offer/jy772r0wc5apvckcryhhw4p6qw
- [S9] Wrapify, offre régionale : https://wrapify.com/regional-always-on ; communiqué : https://newsroom.wrapify.com/?p=71
- [S10] Guides sur Wrapify et Carvertise (page exacte de chaque chiffre non confirmée) : https://sidehusl.com/wrapify/ ; https://sidehusl.com/carvertise/ ; https://dollarsprout.com/get-paid-to-advertise-on-your-car
- [S11] Fleet News (Adverttu) : https://www.fleetnews.co.uk/news/fleet-industry-news/2019/02/22/ad-wrapping-cars-could-cut-lease-costs-by-up-to-90-says-adverttu ; Auto Express (Car Quids) : https://www.autoexpress.co.uk/car-news/consumer-news/87161/drivers-can-earn-200-a-month-with-f1-style-ads-on-their-cars
- [S12] The Connexion (Pub-Car, Loopicom) : https://www.connexionfrance.com/news/how-much-can-you-earn-by-putting-advertising-on-your-car-in-france/788223 ; Roole : https://media.roole.fr/transition/nouveaux-usages/comment-rentabiliser-le-cout-de-sa-voiture ; régies disparues : https://www.lefrugalisme.com/publicite-sur-voiture-remuneree/ (attribution à confirmer) ; règles françaises : https://entreprendre.service-public.fr/vosdroits/F38539
- [S13] Prix de flocage (France) : https://conseils.hellopro.fr/combien-coute-le-flocage-publicitaire-d-un-vehicule-2630.html ; https://www.companeo.com/vehicules-utilitaires-legers/guide/prix-et-avantages-du-flocage-vehicule-utilitaire ; https://auto-max.fr/prix-dun-covering-voiture/
- [S14] DigitalOcean, App Platform : https://docs.digitalocean.com/products/app-platform/details/pricing ; Spaces : https://docs.digitalocean.com/products/spaces/details/pricing
- [S15] DigitalOcean, PostgreSQL géré : https://docs.digitalocean.com/products/databases/postgresql/details/pricing/ (prix lu sur https://www.whtop.com/plans/digitalocean.com/159184)
- [S16] SendGrid (comparateur, pas la page officielle) : https://www.activepieces.com/blog/sendgrid-pricing-2026-plans-free-trial-and-costs
- [S17] Auth0 : https://auth0.com/blog/whatever-you-are-building-auth0-has-a-plan.md ; https://costbench.com/software/identity-access-management/auth0/free-plan/
- [S18] Metricool (comparateurs, pas la page officielle) : https://socialk.it/fr/pricing/metricool ; https://www.socialpilot.co/insights/metricool-pricing
- [S19] MobilAd : https://nl-be.trustpilot.com/review/mobilad.be ; Cars4Publicity : https://busibee.be/en/0839623090-cars4publicity.md
- [S20] UCLouvain, mémoire : https://dial-mem.test.bib.ucl.ac.be/bitstreams/b259c28d-e60c-423d-b185-b585118b1d8a/download
- [S21] HaulerAds : https://www.cengn.ca/information-centre/news/success-stories/haulerads-truck-advertising/ ; Truckable : https://prnewswire.com/news-releases/company-launch--truckable-advertising-on-long-haul-box-trucks--trailers-302036252.html

Sources internes : `team/finance/modele.md`, `team/finance/statut-et-tva.md` (et ses sources officielles), `team/deals/regles-envoi.md`, `src/lib/plans.ts`, `src/app/proprietaires/earnings.ts`, `.do/app.yaml`, `INFRA.md`.
