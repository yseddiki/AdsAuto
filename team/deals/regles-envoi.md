# Règles d'envoi — prospection par e-mail

Tenu par `deals`. Version 1 du 11/11/2026. S'applique à `prospection-proprietaires.md` et `prospection-marques.md`.

**En une phrase** : on n'envoie pas en masse. On envoie des vagues courtes et personnalisées, uniquement aux adresses génériques (info@, contact@…) de sociétés (personnes morales), depuis une adresse `@adsauto.be` authentifiée. Les e-mails sont préparés en brouillons Gmail et c'est le fondateur qui les envoie.

> Ce document n'est pas un avis juridique. Les points marqués **[juriste]** doivent être confirmés avant la première vague.

---

## 1. Pourquoi pas de « bombardement »

| Risque | Ce qui se passe | Conséquence pour Ads Auto |
| --- | --- | --- |
| **Légal** | L'e-mail publicitaire sans consentement est interdit en Belgique, sauf exceptions étroites (voir § 2). Infraction punie d'une **sanction pénale de niveau 3** (art. XV.120 CDE) : amende de 26 € à 25 000 € (montants avant décimes additionnels) ou 6 % du chiffre d'affaires annuel si c'est plus élevé (art. XV.70). Le niveau 4 s'applique en cas de mauvaise foi (art. XV.121). | Amende, plainte au SPF Économie ou à l'APD, et une mauvaise image avant même le lancement. |
| **Compte Gmail** | Un envoi en volume depuis une boîte qui n'a pas d'historique, des destinataires qui marquent « spam » et des adresses qui rebondissent font limiter ou suspendre l'envoi. | La boîte du fondateur bloquée, avec elle les échanges clients. |
| **Domaine adsauto.be** | La réputation se construit par domaine. `adsauto.be` est neuf, et c'est aussi lui qui enverra les e-mails du site (devis, rapports du lundi, objectifs du jour via SendGrid). | Si le domaine est classé spam, **les rapports du lundi des marques clientes finissent aussi en spam**. C'est le risque le plus coûteux. |
| **Commercial** | Un message générique envoyé à 2 000 adresses obtient peu de réponses, et ces réponses ne sont pas qualifiées. | Mieux vaut 60 messages ciblés avec un suivi personnel. |

---

## 2. Cadre légal belge (vérifié sur les textes le 11/11/2026)

### 2.1 Principe : consentement préalable — art. XII.13 § 1 CDE
Texte (Justel, Code de droit économique, livre XII) :
> « L'utilisation du courrier électronique à des fins de publicité est interdite, sans le consentement préalable, libre, spécifique et informé du destinataire des messages. »

- **« Courrier électronique »** (art. I.18, 2° CDE) : « tout message sous forme de texte, de voix, de son ou d'image envoyé par un réseau public de communications qui peut être stocké [...] ». **Les SMS et, très probablement, les messages WhatsApp entrent dans cette définition.** C'est pourquoi le message WhatsApp/SMS des kits ne s'envoie qu'après l'accord de la personne.
- **Charge de la preuve** (art. XII.13 § 4) : « La preuve du caractère sollicité des publicités par courrier électronique incombe au prestataire. » On garde donc pour chaque adresse sa source et sa date de collecte (colonnes du CSV).

### 2.2 Exception B2B : personnes morales jointes sur une adresse impersonnelle — AR du 4 avril 2003, art. 1er, 2°
Arrêté royal du 4 avril 2003 visant à réglementer l'envoi de publicités par courrier électronique (M.B. 28/05/2003). Il est pris en exécution de la loi du 11 mars 2003 (dont l'art. 14 est devenu l'art. XII.13 CDE), qui autorise le Roi à prévoir des exceptions. Le prestataire est dispensé de demander le consentement préalable :
> « 2° auprès de personnes morales si les coordonnées électroniques qu'il utilise à cette fin sont impersonnelles. »

Le **rapport au Roi** précise :
- adresses impersonnelles admises, citées en exemple : `info@`, `contact@`, `privacy@`, `sales@`, `commandes@`, `service-clientele@`… ;
- `prenom.nom@societe.be` est une adresse de **personne physique**, « peu importe qu'elles les utilisent à des fins professionnelles ou privées » : « Il n'est donc pas permis d'envoyer de publicités à ces adresses sans l'accord préalable des personnes physiques concernées. »

(L'autre exception, art. 1er, 1°, vise les clients existants. Elle ne nous concerne pas encore.)

### 2.3 Les indépendants en personne physique n'en bénéficient pas
L'exception vise les **personnes morales** (SRL, SA, SC, SComm, ASBL…). Un indépendant en **personne physique** (entreprise individuelle, fréquent chez les artisans et les livreurs) n'est pas une personne morale. **Même son adresse `info@` ne peut pas recevoir d'e-mail publicitaire sans son consentement.**
- Test : sur la BCE (Public Search, ou la colonne « type d'entité » de l'open data), on garde **« Personne morale »** et on écarte **« Personne physique »**.
- Pour joindre les indépendants, on passe par d'autres canaux : appel sur le numéro professionnel publié, terrain, réseaux sociaux, groupes professionnels, et leur propre démarche via le site et les publicités. Voir `prospection-proprietaires.md` § 3.

### 2.4 Contenu obligatoire de chaque e-mail
| Exigence | Texte | Dans nos modèles |
| --- | --- | --- |
| Publicité identifiable dès réception, sinon mention « publicité » | art. XII.12, 1° | Objet clair, sans « Re: » ni « Suite à notre appel » inventés |
| Annonceur clairement identifiable | art. XII.12, 2° | Signature : Ads Auto, forme juridique, adresse du siège, n° BCE |
| Information claire sur le droit de s'opposer, et un moyen électronique efficace de l'exercer | art. XII.13 § 2 | Pied de message avec lien de désinscription et « répondez STOP » |
| Interdit d'utiliser l'adresse ou l'identité d'un tiers, de masquer l'origine, de renvoyer vers un site qui enfreint XII.12 | art. XII.13 § 3 | On envoie depuis notre propre adresse, en notre nom |
| Accusé de réception de l'opposition par e-mail, prise en compte dans un délai raisonnable, liste d'opposition tenue à jour | AR 4/4/2003, art. 2 | § 4 ci-dessous |
| Infos du prestataire : nom, adresse géographique, e-mail, n° d'entreprise, n° TVA | art. XII.6 CDE (pour le site) | Mêmes informations dans la signature |

**Bloquant** : la forme juridique, l'adresse du siège et le n° BCE/TVA sont encore des espaces réservés dans `src/lib/config.ts` (`[FORME JURIDIQUE]`, `[ADRESSE DU SIÈGE]`, `[NUMÉRO D'ENTREPRISE / TVA]`). **Aucun e-mail ne part tant qu'ils ne sont pas remplis.**

### 2.5 RGPD
Une adresse `info@société.be` n'est en principe pas une donnée personnelle. Le nom d'un gérant, l'adresse d'un indépendant ou un numéro de GSM le sont, et le RGPD s'applique alors.
- **Base légale : intérêt légitime** (art. 6.1.f RGPD). La CJUE admet qu'un intérêt commercial peut être légitime (arrêt KNLTB, C-621/22, 4/10/2024). Il faut **documenter une mise en balance** : prospection B2B limitée, en rapport avec l'activité de la société (elle possède des véhicules), peu intrusive, avec une opposition facile. Une demi-page dans le registre suffit.
- **Information** (art. 14 RGPD, données non collectées auprès de la personne) : au plus tard **au premier contact**, indiquer qui nous sommes, la finalité, **la source des données** (« votre adresse figure sur votre site / Google Maps / les pages jaunes »), le droit d'opposition et un lien vers `/confidentialite`. C'est le rôle de la phrase de pied de message.
- **Opposition** (art. 21.2-3) : en prospection, elle est absolue et immédiate.
- **Minimisation et conservation** : on ne garde que société, BCE, adresse générique, source, commune, secteur et suivi. Sans réponse 12 mois après le dernier envoi, on supprime la ligne (proposition, **[juriste]**). Les désinscrits sont gardés dans la liste d'opposition, avec l'adresse et la date seulement.
- **Registre des traitements** (art. 30) : ajouter « Prospection B2B » (finalité, catégories, durée, destinataires : Google comme sous-traitant de la messagerie).
- **BCE open data** : les conditions de réutilisation du SPF Économie indiquent que **les données à caractère personnel ne peuvent pas être réutilisées à des fins de marketing direct**. On s'en sert donc uniquement pour les personnes morales et pour leurs données non personnelles (numéro, dénomination, forme, adresse du siège, code NACE). On n'en tire jamais les noms des dirigeants ni les données des entreprises en personne physique.
- **Le fichier réel des prospects ne va pas dans le dépôt Git.** Seul `prospects-modele.csv` y figure. Le fichier de travail reste dans le Google Drive du fondateur (ou un dossier exclu par `.gitignore`).

### 2.6 Ce qui reste incertain — à faire confirmer par un juriste **[juriste]**
1. **Indépendant en personne physique avec adresse `info@`**, ou **SRL unipersonnelle dont l'`info@` est lue par le seul gérant** : notre lecture stricte (exclure le premier cas, admettre le second) est-elle la bonne ?
2. **Adresses fonctionnelles moins classiques** (`marketing@`, `direction@`, `bureau@`, `planning@`) : sont-elles « impersonnelles » ? Et une adresse `gmail.com` utilisée comme adresse de contact d'une SRL ?
3. **Statut de l'AR du 4 avril 2003** depuis l'intégration de la loi de 2003 dans le CDE (2014) : le Justel indique qu'il est toujours appliqué, mais faut-il confirmer qu'aucun arrêté plus récent ne l'a remplacé ?
4. **Recommandation de l'APD sur le marketing direct** : la 01/2020 a-t-elle été remplacée par la 01/2025 ? Cette dernière est plus restrictive sur l'intérêt légitime, d'après la position publiée par la BAM.
5. **Lien de désinscription** : un lien `mailto:` avec « répondez STOP » est-il un « moyen approprié par voie électronique » (XII.13 § 2) en attendant une page `/desinscription` ?
6. **Appels B2B** vers le numéro professionnel publié d'un indépendant : régime d'opposition (la liste « Ne m'appelez plus » vise les consommateurs) ? Et le numéro peint sur une camionnette vue dans la rue : peut-on l'utiliser ?
7. **Messages LinkedIn** (invitation avec note, InMail) à une personne physique : relèvent-ils de XII.13 ?
8. **WhatsApp** : confirmer qu'il relève du « courrier électronique » de l'art. I.18. En attendant, on le traite comme tel (accord préalable).
9. **Conditions de la licence BCE open data** pour une réutilisation commerciale de données non personnelles de personnes morales.
10. **Durée de conservation** des prospects sans réponse : nous proposons 12 mois.
11. **Contenu des campagnes vendues aux marques** (ce n'est pas la prospection elle-même, mais cela conditionne les secteurs visés) : alcool (Convention belge sur la publicité pour l'alcool, contrôle du JEP), jeux de hasard (interdiction de publicité en vigueur depuis 2023), professions de santé et autres professions réglementées (art. XII.14 et règles déontologiques), tabac (interdit). Il faut une liste d'exclusions validée.

---

## 3. Expéditeur et authentification

### Recommandation : une adresse nominative `@adsauto.be`, pas une adresse `@gmail.com`
Exemple : `prenom@adsauto.be`, avec `contact@adsauto.be` en alias pour les réponses. Une adresse au nom du domaine inspire confiance, renvoie au site et peut être authentifiée.

Deux options à choisir par le fondateur :

| Option | Comment | Pour | Contre |
| --- | --- | --- | --- |
| **A. Google Workspace sur adsauto.be** | MX Google ; DNS chez Infomaniak | La boîte reste Gmail, donc le connecteur Gmail de Claude fonctionne sans changement (brouillons, lecture des réponses) | Abonnement mensuel (à faire chiffrer par `finance`) |
| **B. Messagerie Infomaniak** + Gmail « Envoyer en tant que » via le SMTP Infomaniak | Boîte chez Infomaniak, envoi depuis l'interface Gmail | Coût faible, tout chez le même fournisseur | Plus fragile : les réponses doivent être relevées dans Gmail (POP/transfert) pour que Claude les lise |

### DNS à configurer dans la zone Infomaniak d'adsauto.be (avant la vague 1)
1. **SPF** : un **seul** enregistrement TXT à la racine, par exemple `v=spf1 include:_spf.google.com ~all` (option A) ou `v=spf1 include:spf.infomaniak.ch ~all` (option B). Ne jamais créer deux enregistrements SPF. L'authentification SendGrid du site utilise des CNAME sur un sous-domaine (`em…`, `s1._domainkey`, `s2._domainkey`) et ne touche pas ce SPF.
2. **DKIM** : clé générée par le fournisseur choisi (console Google Admin, ou Infomaniak), publiée en TXT (`google._domainkey` ou le sélecteur Infomaniak).
3. **DMARC** : `_dmarc.adsauto.be` TXT `v=DMARC1; p=none; rua=mailto:dmarc@adsauto.be; fo=1` pour démarrer. On passe à `p=quarantine` après 4 semaines de rapports propres.
4. **Vérification** : envoyer un message de test vers une boîte Gmail, puis « Afficher l'original » : SPF, DKIM et DMARC doivent être à `PASS`.

> Options à discuter : (1) envoyer la prospection depuis un sous-domaine ou un second domaine (ex. `prospection.adsauto.be`) pour protéger la réputation des e-mails transactionnels ; (2) se contenter du domaine principal tant que le volume reste faible (§ 5). Avec les volumes proposés ici, l'option (2) suffit.

---

## 4. Désinscriptions et réponses

**Pied de chaque e-mail** (à adapter en `/desinscription` quand la page existera, voir demande à `dev`) :
```
Vous recevez ce message à l'adresse générale de [Société], trouvée sur [source].
Pour ne plus rien recevoir d'Ads Auto : répondez « STOP » ou cliquez ici
(mailto:contact@adsauto.be?subject=STOP%20[Société]). Vos données : adsauto.be/confidentialite
```

**Traitement** (au plus tard le jour ouvrable suivant) :
| Réponse reçue | Action | Délai |
| --- | --- | --- |
| « STOP », « désinscrire », « pas intéressé, ne plus écrire » | Colonne `desinscrit = oui` + date ; arrêt de la séquence ; **brouillon d'accusé de réception** (modèle ci-dessous) ; adresse ajoutée à la liste d'opposition | 1 jour ouvrable |
| Intéressé | `statut = intéressé`, arrêt de la séquence, réponse personnelle du fondateur (propriétaire : lien du formulaire ou appel ; marque : rendez-vous ou `/devis`) ; ligne ajoutée à `pipeline.md` | sous 24 h (promesse du site) |
| « Pas maintenant » | `statut = plus tard`, arrêt de la séquence, une relance manuelle dans 3 mois si la personne l'accepte | — |
| Mauvaise personne / transfert | Remerciement, puis on n'écrit qu'à l'adresse générique ou à la personne qui a donné son accord | — |
| Rebond (adresse invalide) | `statut = rebond`, on retire l'adresse, sans réessai | — |
| Réponse automatique (absence) | La séquence décale l'étape suivante d'une semaine | — |
| Plainte ou menace de signalement | Désinscription immédiate, accusé de réception, et on prévient le fondateur | immédiat |

**Accusé de réception de désinscription** (AR 4/4/2003, art. 2, 1°) :
> Objet : Désinscription confirmée
> Bonjour, c'est noté : [Société] ne recevra plus d'e-mails commerciaux d'Ads Auto. Désolé pour le dérangement. — [Prénom], Ads Auto

**Liste d'opposition** : avant chaque vague, on compare chaque adresse à la liste d'opposition et on supprime les doublons, **avant** de créer le moindre brouillon. Une adresse désinscrite ne revient jamais, même dans une autre campagne.

---

## 5. Cadence et montée en charge

Gmail affiche des plafonds techniques (de l'ordre de 500 destinataires par jour pour un compte gratuit et 2 000 pour Workspace, à revérifier dans l'aide Google), mais **la limite qui compte est la réputation**, bien en dessous de ces plafonds. Les volumes ci-dessous sont des **recommandations de prudence**, pas des seuils légaux.

| Période | Nouveaux contacts / jour (e1) | Total envoyé / jour (e1 + relances) | Condition pour passer à l'étape suivante |
| --- | --- | --- | --- |
| Semaine 0 | 0 | 5 à 10 e-mails normaux (échanges réels) | SPF, DKIM et DMARC à PASS ; signature légale complète |
| Semaines 1-2 | **10 à 15** | ≤ 25 | Rebonds < 3 %, aucune plainte, au moins une réponse humaine |
| Semaines 3-4 | 20 à 25 | ≤ 40 | Même chose, désinscriptions < 2 % |
| Ensuite | 30 au maximum | ≤ 50 | Revue de la vague avec le fondateur avant chaque nouvelle vague |

Autres règles :
- Envoi **du mardi au jeudi**, entre 8 h et 10 h ou entre 13 h et 15 h. Les envois sont étalés (fonction « Programmer l'envoi » de Gmail), jamais 25 d'un coup.
- **Un destinataire par e-mail**, sans copie et sans copie cachée de masse, sans pièce jointe au premier e-mail, avec **un seul lien**, sans image ni pixel de suivi.
- **Vague** = une liste validée par le fondateur. Propriétaires vague 1 (`P1`) : 60 sociétés au maximum. Marques vague 1 (`M1`) : 20 au maximum. Bilan écrit (`deals`) à la fin de chaque vague : envoyés, rebonds, réponses, désinscriptions, pré-inscriptions (source `utm_campaign`).
- **Arrêt immédiat** si Gmail signale une limite, si les rebonds dépassent 5 % ou s'il y a 2 plaintes : on fait une pause d'une semaine et un bilan.

---

## 6. Processus avec Claude (agent `deals`)

```
fondateur valide la liste ─▶ deals prépare les brouillons ─▶ fondateur relit et envoie ─▶ deals lit les réponses ─▶ CSV + pipeline à jour
```

1. **Liste** : `deals` constitue la liste de la vague dans le fichier de travail (format `prospects-modele.csv`), avec la source de chaque adresse, et vérifie la forme juridique (personne morale) et la liste d'opposition. → **Le fondateur valide la liste** (colonne `statut = à envoyer`).
2. **Brouillons** : `deals` crée **des brouillons Gmail par lots de 10 à 15** (`create_draft`), un par destinataire, avec la ligne personnalisée remplie. **Claude n'utilise jamais `send_message`**, n'envoie jamais rien et ne crée aucun envoi programmé.
3. **Envoi** : le fondateur relit chaque brouillon, corrige si besoin, puis envoie ou programme l'envoi. Il signale le lot envoyé (ou `deals` le constate dans « Envoyés ») ; `deals` remplit `date_e1`.
4. **Lecture des réponses** : chaque jour ouvrable, `deals` lit les fils de la vague (`search_threads`, libellé Gmail `Prospection/P1` ou `Prospection/M1`), classe chaque réponse selon le tableau du § 4, prépare en brouillon les réponses et les accusés de désinscription, et met à jour le CSV.
5. **Relances** : à J+4 et J+10, `deals` prépare en brouillon les relances e2 et e3, **seulement pour les contacts sans réponse et non désinscrits**, si possible dans le même fil que l'e-mail d'origine. Le fondateur les envoie.
6. **Pipeline** : chaque réponse positive devient une ligne dans `team/deals/pipeline.md` (marques) ou un suivi de pré-inscription dans `/admin` (propriétaires).
7. **Bilan de vague** : un handoff `deals` qui donne les chiffres réels et la proposition pour la vague suivante.
