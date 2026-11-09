---
mission: prospects
agent: deals
date: 2026-11-06
statut: à valider (humain)
pour: orchestrateur, humain, ads, social, finance
---

## Résumé
Première liste de prospects réels, construite à partir de sources publiques : 57 propriétaires de flottes (offre) et 30 marques (demande), avec la source de chaque ligne. Les 10 prospects priorité A de chaque liste sont ajoutés au pipeline à l'étape « À contacter ». Aucun e-mail envoyé, aucun brouillon créé, rien n'est commité.

## Livrables
- `team/deals/prospects-flottes.csv` : 57 lignes (A : 10, B : 31, C : 16).
- `team/deals/prospects-marques.csv` : 30 lignes (A : 10, B : 10, C : 10).
- `team/deals/pipeline.md` : 20 lignes ajoutées (10 flottes et 10 marques), avec la prochaine action datée.

### Flottes : comptes par ville (ville principale)
| Ville | Lignes | Dont A |
| --- | --- | --- |
| Bruxelles (et périphérie : Asse, Vilvoorde, Overijse) | 14 | 4 |
| Anvers | 13 | 1 |
| Bruges (et côte) | 6 | 1 |
| Gand | 5 | 1 |
| Liège | 5 | 1 |
| Louvain | 4 | 0 |
| Namur | 4 | 0 |
| Charleroi | 3 | 1 (Sobeltax, 14 agences en Wallonie) |
| Mons | 3 | 1 |

Sobeltax Rental (Fleurus) couvre aussi Namur, Liège et La Louvière ; Actimovers couvre Bruxelles et Louvain.

### Flottes : comptes par catégorie
- Déménageurs et transport-déménagement (dont activité mixte avec location) : 40
- Coursiers et transport express : 13
- Location locale de camionnettes et camions : 2 (Caruur, Sobeltax), auxquels s'ajoutent 4 déménageurs qui louent aussi des véhicules
- Livraison de boissons : 2
- Artisans et services avec plusieurs camionnettes : 0 (voir lacunes)

### Marques : comptes
- Par secteur : commerce et enseignes, supermarchés compris : 18 ; restauration et cafés : 6 ; laverie-café en franchise : 1 ; salles de sport : 2 ; assurance (réseau d'agences) : 1 ; immobilier : 1 ; événements : 1.
- Avec un signal précis dans nos 9 villes : Charleroi (Prego!, Aldi, Ethias), Liège (Kiabi, Wibra, Sephora, MediaMarkt, Les Ardentes), Louvain (Madmum, La Patate, Four Roses), Anvers (La Patate, Madmum, Wasbar, Albert Heijn, Manhattn's), Bruges (Subdued, LEGO, Ethias), Bruxelles (Kretz, Aldi, Wibra), Mons et La Louvière (Kiabi), Gand (Wasbar). Les autres signaux portent sur toute la Belgique.

## Vérifications
- Chaque ligne a au moins une source publique (URL dans le CSV).
- Existence confirmée par une source récente (comptes 2025 sur companyweb/busibee, fiche CallMePower ou site de l'entreprise) pour : Potiez-Deman, Transmoove, Adrien & Fils, Easy Movers, Selleslags, Spiroux, Lemort, Schollaert, Vandycke, Sobeltax, Dubois/Lift et Vous, Brussels Business Courrier. Ce sont les seules lignes que j'ai pu revérifier une par une.
- **Les autres flottes viennent des annuaires bsearch.be et openingsuren.vlaanderen**, sans vérification séparée. Les sites de ces entreprises n'ont pas pu être ouverts depuis cette session (accès web limité aux pages remontées par la recherche). Leurs téléphones sont marqués « (annuaire) » : **à revérifier sur le site de l'entreprise avant tout contact**.
- Marques : chaque signal est daté et vient d'un article lu (RetailDetail, Pulse, DH, La Libre, Paris Match, Brussels Times). Trois lignes (Four Roses, The Jacob's Store, LEGO) ne citent que la page d'accueil de RetailDetail (titre et date lus, article non ouvert).
- **Les sites web des marques ne sont renseignés que lorsque je connais le domaine officiel.** Sinon la case est vide, pour ne rien inventer.
- RGPD : uniquement des entreprises, avec leurs téléphones fixes ou numéros d'entreprise publiés. J'ai écarté les numéros mobiles (04xx) des annuaires, les entreprises qui portent le nom d'une personne physique (indépendants en nom propre) et le contact presse nominatif de Gosselin. Aucune plaque, aucune donnée DIV, aucun LinkedIn.
- FEBETRA, Transport en Logistiek Vlaanderen et la Chambre belge des déménageurs ne publient pas de liste de membres consultable : aucune ligne n'en provient.

## Lacunes
- **Artisans et services avec plusieurs camionnettes : 0 ligne.** Les annuaires ne publient pas la taille des flottes, et je n'ai trouvé aucune source fiable. Piste : un appel aux fédérations (Construction Confédération, Bouwunie, Embuild) ou une campagne Meta (voir plus bas).
- **Louvain, Namur, Charleroi et Mons** sont faibles (3 ou 4 flottes chacune) et n'ont aucun prospect A local, sauf Sobeltax et Lemort. Gand n'a qu'un déménageur solide en ville (Schollaert, sans site trouvé).
- **Flandre** : il manque des loueurs locaux de camionnettes à Gand, Bruges et Louvain, en dehors de Caruur.
- **Marques** : rien sur les auto-écoles, les cliniques dentaires multi-sites, l'intérim qui recrute des chauffeurs, les écoles et formations ou les concessions auto (pas de signal daté de 2026 trouvé). Namur, Mons et Gand n'ont presque aucun signal local. Plusieurs marques A/B (Wibra, HEMA, Jysk, Sephora, Aldi) décident leurs médias hors de Belgique : cycle de vente plus long.
- Montants du pipeline : « à estimer », car il n'existe pas encore de grille `finance`.

## En attente de validation humaine
- Toute prise de contact. Les appels et e-mails listés dans le pipeline ne partent qu'après accord, et les e-mails seront préparés en brouillons Gmail uniquement.
- Accord pour revérifier les coordonnées « (annuaire) » sur les sites des entreprises avant le premier contact.
- Aucun prix ni rémunération de prestataire n'est communiqué tant que `finance` n'a pas fourni de grille.

## Demandes à dev / ads / social
- **ads** : ciblage Meta et LinkedIn « propriétaires de flottes » sur les 9 villes. Centres d'intérêt Meta : déménagement, transport routier, véhicule utilitaire. Sur LinkedIn : fonctions « gérant / fleet manager », secteurs « Transport routier » et « Construction », entreprises de 2 à 50 salariés. Priorité à Louvain, Namur, Charleroi, Mons et Gand, où les annuaires sont pauvres. Pour les artisans (chauffagistes, électriciens, jardiniers), formulaire « Ma camionnette roule déjà » en FR et en NL. Ne rien lancer sans validation humaine du budget.
- **ads** : audience « marques » à tester sur LinkedIn (responsables marketing et retail en Belgique) à partir des secteurs de la liste B.
- **social** : un post LinkedIn et Facebook par langue qui s'adresse aux déménageurs et loueurs (« vos camions roulent déjà »), à programmer en mode « à valider ». Fournir une version NL relue par un natif pour Anvers, Gand, Bruges et Louvain.
- **finance** : une grille indicative de rémunération des prestataires (camion de déménagement vs camionnette) et de prix pour les marques, pour pouvoir chiffrer le pipeline.
- **dev** : rien pour l'instant. Plus tard, un import CSV des prospects dans `/admin` pourrait être utile.
