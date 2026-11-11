# Prospection des propriétaires de véhicules — Bruxelles, vague 1

Tenu par `deals`. Version 1 du 11/11/2026. **Objectif** : obtenir des pré-inscriptions sur le formulaire `https://adsauto.be/proprietaires#inscription`, en commençant par Bruxelles.
Règles légales, cadence et processus : **`regles-envoi.md`** (à lire d'abord). Modèle de suivi : `prospects-modele.csv`.

**Conditions avant le premier envoi** (aucune n'est remplie au 11/11/2026) :
1. DNS `adsauto.be` → site en ligne (tâche #12).
2. Formulaire de pré-inscription en production, avec lecture de `utm_source`, `utm_campaign` et `utm_content` (tâches #9 et #10).
3. Adresse d'envoi `@adsauto.be` authentifiée (SPF, DKIM, DMARC) et signature légale complète (forme juridique, adresse, n° BCE).
4. Liste de la vague P1 validée par le fondateur.

---

## Ce que l'on peut dire (repris du site, sans rien ajouter)

Source : `src/app/proprietaires/page.tsx`, `earnings.ts`, `src/lib/plans.ts`.

| On peut dire | Source |
| --- | --- |
| Flocage, pose et retrait **à nos frais** (« 0 € ») | Faits, FAQ « Qui paie le flocage ? » |
| Campagne de **1 à 12 mois** | `MONTH_OPTIONS = [1, 3, 6, 12]` |
| **Paiement chaque mois par virement**, montant fixé dans la convention | Faits, FAQ « Comment suis-je payé ? » |
| **Vous roulez comme d'habitude** ; objectifs facultatifs, avec un bonus prévu dans la convention | FAQ « Dois-je changer mes trajets ? » |
| **Vous acceptez ou refusez chaque campagne** ; sans engagement tant que vous n'avez pas signé de convention | Étapes, FAQ |
| GPS **seulement pendant la campagne**, via l'app Traccar Client ou un boîtier ; positions jamais vendues | FAQ vie privée, section suivi |
| Conditions : carrosserie en bon état, **plaque belge**, roule plusieurs jours par semaine, RC auto et contrôle technique en ordre | Section « Conditions » |
| Un **simulateur** donne une estimation selon le type de véhicule, la ville et les km | Section « Simulateur » |

**À ne jamais dire** :
- un montant mensuel (« 150 € par mois ») : le simulateur donne une estimation prudente, **pas une offre**, et `brand.md` interdit toute promesse de revenu garanti ;
- « des campagnes vous attendent » ou « des marques recherchent déjà des véhicules » : au 11/11/2026, il n'y a ni campagne réelle ni marque signée. On dit la vérité : **« nous constituons la flotte bruxelloise avant les premières campagnes »** ;
- le nom de la marque « Brasserie Nova » comme s'il s'agissait d'un client : c'est l'exemple fictif de la démo.

**Tutoiement ou vouvoiement** : **vouvoiement**. `brand.md` réserve le tutoiement à TikTok et Instagram côté prestataires. Un premier e-mail à une société, envoyé à son adresse générale, se fait en vouvoyant.

---

## 1. Profil cible priorisé

### Priorité par segment
| Prio | Segment | Codes NACE-BEL 2008 (activité principale) | Pourquoi | Taille de flotte visée |
| --- | --- | --- | --- | --- |
| **P1** | Sociétés de déménagement | **49.420** Services de déménagement | Grands camions (jusqu'à 20 m², argument du site), trajets dans tout le pays, souvent en société | 2 à 15 véhicules |
| **P1** | Artisans du bâtiment en société | **43.21** installation électrique · **43.22** plomberie, chauffage, climatisation · **43.32** menuiserie · **43.34** peinture et vitrerie · **43.91** couverture · **43.99** autres travaux spécialisés | Camionnette tous les jours dans les mêmes communes : la « présence locale répétée » mise en avant par le site | 2 à 10 camionnettes |
| **P2** | Livraison et coursiers en société | **53.200** Autres activités de poste et de courrier · **49.410** Transports routiers de fret | Beaucoup de km en ville. Attention : beaucoup de sous-traitants sont indépendants en personne physique, donc **pas d'e-mail** (voir `regles-envoi.md` § 2.3) | 3 à 30 |
| **P2** | Nettoyage, jardins | **81.21** / **81.22** nettoyage · **81.30** aménagement paysager | Camionnettes en tournée régulière | 2 à 10 |
| **P3** | Traiteurs, fleuristes, commerces qui livrent | **56.21** traiteurs · **47.76** fleurs et plantes | Une camionnette, mais une tournée fixe | 1 à 3 |

> Les codes viennent de la nomenclature NACE-BEL 2008. La BCE est en train de passer à la NACE-BEL 2025 : **vérifier dans le fichier `activity` de l'open data la version de chaque code** (colonne de version) et prendre l'équivalent 2025 si nécessaire.

**Taille** : on vise d'abord les **personnes morales de 2 à 15 véhicules**. Un seul contact peut apporter plusieurs véhicules, et une SRL ou une SA est joignable légalement sur son `info@`. La BCE ne donne pas la taille de la flotte : on l'estime d'après le site de la société, les photos de sa fiche Google ou ce que l'on observe sur le terrain, et on note cette estimation dans `nb_vehicules_estime`.

**Exclus de l'e-mail** : les indépendants en personne physique, les sociétés en faillite ou en liquidation (statut BCE non actif) et les véhicules immatriculés hors de Belgique (condition du site).

### Communes (Bruxelles d'abord)
Hypothèse à vérifier en comptant les sociétés des codes P1 par code postal dans l'open data BCE (ce comptage est le premier travail de `deals` une fois l'accès BCE obtenu) :
1. **Zones d'activités et axes de livraison** : Anderlecht (1070), Molenbeek-Saint-Jean (1080), Forest (1190), Bruxelles-Ville avec Laeken, Neder-Over-Heembeek et Haren (1000, 1020, 1120, 1130), Evere (1140), Schaerbeek (1030).
2. **Les autres communes de la Région** : Jette, Koekelberg, Ganshoren, Berchem-Sainte-Agathe, Saint-Gilles, Ixelles, Etterbeek, Saint-Josse, Uccle, Watermael-Boitsfort, Auderghem, Woluwe-Saint-Lambert, Woluwe-Saint-Pierre.
3. **Plus tard** : la périphérie flamande (Vilvoorde, Zaventem, Dilbeek, Halle…), **avec des e-mails en néerlandais relus par un natif** (`brand.md`).

Ce qui compte pour une marque, c'est **où roule** le véhicule plus que le siège de la société. On demande donc la zone de travail habituelle dans la ligne personnalisée ou lors de l'appel.

---

## 2. Sources légales des listes

| Source | Ce qu'on y prend | Comment | Limites |
| --- | --- | --- | --- |
| **BCE / KBO open data** (SPF Économie) | Numéro, dénomination, **type d'entité (personne morale / physique)**, forme juridique, statut, adresse du siège, code NACE | Inscription et acceptation des conditions sur le site du SPF Économie, puis téléchargement du fichier complet (mis à jour chaque jour) | **Les données personnelles ne peuvent pas être réutilisées pour du marketing direct** (conditions du SPF) : uniquement les personnes morales et leurs données non personnelles. Aucun nom de dirigeant. Licence à lire avant usage commercial **[juriste]** |
| **BCE Public Search** | Vérifier à la main le type d'entité et le statut d'une société trouvée ailleurs | Recherche par nom ou numéro | Consultation une à une |
| **Site web de la société** (page Contact, mentions légales) | **La meilleure source pour l'adresse générique**, plus le n° BCE affiché | Consultation manuelle | On note l'URL dans `source_adresse` |
| **Google Maps** (fiche d'établissement) | Site web, téléphone, zone desservie, photos de la flotte | Consultation **manuelle**, sans extraction automatique (interdite par les conditions de Google) | On ne copie pas les avis ni les noms des personnes |
| **Pages d'Or / pagesdor.be** | Liste de sociétés par métier et commune, puis vérification sur leur site | Consultation manuelle | Même règle : pas d'extraction en masse |
| **Groupes professionnels** (fédérations sectorielles, UCM, Unizo, Embuild, groupes Facebook ou LinkedIn de déménageurs et d'artisans) | Visibilité, et une éventuelle offre partenaire auprès de la fédération (à proposer au fondateur) | Publication **avec l'accord de l'administrateur du groupe**, ou contact de la fédération par son adresse générique | **On ne récupère jamais les contacts des membres** d'un groupe |
| **Terrain** : camionnette vue dans la rue avec un nom, un numéro ou un site | Dénomination et téléphone ou site affichés sur le véhicule | On note **la société et la rue**, puis on cherche son site (adresse générique) ou on appelle (script § 4) | **On ne relève pas la plaque**, on ne photographie personne et on ne garde pas d'image. Utiliser le numéro peint : **[juriste]** |
| **Entrant** | Pré-inscriptions venues des réseaux et des publicités (`social`, `ads`) | Formulaire du site | Le meilleur canal pour les indépendants |

---

## 3. Méthode pour ne garder que les adresses génériques de personnes morales

À faire pour chaque ligne, **avant** de la proposer au fondateur. **En cas de doute, on exclut.**

1. **Type d'entité** : la BCE doit indiquer **« Personne morale »**, avec une forme juridique (SRL, SA, SC, SComm, ASBL…) et un statut **actif**. Si c'est une « Personne physique », on écarte la ligne de la liste e-mail (`statut = canal téléphone/terrain`).
2. **Adresse publiée par la société elle-même** : sur son site, sa fiche Google ou un annuaire. On note la source et la date. Jamais d'adresse devinée ou reconstituée (pas de `info@` « au hasard » sur un domaine).
3. **Partie avant le @ : liste blanche** (fonctions, pas de personnes) : `info`, `contact`, `hello`, `bonjour`, `office`, `bureau`, `admin`, `administration`, `secretariat`, `accueil`, `reception`, `sales`, `vente`, `commandes`, `devis`, `planning`, `service`, `serviceclient`, `team`, `equipe`, `mail`.
4. **Exclusion immédiate** : un prénom, un nom ou des initiales (`jean@`, `j.dupont@`, `jdupont@`, `marc.renov@`), le nom du gérant, ou une messagerie grand public (`gmail`, `hotmail`, `outlook`, `skynet`, `telenet`, `proximus`, `yahoo`). Pour ce dernier cas, on n'envoie pas sans l'avis du juriste (`regles-envoi.md` § 2.6, point 2).
5. **Domaine** : le domaine de l'adresse doit correspondre à la société (son site), sinon on exclut.
6. **Liste d'opposition** : l'adresse n'y figure pas.
7. **Doublons** : une seule adresse par société ; si on en trouve plusieurs, on prend `info@` ou `contact@`.

Ce tri se fait **à la main pour la vague P1** (60 lignes au maximum). On pourra automatiser les étapes 3 à 7 plus tard avec un petit script (demande à `dev`), mais la validation par le fondateur restera.

---

## 4. Séquence e-mail propriétaires (J0, J+4, J+10)

Format : texte brut, moins de 110 mots, un seul lien, sans image ni pièce jointe ; le lien est placé sur un texte cliquable court. `[crochets]` = à remplir pour chaque destinataire. Si la ligne personnalisée est vide, **on n'envoie pas**.

**Liens exacts** (le paramètre doit précéder l'ancre `#inscription`) :
- e1 : `https://adsauto.be/proprietaires?utm_source=email&utm_campaign=proprietaires-v1&utm_content=e1#inscription`
- e2 : `https://adsauto.be/proprietaires?utm_source=email&utm_campaign=proprietaires-v1&utm_content=e2#inscription`
- e3 : `https://adsauto.be/proprietaires?utm_source=email&utm_campaign=proprietaires-v1&utm_content=e3#inscription`

**Signature et pied, identiques pour les 3 e-mails** :
```
[Prénom Nom]
Ads Auto · [forme juridique] · [adresse du siège] · BCE [numéro]
[prenom]@adsauto.be · adsauto.be

Vous recevez ce message à l'adresse générale de [Société], trouvée sur [source].
Pour ne plus rien recevoir d'Ads Auto : répondez « STOP » ou cliquez ici [lien mailto STOP].
Vos données : adsauto.be/confidentialite
```

### e1 — J0 : la proposition
**Objet A** : `Vos camionnettes roulent déjà dans Bruxelles`
**Objet B** : `[Société] : vos camionnettes floquées, payées chaque mois`

> Bonjour,
>
> [Ligne personnalisée. Ex. : « J'ai croisé une de vos camionnettes chaussée de Mons cette semaine. » / « Vous faites des déménagements dans tout Bruxelles. »]
>
> Ads Auto fait floquer des camionnettes aux couleurs de marques. Le propriétaire est payé chaque mois par virement, pendant toute la campagne. Flocage, pose et retrait sont à nos frais, et vous roulez comme d'habitude.
>
> Nous constituons en ce moment la flotte bruxelloise, avant les premières campagnes. La pré-inscription se fait sans créer de compte et ne vous engage à rien : vous acceptez ou refusez chaque campagne.
>
> → [Pré-inscrire mes véhicules](lien e1)
>
> Bonne journée,

### e2 — J+4 : l'objection de la carrosserie
**Objet A** : `Et la carrosserie de vos camionnettes ?`
**Objet B** : `Flocage posé et retiré par un pro, à nos frais`

> Bonjour,
>
> Une question revient souvent quand je parle d'Ads Auto : « Et ma peinture ? »
>
> Le film est conçu pour les véhicules. Il est posé et retiré par un floqueur professionnel, à nos frais. L'état de la carrosserie est photographié avant la pose et après le retrait. Il faut juste une peinture en bon état, une plaque belge et un véhicule qui roule plusieurs jours par semaine.
>
> Le GPS ne fonctionne que pendant la campagne, et les positions ne sont jamais vendues.
>
> → [Voir les conditions et se pré-inscrire](lien e2)
>
> [Prénom]

### e3 — J+10 : le dernier message
**Objet A** : `Dernier message : vos camionnettes et Ads Auto`
**Objet B** : `Un oui, un non ou plus tard ?`

> Bonjour,
>
> Je ne vous relancerai plus après ce message.
>
> Si vos camionnettes peuvent rouler pour une marque, le simulateur du site vous donne une estimation selon le véhicule, votre commune et vos kilomètres. Le montant réel est fixé dans la convention, avant que vous ne signiez.
>
> → [Estimer et se pré-inscrire](lien e3)
>
> Un simple « non » ou « plus tard » en réponse me suffit aussi.
>
> [Prénom]

> Les relances partent **dans le même fil** que l'e1 et uniquement si le contact n'a ni répondu ni demandé à être désinscrit. Pas de « Re: » sur un premier message.

---

## 5. Script d'appel — 30 secondes

Pour : les sociétés sans adresse générique, les indépendants (numéro professionnel publié), les camionnettes vues sur le terrain. Appel du mardi au jeudi, entre 9 h et 11 h 30 ou entre 14 h et 16 h. Le cadre légal des appels B2B est à confirmer (**[juriste]**, `regles-envoi.md` § 2.6, point 6).

> « Bonjour, [Prénom] d'Ads Auto, à Bruxelles. J'appelle [Société] au sujet de vos camionnettes. Vous avez trente secondes ?
> *(oui)*
> On fait floquer des camionnettes aux couleurs de marques. Le propriétaire est payé chaque mois pendant la campagne, le flocage et le retrait sont à nos frais, et vous roulez comme d'habitude. On constitue la flotte bruxelloise avant les premières campagnes.
> Je peux vous envoyer le lien de pré-inscription ? **Vous préférez le recevoir par e-mail ou par WhatsApp ?** »

**Si la personne accepte** : noter dans le CSV `consentement = oui`, le canal, la date et l'heure. C'est ce qui autorise l'e-mail nominatif ou le WhatsApp. Envoyer le message ci-dessous dans l'heure.
**Si elle refuse** : « Merci, bonne journée. » `statut = refus`, et on ne rappelle pas.

Réponses courtes aux objections (toutes reprises du site) :
- *« Ça rapporte combien ? »* : « Ça dépend du véhicule, de la commune et des kilomètres. Le simulateur du site donne une estimation, et le montant exact est écrit dans la convention avant que vous ne signiez. »
- *« C'est quoi le piège ? »* : « Aucun engagement tant que vous n'avez pas signé de convention. Vous acceptez ou refusez chaque campagne. »
- *« Et le GPS ? »* : « Uniquement pendant la campagne, par une application sur le téléphone ou un petit boîtier. Les positions ne sont jamais vendues. »
- *« Ma peinture ? »* : « Posé et retiré par un floqueur professionnel, à nos frais, avec des photos avant et après. »

---

## 6. Message WhatsApp ou SMS — **uniquement après accord de la personne**

Le SMS et WhatsApp sont du « courrier électronique » au sens du CDE (art. I.18) : **jamais de premier message non sollicité**. On n'envoie qu'après un « oui » explicite (appel, rencontre sur le terrain, réponse écrite), noté dans le CSV.

> Bonjour [Prénom], c'est [Prénom] d'Ads Auto, suite à notre échange [de ce matin / rue X]. Voici le lien pour pré-inscrire vos camionnettes, sans créer de compte : [lien]
> Une question ? Répondez ici. Pour ne plus recevoir de message, répondez STOP.

Lien proposé (même campagne, source distincte, **à valider avec `dev`** pour que le formulaire l'accepte) :
`https://adsauto.be/proprietaires?utm_source=whatsapp&utm_campaign=proprietaires-v1&utm_content=appel#inscription`
(`utm_source=sms` pour un SMS.)

---

## 7. Mesure de la vague P1

Le jour de l'envoi, les chiffres viennent du CSV ; les pré-inscriptions viennent de `/admin`, filtrées sur `utm_campaign=proprietaires-v1`.

| Indicateur | Où | Seuil d'alerte |
| --- | --- | --- |
| Envoyés (e1, e2, e3) | CSV | — |
| Rebonds | Gmail / CSV | > 3 % : pause |
| Désinscriptions | CSV | > 2 % : revoir le ciblage |
| Réponses humaines | CSV | — |
| Pré-inscriptions par `utm_content` (e1, e2, e3) | `/admin` | — |
| Véhicules pré-inscrits par commune | `/admin` | Sert d'entrée à `prospection-marques.md` |

Aucun objectif chiffré n'est fixé avant la vague P1 : on n'a pas encore de référence. Le bilan de P1 fixera celui de P2.
