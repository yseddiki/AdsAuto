# Prospection des marques — Bruxelles, vague 1

Tenu par `deals`. Version 1 du 11/11/2026. **Objectif** : obtenir des demandes de devis (`/devis`) et des rendez-vous avec des marques locales, puis signer les premières campagnes pilotes.
Règles légales, cadence et processus : **`regles-envoi.md`**. Modèle de suivi : `prospects-modele.csv`. Opportunités : `pipeline.md`.

---

## 1. Priorité réaliste

**Les grandes marques nationales ne sont pas la cible de départ.** Elles achètent l'affichage par des agences média, demandent du volume (des dizaines de véhicules dans plusieurs villes), des preuves (campagnes passées, références clients) et souvent une mesure d'audience. Au 11/11/2026, Ads Auto n'a ni flotte réelle, ni campagne terminée, ni référence. Les démarcher maintenant reviendrait à griller le premier contact.

**On commence par les marques et enseignes locales ou régionales bruxelloises**, qui décident vite (le gérant ou une seule personne au marketing) et qui veulent être vues **dans quelques communes**, exactement là où roulent les camionnettes d'artisans. Ensuite viennent les **agences média et de publicité locales**, qui peuvent revendre Ads Auto à leurs clients. Leur cycle de décision est plus long : on les contacte dès la vague 1, sans attendre de signature rapide.

**Pré-requis : on ne vend que ce qu'on a.** On ne propose une campagne dans une commune qu'une fois des véhicules **validés** disponibles dans cette zone (pré-inscriptions de la vague P1, voir `prospection-proprietaires.md`). La galerie `/vehicules` n'est montrée aux marques que lorsqu'elle contient de vrais véhicules : la démo est coupée en production. La page preuve à montrer en attendant est **`/demo`**, une campagne **fictive**, présentée comme telle partout sur la page.

### Ce que l'on peut dire (repris du site)
| On peut dire | Source |
| --- | --- |
| « Votre marque sur la route. Chaque km prouvé. » | `brand.md` |
| GPS sur chaque véhicule ; tableau de bord avec km, carte, communes et heures de circulation | `src/lib/plans.ts`, `/demo` |
| Objectifs écrits au contrat (zones, trajets A → B, passages, km), validés automatiquement | `brand.md`, README |
| Rapport par e-mail **chaque lundi** | `plans.ts`, `/demo` |
| Deux formules, **prix par véhicule et par mois, HTVA**, flocage compris (conception, impression, pose, retrait), suivi GPS et rapports | Accueil `/#formules` |
| Durées de **1, 3, 6 ou 12 mois** ; contrat signé en ligne ; paiement mensuel (carte, Bancontact, SEPA) | `plans.ts`, README |
| Devis : « Devis en 2 minutes, réponse sous 24 h » ; au-delà de 20 véhicules ou pour une flotte nationale : devis sur mesure | Accueil |
| Camionnettes d'artisans (présence locale répétée) et camions de déménagement (jusqu'à 20 m²) | `brand.md` |

**À ne jamais dire** : un nombre de « vues », d'« impressions » ou de « contacts » (on prouve des **kilomètres**, pas une audience) ; une taille de flotte ; le nom d'un client ; un prix ou une remise autres que ceux affichés sur le site, sans validation du fondateur.

---

## 2. Cibles priorisées

| Prio | Segment | NACE-BEL 2008 (repère) | Pourquoi la pub sur véhicule leur parle | Objectif `/devis` probable |
| --- | --- | --- | --- | --- |
| **M1** | Agences immobilières à plusieurs agences | 68.31 | Présence de quartier, beaucoup déjà habituées aux panneaux et aux véhicules marqués | Présence locale |
| **M1** | Salles de sport, studios, clubs | 93.13 | Recrutement local, rentrées (janvier, septembre) | Présence locale / lancement |
| **M1** | Restaurants, chaînes et dark kitchens locales, ouvertures | 56.10 | Ouverture d'un établissement, zone de livraison | Lancement |
| **M1** | Concessions et garages multimarques | 45.11 | Déjà acheteurs de pub locale, portes ouvertes, salons | Lancement / présence locale |
| **M2** | Brasseries et microbrasseries bruxelloises | 11.05 | Ancrage local, événements | Présence locale. **Règles alcool** : visuel conforme à la Convention belge sur la publicité pour l'alcool (JEP) **[juriste]** |
| **M2** | Écoles privées, écoles de langues, auto-écoles, formations | 85.5x | Inscriptions saisonnières, public de quartier | Lancement |
| **M2** | Événements, festivals, salons | 82.30, 90.0x | Fenêtre courte avant l'événement, trajets vers le lieu | Lancement (1 mois) |
| **M2** | Enseignes régionales à plusieurs magasins | 47.xx | « Passer devant nos magasins chaque jour » (exemple cité dans le formulaire `/devis`) | Présence locale |
| **M3** | **Agences média, de publicité et régies locales** | 73.11, 73.12 | Un nouvel inventaire d'affichage mobile, avec preuve GPS, à revendre à leurs clients | Partenariat (conditions agence à définir, voir § 6) |

**Secteurs exclus jusqu'à l'avis du juriste** : tabac et cigarette électronique, jeux de hasard et paris (publicité interdite depuis 2023), professions de santé et autres professions réglementées (art. XII.14 CDE et règles déontologiques), politique.

**Qui contacter** :
- par e-mail, **uniquement l'adresse générique** d'une personne morale (`info@`, `contact@`, `marketing@` ; pour `marketing@`, voir `regles-envoi.md` § 2.6, point 2) ;
- le ou la responsable marketing ou le gérant : **par LinkedIn ou par téléphone**, jamais sur `prenom.nom@` sans son accord.

### Grille de qualification (reprend les champs de `/devis`)
Objectif (présence locale, lancement, notoriété nationale) · communes · nombre de véhicules · durée (1, 3, 6 ou 12 mois) · type (camionnettes, camions de déménagement, mixte) · flocage (complet ou panneaux latéraux) · budget probable · décideur · date de démarrage souhaitée · contraintes (événement, magasins à desservir, trajet A → B).

---

## 3. Séquence e-mail marques (J0, J+4, J+10)

**Vouvoiement**. Texte brut, moins de 120 mots, un seul lien par e-mail. Même signature et même pied légal que pour les propriétaires (`prospection-proprietaires.md` § 4). Si la ligne personnalisée est vide, **on n'envoie pas**.

**Liens** (`dev` doit confirmer que `/demo` et `/devis` enregistrent ces paramètres, voir la demande dans le handoff) :
- e1 : `https://adsauto.be/demo?utm_source=email&utm_campaign=marques-v1&utm_content=e1`
- e2 : `https://adsauto.be/devis?utm_source=email&utm_campaign=marques-v1&utm_content=e2`
- e3 : `https://adsauto.be/devis?utm_source=email&utm_campaign=marques-v1&utm_content=e3`

### e1 — J0 : la preuve (`/demo`)
**Objet A** : `[Société] sur la route, à [commune]`
**Objet B** : `Être vu chaque jour à [communes], kilomètres prouvés`

> Bonjour,
>
> [Ligne personnalisée. Ex. : « Vous ouvrez une deuxième salle à Etterbeek en janvier. » / « Vos 4 agences sont toutes au sud de Bruxelles. »]
>
> Ads Auto met votre marque sur des camionnettes d'artisans et de déménageurs qui roulent déjà dans Bruxelles. Chaque véhicule a un GPS : vous voyez les kilomètres, les communes traversées et les objectifs fixés au contrat (passer par une commune, un trajet A → B), avec un rapport chaque lundi.
>
> Voici exactement ce que vous recevriez, sur une campagne d'exemple :
> → [Voir la démo](lien e1)
>
> Bonne journée,

### e2 — J+4 : le devis (`/devis`)
**Objet A** : `Vos communes, vos véhicules : réponse sous 24 h`
**Objet B** : `[Société] : un devis en 2 minutes`

> Bonjour,
>
> Pour savoir ce que donnerait une campagne pour [Société], il suffit de nous dire vos communes, le nombre de véhicules et la durée (de 1 à 12 mois). Nous répondons sous 24 h, avec les véhicules disponibles dans votre zone.
>
> Les prix sont affichés sur le site, par véhicule et par mois. Le flocage (conception, impression, pose, retrait), le suivi GPS et les rapports sont compris.
>
> → [Demander un devis](lien e2)
>
> [Prénom]

### e3 — J+10 : l'essai, puis le dernier message
**Objet A** : `Tester sur quelques camionnettes avant de vous engager ?`
**Objet B** : `Dernier message : [Société] et Ads Auto`

> Bonjour,
>
> Dernier message de ma part. Si vous voulez juger sur pièce avant de vous engager, nous lançons à Bruxelles quelques **campagnes pilotes** : [conditions du pilote validées par le fondateur, voir § 4 — sinon supprimer cette phrase].
>
> Un « pas maintenant » en réponse me suffit aussi.
>
> → [Demander un devis](lien e3)
>
> [Prénom]

---

## 4. Proposition « campagne pilote » — **à valider par le fondateur (et `finance`) avant tout usage**

Rien de ce qui suit n'est engagé. Les cases « À décider » doivent être remplies et validées par écrit avant que la phrase du pilote n'apparaisse dans un e-mail.

| Élément | Proposition `deals` | Source / statut |
| --- | --- | --- |
| Pour qui | Les 3 à 5 premières marques locales qui signent | À décider |
| Véhicules | 3 à 5 camionnettes **validées et disponibles** dans les communes demandées | Selon la flotte réelle après P1 |
| Durée | 1 mois (la durée minimale du site) ou 3 mois | `MONTH_OPTIONS` |
| Formule | Essentiel (suivi par l'application du chauffeur) ou Pro GPS (boîtier, objectifs A → B) | `/#formules` |
| Prix | **Tarif affiché des formules**, HTVA par véhicule et par mois : prix × véhicules × mois, TVA 21 % en sus | `src/lib/plans.ts` |
| Exemple de calcul | **Exemple**, aux valeurs par défaut du code (Essentiel 249 €, Pro GPS 349 € HTVA par véhicule et par mois, réglables par variable d'environnement) : 3 véhicules Essentiel × 1 mois = 747 € HTVA. **À recalculer avec les prix réels de production confirmés par `finance`.** | Calcul, pas une offre |
| Remise ou prix pilote | **Aucune par défaut.** Toute remise est décidée par le fondateur sur la grille de `finance` | À décider |
| Ce que la marque reçoit | Tableau de bord, rapport chaque lundi, **bilan de fin de pilote** sur ses données réelles (km prouvés, communes, objectifs atteints) | Fonctionnalités du site |
| Contrepartie demandée | Droit de citer la marque et de photographier le véhicule floqué, **uniquement avec l'accord écrit** de la marque (`brand.md`) | À décider |
| Délai de flocage | 21 jours après paiement (`WRAP_DELAY_DAYS`, valeur par défaut) | À confirmer en opérations |
| Conditions de départ | Véhicules validés dans la zone, contrat signé en ligne, paiement Stripe | Parcours `/commander` ou proposition `/admin` |
| Ce qu'on ne promet pas | Une audience, un nombre de vues, un résultat commercial | `brand.md` |

**Point d'attention pour `finance`** : un pilote d'un mois porte tout le coût du flocage (conception, impression, pose, retrait) sur un seul mois de revenu. Il faut vérifier la marge d'un pilote d'un mois au tarif affiché, et dire si on impose une durée minimale de 3 mois pour le pilote.

---

## 5. Script LinkedIn (décideurs : gérant, responsable marketing)

LinkedIn sert à joindre **la personne** sans utiliser son adresse e-mail. Le statut juridique d'un message LinkedIn de prospection reste à confirmer (**[juriste]**, `regles-envoi.md` § 2.6, point 7). Par prudence : une invitation **sans argumentaire**, un message seulement après acceptation, une seule relance.

**1. Invitation avec note (moins de 200 caractères)**
> Bonjour [Prénom], je lance Ads Auto à Bruxelles : de la pub sur des camionnettes d'artisans, avec les km prouvés par GPS. Je suis curieux de votre regard de [fonction] chez [Société].

**2. Message après acceptation (2 à 3 jours plus tard)**
> Merci [Prénom]. En deux lignes : on floque des camionnettes qui roulent déjà dans Bruxelles aux couleurs d'une marque, et le GPS prouve chaque km, avec des objectifs écrits au contrat (communes, trajets A → B) et un rapport chaque lundi.
> Voici ce qu'une marque voit, sur une campagne d'exemple : adsauto.be/demo?utm_source=linkedin&utm_campaign=marques-v1&utm_content=message
> Est-ce que [ouverture / communes de vos agences / événement] pourrait s'y prêter ? 15 minutes au téléphone suffisent pour le savoir.

**3. Relance unique (7 jours plus tard, sans réponse)**
> [Prénom], je ne vous relance plus après ce message. Si un jour vous voulez tester sur quelques camionnettes dans vos communes, le devis prend 2 minutes : adsauto.be/devis?utm_source=linkedin&utm_campaign=marques-v1&utm_content=relance. Bonne continuation !

**Volume LinkedIn** : 10 à 15 invitations par jour au maximum, toujours personnalisées, sans outil d'automatisation (interdit par les conditions de LinkedIn).

---

## 6. Agences média et de publicité locales (M3)

- **Angle** : « Un nouvel inventaire d'affichage mobile à Bruxelles, avec preuve GPS par véhicule et rapport hebdomadaire que vous pouvez transmettre à vos clients. »
- **Premier contact** : adresse générique de l'agence (e1 adapté : « vos clients locaux » à la place de « votre marque ») ou LinkedIn (responsable de compte, directeur ou directrice).
- **Ce qu'il faut décider avant le rendez-vous** (fondateur et `finance`) : commission ou remise agence, accès au tableau de bord pour l'agence, mention ou non d'Ads Auto dans les rapports (marque blanche ?). **Aucune de ces conditions ne figure sur le site** : on ne les évoque pas tant qu'elles ne sont pas validées.

---

## 7. Mesure de la vague M1

| Indicateur | Où |
| --- | --- |
| Envoyés, rebonds, désinscriptions, réponses | CSV |
| Visites `/demo` et demandes `/devis` avec `utm_campaign=marques-v1` | `/admin` → Demandes de devis (si `dev` enregistre les UTM) |
| Rendez-vous, propositions, pilotes signés | `pipeline.md` |

Vague M1 : 20 marques au maximum, dont 5 agences. Pas d'objectif chiffré avant le bilan de M1.
