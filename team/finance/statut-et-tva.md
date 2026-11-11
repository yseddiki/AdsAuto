# Statut, TVA et paiement des propriétaires

Tenu par `finance`. Version 1 du 11/11/2026.

**Situation de départ (donnée par le fondateur)** : Ads Auto est une **dénomination commerciale** d'une **personne physique**, indépendante **à titre complémentaire** en Belgique. Seule la formule **Essentiel** (suivi par l'application) est vendue. Le boîtier GPS (Pro) est « en développement » et ne se vend pas. Ads Auto paiera chaque mois des propriétaires de véhicules (particuliers et sociétés) pour qu'ils portent un flocage.

> **Je ne suis pas comptable.** Cette note prépare les décisions et les questions. Chaque point est classé :
> - **Sûr** : lu dans une source officielle ou dans le code, avec la référence ;
> - **À confirmer** : source secondaire ou interprétation, **à faire valider par le comptable** (ou le juriste) avant d'agir.
>
> Tous les montants qui ne viennent pas d'un texte, d'un contrat ou du code sont marqués **exemple** ou **hypothèse**.

---

## 0. En bref

| Question | Recommandation `finance` | Niveau |
| --- | --- | --- |
| Franchise ou assujetti ? | **Assujetti normal (renoncer à la franchise)**, dès le premier contrat payant, parce qu'Ads Auto paie le flocage et des propriétaires qui sont des sociétés : en franchise, la TVA sur ces coûts devient une perte sèche, alors que les marques récupèrent la TVA facturée. | À confirmer (comptable) |
| Mention TVA sur les factures | Assujetti : aucune mention spéciale, mais le n° TVA `BE0…` et le détail de la TVA à 21 %. Franchise : **« Régime particulier de franchise des petites entreprises »**. | À confirmer (libellé) |
| Factures aux marques | **Factures électroniques structurées (Peppol) obligatoires** entre entreprises belges depuis le 1/1/2026, **même en franchise**. Le reçu Stripe ne suffit pas. | Sûr |
| Propriétaires particuliers | **Le point le plus risqué.** Pas de qualification fiscale officielle trouvée. Hypothèse la plus probable : revenus mobiliers (location d'un bien mobilier), ce qui obligerait Ads Auto à **retenir un précompte mobilier de 30 %** et à le déclarer. **Recommandation : vague 1 avec des propriétaires entreprises seulement**, particuliers après avis écrit du comptable ou décision anticipée (SDA). | À confirmer |
| Propriétaires entreprises | Ils facturent Ads Auto (ou autofacturation par Ads Auto, avec accord écrit préalable, via Peppol). Facture reçue = pas de fiche 281.50. | Sûr (règles) / à confirmer (cas) |
| Taxes communales | **Certaines communes bruxelloises taxent les véhicules publicitaires** (Anderlecht, Ville de Bruxelles, Uccle, Woluwe-Saint-Pierre). À vérifier avant de vendre une commune. | À confirmer (juriste) |
| Pilote d'un mois | **Pas rentable** au tarif affiché, quel que soit le coût de flocage retenu en hypothèse. Durée minimale de 3 mois, et seulement avec un flocage peu coûteux (panneaux). | Calcul sur hypothèses |
| Remise pilote / commission agence | **Aucune** au lancement. | Recommandation |
| Mails | Google Workspace Business Starter, 1 utilisateur. | Recommandation |

---

## 1. TVA : franchise des petites entreprises ou assujetti normal

### 1.1 Les règles

| Règle | Contenu | Niveau / source |
| --- | --- | --- |
| Seuil de la franchise | **25 000 € HTVA** de chiffre d'affaires annuel **réalisé en Belgique**. Le seuil est réduit au prorata la première année si l'activité démarre en cours d'année. Inchangé depuis 2016. | Sûr pour le montant (business.belgium.be ; SPF Finances). Prorata : à confirmer (art. 56ter CTVA, source secondaire) |
| Hausse votée | La Chambre a adopté le 17/09/2026 (DOC 56 1593) une hausse progressive : **26 000 € en 2027**, puis 27 000 € (2028), 28 000 € (2029), 29 000 € (2030), 30 000 € (2031). | À confirmer : publication au Moniteur non vérifiée (blog OECCBB) |
| Dépassement en cours d'année (règles 2025) | Ancienne tolérance supprimée au 1/1/2025. **Dépassement de 10 % au maximum** (jusqu'à 27 500 €) : la franchise reste acquise jusqu'au 31/12, le régime normal s'applique au 1er janvier suivant, avec un formulaire e604B à déposer avant le 15/12. **Dépassement de plus de 10 %** : régime normal **immédiat**, sur la **totalité** de l'opération qui fait dépasser le seuil, et e604B à déposer sans délai. | À confirmer : la plupart des sources secondaires concordent (Liantis, Optimeise, Degand), une source dit l'inverse |
| Retour à la franchise | Délai d'attente d'une année civile, e604B à déposer à temps (le 15/12 pour le 1er janvier, le 15/03 pour le 1er avril, etc.). | À confirmer (Liantis) |
| Franchise « UE » (régime SME, depuis le 1/1/2025) | Permet à une entreprise belge d'appliquer la franchise **dans d'autres États membres** si son chiffre d'affaires dans l'UE ne dépasse pas **100 000 €** et si elle respecte le seuil national de chaque État. Elle exige une notification préalable dans Intervat et des déclarations trimestrielles SME. **Sans objet pour Ads Auto** tant qu'il ne vend qu'en Belgique. | Sûr (SPF Finances, page régime SME) |
| Obligations du franchisé | Pas de déclaration TVA périodique. Communication annuelle du chiffre d'affaires belge **avant le 31 mars** (même à 0 €). Listing annuel des clients assujettis. **Déclaration spéciale** pour les services achetés à l'étranger sous autoliquidation (DigitalOcean, SendGrid, Google, Metricool, etc.) : en franchise, cette TVA est **payée et non récupérable**. | À confirmer (Confiancia, Liantis, Optimeise) |
| Déduction | En franchise, **aucune TVA payée sur les achats n'est récupérable**. | Sûr (SPF Finances, régime SME ; Liantis) |
| Facture électronique | Depuis le **1/1/2026**, les factures entre entreprises belges assujetties doivent être des **factures électroniques structurées (Peppol)**. « L'obligation s'applique donc également si vous utilisez le régime de la franchise de taxe pour les petites entreprises. » Exclus : les opérations avec des **particuliers**, entre autres. | Sûr (efacture.belgium.be) |
| Assujetti normal | Déclarations TVA **trimestrielles** (petites entreprises), à déposer et payer au plus tard le 25 du mois qui suit le trimestre (exemple de la source : T1 2026, au plus tard le 25/04/2026). Listing clients annuel. TVA récupérable sur les achats professionnels. | À confirmer (délais, Forum for the Future) |

### 1.2 Conséquences pour Ads Auto

**a) Facturer des marques assujetties.** Une marque assujettie qui déduit totalement la TVA paie **le même coût net** dans les deux régimes : 249 € sans TVA (franchise) ou 249 € + 52,29 € de TVA qu'elle récupère (assujetti). **Le régime ne change donc rien pour la plupart des clients. Il change le coût d'Ads Auto** :

- **En franchise**, Ads Auto paie la TVA sur le flocage, sur les factures des propriétaires assujettis, sur les outils et sur la publicité, sans pouvoir la récupérer (+21 % sur ces coûts) ;
- **en assujetti**, cette TVA est récupérée.

Exception : les clients qui **ne récupèrent pas** la TVA (écoles, professions médicales, ASBL et autres activités exonérées, art. 44 CTVA) paient 21 % de moins en franchise. Ce sont des cibles M2 secondaires dans `team/deals/prospection-marques.md`, pas le cœur de cible.

**b) Seuil vite atteint.** À 249 € HTVA par véhicule et par mois (valeur de production, `.do/app.yaml` : `PLAN_ESSENTIEL_EUR = "249"`), **25 000 € correspondent à environ 100 véhicules-mois par an** (25 000 / 249 = 100,4), soit environ 8 véhicules floqués toute l'année. Si le projet marche, la franchise saute dans l'année, et le passage en cours d'année (e604B, factures à refaire avec TVA) est une source d'erreurs.

**c) Effet sur la grille 249 / 349 € et sur Stripe.**

| | Assujetti normal | Franchise |
| --- | --- | --- |
| Prix affiché | 249 € **HTVA**, TVA 21 % en sus (= 301,29 € TVAC). Le site actuel est correct. | 249 €, avec « TVA non applicable » et la mention de franchise. Il faut retirer « HTVA » et « + TVA 21 % » partout. |
| Code (pour `dev`, je ne touche à rien) | `VAT_RATE = 0.21` (`src/lib/plans.ts`) reste. Dans Stripe : créer un taux de TVA 21 % **exclusif** et renseigner `STRIPE_TAX_RATE_ID`. | `VAT_RATE` doit dépendre de `COMPANY_VAT_REGIME` (0 en franchise). `STRIPE_TAX_RATE_ID` vide, `STRIPE_AUTOMATIC_TAX` différent de `true`, mention de franchise sur les documents. |
| Pro GPS 349 € | **Ne pas afficher de prix** tant que le boîtier ne se vend pas (tâche #16). Aucun prix plancher n'est proposé pour Pro. | Idem |
| Facture légale | **Peppol** dans les deux cas pour une marque belge assujettie. Le reçu ou la facture Stripe n'est pas la facture légale : il faut un outil de facturation Peppol (au choix du comptable), et les documents Stripe doivent être présentés comme des reçus de paiement. | Idem |
| Frais Stripe (tarif public BE) | Carte standard de l'EEE : 1,5 % + 0,25 €. Bancontact : 0,35 €. Stripe Billing (abonnements) : 0,7 % du volume. Sur 249 € payés par carte, cela fait **environ 5,73 €** (calcul). | Idem |

**d) Recommandation chiffrée (tous les montants sont des exemples).** Base : un véhicule, campagne de 6 mois, prix 249 € HTVA par mois, propriétaire payé 95 € par mois (**hypothèse** : milieu de la fourchette de 85 à 105 € que donne le simulateur `src/app/proprietaires/earnings.ts` pour une camionnette à Bruxelles et 400 km par semaine ; grille **non validée**), frais Stripe 6 € par mois, flocage tout compris (conception, impression, pose, retrait) **hypothèse** 800 € HTVA.

| Scénario (6 mois, 1 véhicule) | Assujetti normal | Franchise | Écart |
| --- | --- | --- | --- |
| Propriétaire **particulier** (pas de TVA sur sa rémunération) | 6 × (249 − 95 − 6) − 800 = **+88 €** | 6 × 148 − 800 × 1,21 = **−80 €** | 168 € |
| Propriétaire **société assujettie** (facture 95 € + 21 %) | **+88 €** (TVA récupérée) | 6 × (249 − 114,95 − 6) − 968 = **−200 €** | 288 € |
| Flocage **faible** (hypothèse 400 €), propriétaire particulier | 888 − 400 = **+488 €** | 888 − 484 = **+404 €** | 84 € |

Règle simple : **l'écart vaut 21 % des coûts soumis à la TVA** (flocage + factures des propriétaires assujettis + outils + publicité). Il est supérieur ou égal à la marge dès que le flocage dépasse quelques centaines d'euros.

- **Coûts élevés** (Ads Auto achète le flocage, propriétaires sociétés, publicité payante) : **assujetti normal**, sans hésitation.
- **Coûts faibles** (flocage payé directement par la marque au floqueur, propriétaires particuliers seulement, presque aucun outil payant) : la franchise est défendable **pour une phase de test**, avec une sortie prévue avant 25 000 €.
- **Ads Auto est dans le premier cas** : le site promet « flocage, pose et retrait à nos frais » (`/proprietaires`) et « flocage compris » (`/#formules`). **Recommandation : assujetti normal dès le départ.** À valider par le comptable, en tenant compte du fait que le fondateur est salarié par ailleurs (sans effet sur la TVA, à confirmer).

### 1.3 Mention exacte pour les factures et les contrats

- **Si assujetti normal (recommandé)** : pas de mention spéciale. Il faut, entre autres : le numéro de TVA `BE0xxx.xxx.xxx`, le numéro de TVA du client, un numéro de facture séquentiel, la date, la nature du service et la période (« Campagne [réf.], [mois], [n] véhicule(s), formule Essentiel »), la base HTVA, le taux de 21 % et le montant de la TVA. Base : AR n° 1 TVA, art. 5. **Liste exacte à faire valider par le comptable.**
- **Si franchise** : **« Régime particulier de franchise des petites entreprises »**. Certains praticiens ajoutent « (article 56bis du Code de la TVA) » (Confiancia), ce qui ne nuit pas. Ne pas écrire « TVA 0 % » ni afficher de montant de TVA. Libellé à faire confirmer par le comptable (AR n° 19 TVA).
- **Si autofacturation** (factures des propriétaires établies par Ads Auto, voir § 3.2) : mention **« Autofacturation »** sur chaque facture. À confirmer.
- **Contrats** (marques et propriétaires) : « [Prénom Nom], entreprise personne physique exerçant sous la dénomination Ads Auto, n° d'entreprise 0xxx.xxx.xxx, [adresse] », suivi de « Prix en euros hors TVA ; TVA 21 % en sus » (assujetti) ou de la mention de franchise. **Ne jamais écrire « SRL »** : `.do/app.yaml` contient aujourd'hui `COMPANY_LEGAL_FORM = SRL`, ce qui est **faux** pour une personne physique (pour `dev`, tâche #16).

---

## 2. Mentions légales obligatoires (personne physique)

| Où | Quoi | Niveau / source |
| --- | --- | --- |
| **Site** (page « Mentions légales », accessible en permanence) | Nom (prénom et nom de la personne physique) et dénomination « Ads Auto » ; **adresse géographique** où l'activité est exercée ; **e-mail et téléphone** professionnels (« au minimum une adresse e-mail et un n° de téléphone ») ; **numéro d'entreprise** ; numéro de TVA si assujetti ; codes de conduite éventuels. | Sûr : SPF Économie, *Obligations d'information dans le cadre du e-commerce* (28/09/2026), art. XII.6 § 1er CDE |
| **Factures** | Voir § 1.3. Numéro d'entreprise. | Sûr (AR n° 1) ; détail à confirmer |
| **E-mails commerciaux, devis, contrats, lettres, bons de commande** | Nom, dénomination, adresse, numéro d'entreprise. Pour les e-mails : même pied légal que dans `team/deals/regles-envoi.md`. | À confirmer : art. III.25 CDE, texte à relire sur Justel |
| **Forme juridique** | **Aucune** : ne pas afficher « SRL », « SA », etc. On peut écrire « entreprise personne physique » ou « indépendant ». | Sûr (pas de société) |

**La dénomination « Ads Auto » doit-elle être inscrite à la BCE ?** Une personne physique peut exercer sous son nom ou sous un nom commercial. La dénomination se déclare lors de l'inscription au guichet d'entreprises (ou par modification ensuite). **Recommandation : l'inscrire.** Le fondateur pourra alors signer et facturer en tant qu'« Ads Auto », et une marque qui vérifie sur BCE Public Search trouvera ce nom. Le caractère **obligatoire** de cette inscription n'a pas été confirmé par une source officielle : **à confirmer** (guichet ou comptable). Cette inscription ne protège pas la marque : un dépôt Benelux (OBPI) est une démarche séparée, facultative.

**Domicile ou domiciliation ?** L'adresse à publier est celle du **lieu où l'activité est exercée** (SPF Économie). Pour une personne physique, c'est en pratique le domicile, inscrit à la BCE et **visible publiquement** (BCE Public Search). Une adresse de domiciliation (centre d'affaires) n'est admissible que si elle correspond à une unité d'établissement réellement inscrite. **À confirmer** avec le guichet, ainsi que :

- le bail du logement, qui peut interdire une activité professionnelle ;
- la protection de la résidence principale par une **déclaration d'insaisissabilité** devant notaire (business.belgium.be), utile parce que la responsabilité d'une personne physique est illimitée.

**Coûts d'installation** (business.belgium.be) : inscription à la BCE par un guichet agréé **111,50 €** ; activation de la TVA gratuite en ligne (SPF Finances) ou 60 à 80 € par un guichet ; compte bancaire professionnel non obligatoire mais « fortement conseillé ».

---

## 3. Paiement des propriétaires (point le plus risqué)

Ce que fait le code aujourd'hui (`src/lib/payouts.ts`) : un montant mensuel fixé dans la convention, au prorata des jours floqués, payé par virement, puis un e-mail « versement effectué ». **Rien n'y est prévu pour une retenue, une facture ou une autofacture.** Le site dit aux propriétaires : « Ces revenus sont à déclarer selon votre situation (société, indépendant ou particulier). » Cela ne règle pas **les obligations d'Ads Auto**.

### 3.1 Propriétaires particuliers

**Aucune position officielle n'a été trouvée** sur la publicité posée sur le véhicule d'un particulier (ni circulaire, ni décision anticipée, ni question parlementaire). Il y a trois qualifications possibles :

| Qualification | Base | Ce qu'elle impliquerait pour Ads Auto | Ce qui la rend probable ou non |
| --- | --- | --- | --- |
| **A. Revenus mobiliers** : location ou concession de l'usage d'un **bien mobilier** (la surface du véhicule) | Art. 17 § 1er, 3° CIR 92 | **Précompte mobilier de 30 %** (taux de principe, art. 269 CIR 92) **à retenir à la source** par Ads Auto, débiteur des revenus. Ads Auto doit aussi déposer une déclaration au précompte mobilier (type 273) et verser le précompte au Trésor. Le ministre des Finances l'a confirmé pour des revenus de location de biens mobiliers : « Le redevable du précompte mobilier est le débiteur des revenus » (réponse à la question écrite n° 5-10412, Sénat, 2014). Base de calcul (forfait de frais ?) : **à confirmer**. | **La plus probable** si le propriétaire ne fait que laisser son véhicule floqué en roulant normalement. |
| **B. Revenus divers** | Art. 90 CIR 92 | Le 5° vise les supports publicitaires, mais **uniquement sur un emplacement « immeuble par nature »** (texte cité dans l'arrêt de la Cour constitutionnelle n° 93/2014) : **il ne s'applique pas à un véhicule**. Le 1° (profits occasionnels) suppose une opération **occasionnelle**, difficile à soutenir pour un paiement mensuel sur 3 à 12 mois. | Peu probable. |
| **C. Revenus professionnels** (le particulier exerce en fait une activité) | Art. 23 et suivants, art. 57 CIR 92 | Ads Auto devrait établir une **fiche 281.50** et un relevé 325.50 (sinon la dépense n'est pas déductible). Le propriétaire devrait être indépendant (INASTI) et, le cas échéant, s'identifier à la TVA. | Probable si la convention impose des **trajets, zones ou kilomètres** (objectifs A → B), si l'application doit être lancée à chaque trajet, ou si le particulier gère plusieurs véhicules. |

**Autres risques pour un particulier**
1. **TVA** : exploiter un bien de façon permanente pour en tirer des revenus peut constituer une activité économique. Le particulier pourrait devenir assujetti (en franchise) et devoir s'identifier. **À confirmer.**
2. **Requalification** : des consignes de conduite suivies par GPS, avec un contrôle, rapprochent la convention d'un **service sous instructions**, voire d'une relation de travail. **À confirmer (juriste).**
3. **Véhicule en leasing ou de société** : le particulier n'en est pas propriétaire. Il faut l'accord écrit du bailleur ou de l'employeur, et le paiement revient peut-être à ce dernier.

**Recommandation `finance`**
- **Vague 1 : propriétaires entreprises seulement** (sociétés et indépendants inscrits à la BCE). C'est déjà la cible P1 de `deals` (personnes morales).
- **Particuliers : rien n'est signé** avant un **avis écrit du comptable**, et idéalement une **décision anticipée du SDA** (Service des Décisions Anticipées du SPF Finances : impôts directs et TVA). La question à poser : *« Un particulier perçoit X € par mois d'une entreprise belge pour laisser poser un flocage publicitaire sur son véhicule privé, qu'il utilise normalement. Qualification à l'IPP, précompte mobilier à retenir par le débiteur, assujettissement TVA du particulier ? »*
- Si le précompte mobilier est confirmé, il faudra : des montants **bruts** dans la convention (« dont précompte mobilier retenu ») ; une retenue et une déclaration 273 à chaque paiement ; un champ de retenue dans `payouts` (tâche future pour `dev`).
- Pour les particuliers : **aucun objectif de trajet au contrat**, seulement « véhicule utilisé normalement, flocage maintenu, application de suivi activée ». Les objectifs A → B restent réservés aux propriétaires entreprises.

### 3.2 Propriétaires sociétés et indépendants

| Point | Contenu | Niveau |
| --- | --- | --- |
| Pièce justificative | **Facture du propriétaire** à Ads Auto : « mise à disposition d'espace publicitaire sur le véhicule [plaque], campagne [réf.], [mois] ». TVA de 21 % si le propriétaire est assujetti normal, sinon la mention de franchise. Entre entreprises belges assujetties : **Peppol** depuis 2026. | Sûr (Peppol) ; taux de 21 % à confirmer |
| Autofacturation | Possible : Ads Auto calcule déjà le montant au prorata (`computePayouts`) et peut établir la facture **au nom du propriétaire**. Conditions : **accord préalable écrit** entre les deux parties, et **procédure d'acceptation de chaque facture** par le propriétaire. « Self-billing is possible via Peppol. » Mention « Autofacturation ». | Sûr (einvoice.belgium.be) ; mention à confirmer |
| Fiche 281.50 | Elle n'est **pas due quand une facture (ou un document en tenant lieu) a été établie** : art. 57 CIR 92 modifié en 2022, circulaire 2022/C/96. Sans facture, une fiche est nécessaire, sinon la dépense n'est pas déductible. | À confirmer (sources secondaires citant la circulaire) |
| Effet sur le statut du propriétaire | **Société** : revenu ordinaire, TVA selon son régime ; vérifier que l'activité entre dans son objet (pas de blocage, en principe). **Indépendant en personne physique** : revenu professionnel ajouté à son activité ; s'il est en franchise, ce montant compte dans **son** seuil de 25 000 € ; s'il ne réalise que des opérations exonérées (art. 44), la mise à disposition d'espace publicitaire est **une activité taxée en plus** à déclarer. **Véhicule en leasing** : accord du bailleur. | À confirmer |

**Pourquoi c'est aussi un argument pour l'assujettissement d'Ads Auto** : avec des propriétaires sociétés, chaque versement porte 21 % de TVA. En franchise, Ads Auto la perd (exemple : 95 € + 19,95 € de TVA par véhicule et par mois).

### 3.3 Taxes communales sur les véhicules publicitaires

Plusieurs communes bruxelloises ont un **règlement-taxe** qui vise les véhicules publicitaires :

- **Anderlecht** : « Tous les véhicules à moteur et remorques opérant de la publicité, circulant ou se trouvant en stationnement sur la voie publique ». Les véhicules qui ne portent que les données de leur propriétaire sont exclus. Le règlement trouvé couvre 2022-2025.
- **Ville de Bruxelles** : taxe sur l'apposition d'imprimés publicitaires sur des véhicules (règlement révisé au 1/1/2023), et stands publicitaires pour les véhicules stationnés.
- **Uccle** : taxe sur la circulation d'appareils de publicité.
- **Woluwe-Saint-Pierre** : taxe sur l'apposition d'imprimés publicitaires sur véhicules, 2025-2027.

**Qui est redevable, quel montant, quels véhicules** : non vérifié. **À confirmer avant de vendre une campagne dans une commune.** Cela peut changer la marge et la promesse faite aux propriétaires. À intégrer à la question au juriste (`regles-envoi.md` § 2.6).

---

## 4. Indépendant à titre complémentaire

### 4.1 Cotisations sociales (INASTI, montants 2026)

| Élément | Montant | Source |
| --- | --- | --- |
| Pas de cotisation (définitive) si le revenu professionnel net de l'année est **inférieur à** | **1 922,16 €** | INASTI, *Cotisations 2026* (janvier 2026) et page « Indépendant à titre complémentaire » |
| Au-delà | **20,50 %** du revenu jusqu'à 75 024,54 €, puis **14,16 %** de 75 024,54 € à 110 562,42 € | INASTI |
| Cotisation **provisoire** en début d'activité (jusqu'à la fin de la 3e année civile complète) | **98,51 € par trimestre**, régularisée ensuite à la hausse ou à la baisse. Une réduction est possible sur demande, avec des éléments objectifs, si le revenu estimé est inférieur à 1 922,16 €. | INASTI, *Cotisations 2026* |
| À partir de **17 374,08 €** de revenu | Cotisations calculées comme pour un indépendant à titre principal | INASTI |
| Frais de gestion de la caisse | En plus des cotisations, montant propre à chaque caisse | INASTI |
| Droits sociaux | Cotisations nulles ou réduites : pas de droits supplémentaires ; ceux de l'emploi salarié sont conservés | INASTI |

- Le statut complémentaire suppose une **activité salariée** (ou un revenu de remplacement) en parallèle. Conditions exactes à faire confirmer par la caisse d'assurances sociales.
- **À vérifier dans le contrat de travail du fondateur** : clause d'exclusivité, de non-concurrence ou d'autorisation préalable.
- **Impôt** : le bénéfice d'Ads Auto s'ajoute au salaire à l'IPP, donc il est taxé au **taux marginal** du fondateur. Il faut provisionner l'impôt et voir avec le comptable s'il faut faire des **versements anticipés**.

### 4.2 Quand passer en société (SRL)

**Repères, à faire chiffrer par le comptable sur les chiffres réels** :

- **Fiscalité** : le taux réduit de l'ISOC (20 % sur les premiers 100 000 €, 25 % au-delà) exige une rémunération du dirigeant d'au moins **50 000 €** (exercice 2026, indexée ensuite ; environ 51 000 € annoncés pour 2027, à confirmer). Sans cette rémunération, c'est 25 %, auxquels s'ajoute l'impôt sur les dividendes. **Tant que le bénéfice reste modeste, la SRL n'apporte presque pas d'avantage fiscal.**
- **Raisons de passer en SRL plus tôt** :
  1. la **responsabilité illimitée** de la personne physique (flocage sur des véhicules de tiers, retrait qui abîme une peinture, contrats avec des marques) ;
  2. la crédibilité auprès des agences et des grandes marques ;
  3. l'arrêt de l'emploi salarié, qui fait basculer en indépendant à titre principal (cotisation minimale de 890,42 € par trimestre, INASTI 2026).
- **Déclencheurs proposés** (à valider) : premier contrat d'agence ou de grande marque, **ou** bénéfice annuel durablement élevé (seuil à faire calculer par le comptable), **ou** flotte de plusieurs dizaines de véhicules de tiers.

### 4.3 Assurances (à faire chiffrer par un courtier)

| Risque | Couverture à prévoir | Niveau |
| --- | --- | --- |
| Peinture abîmée à la pose ou au retrait, réclamation d'un propriétaire | Contrat de sous-traitance avec le floqueur, avec sa **RC professionnelle** et une clause de responsabilité ; **RC exploitation et RC professionnelle d'Ads Auto** en second rideau. Photos avant et après, déjà promises sur `/proprietaires`. | Recommandé (pas d'obligation légale trouvée pour cette activité, à confirmer) |
| Le véhicule floqué a un accident ; dégâts au flocage | Préciser dans la convention qui paie le remplacement du flocage. L'assurance du propriétaire ne couvre pas forcément un film qui ne lui appartient pas. | À confirmer (courtier) |
| Information de l'assureur du propriétaire | Le flocage publicitaire peut constituer une **modification du risque** à déclarer. Ajouter à la convention l'obligation de prévenir son assureur. | À confirmer (courtier) |
| Données GPS, RGPD | Hors périmètre finance ; voir `qa` et le juriste. | — |

---

## 5. Réponses aux demandes de `deals` (handoff du 11/11/2026)

### 5.1 Prix de production

| Variable | Valeur en production | Source | Avis `finance` |
| --- | --- | --- | --- |
| `PLAN_ESSENTIEL_EUR` | **249** € HTVA par véhicule et par mois | `.do/app.yaml` l. 103-105 | **À garder pour les campagnes de 6 et 12 mois.** Il est insuffisant pour 1 mois et ne suffit pour 3 mois qu'avec un flocage peu coûteux (§ 5.2). Aucune donnée réelle ne justifie de le changer : à revoir après les 2 premiers devis de floqueur. |
| `PLAN_PRO_EUR` | 349 | `.do/app.yaml` l. 106-108 | **Pas de prix affiché ni vendu** tant que le boîtier est en développement. |

**Prix plancher d'une campagne** (formule à utiliser par `deals` avant tout devis) :

> prix mensuel minimum HTVA = rémunération du propriétaire + frais de paiement (environ 6 €) + **coût du flocage ÷ durée en mois**

Exemples (hypothèses de rémunération 95 € et de frais 6 €) :
- flocage 400 € : 501 € sur 1 mois, **234 € sur 3 mois**, 168 € sur 6 mois ;
- flocage 800 € : 901 € sur 1 mois, 368 € sur 3 mois, **234 € sur 6 mois**.

Ces prix ne couvrent **ni les coûts fixes ni la publicité**.

### 5.2 Rentabilité d'un pilote d'un mois

Marge par véhicule, en régime assujetti, propriétaire particulier, au prix de 249 €. Contribution avant flocage : 249 − 95 − 6 = **148 € par mois** (hypothèses ci-dessus).

| Flocage (hypothèse, HTVA) | 1 mois | 3 mois | 6 mois | 12 mois | Mois pour amortir |
| --- | --- | --- | --- | --- | --- |
| 400 € (panneaux latéraux) | **−252 €** | +44 € | +488 € | +1 376 € | 2,7 |
| 800 € | **−652 €** | −356 € | +88 € | +976 € | 5,4 |
| 1 500 € (flocage complet) | **−1 352 €** | −1 056 € | −612 € | +276 € | 10,1 |

**Les trois coûts de flocage sont des hypothèses de travail, pas des devis.** À remplacer par **2 devis de floqueurs bruxellois** (panneaux latéraux et flocage complet, pour une camionnette type), y compris le retrait.

**Conclusion** : **un pilote d'un mois au tarif affiché perd de l'argent** dans tous les cas. Les options, à décider par le fondateur :

1. **Pilote de 3 mois minimum**, en **panneaux latéraux** seulement (flocage d'au plus 440 € environ pour rester à l'équilibre) ; **recommandé**.
2. Pilote d'un mois avec des **frais de mise en place facturés à part** (le coût du flocage, sur devis). Cela contredit « flocage compris » sur le site : il faudrait l'écrire dans la proposition.
3. Faire de 3 mois la durée minimale sur le site (retirer l'option 1 mois de `MONTH_OPTIONS`) ou vendre l'option 1 mois plus cher. Décision de prix : **humain** ; changement de code : `dev`.

### 5.3 Remise pilote et commission d'agence

- **Remise pilote : aucune.** Avec 148 € de contribution par mois (hypothèse), une remise de 10 % (24,90 €) allonge l'amortissement du flocage de 800 € de 5,4 à 6,5 mois. Contreparties sans coût proposées : bilan détaillé de fin de pilote, priorité sur les véhicules d'une commune, citation de la marque seulement avec son accord écrit.
- **Commission d'agence : aucune au lancement** (vague M1). Si une agence l'exige plus tard, la décision revient au fondateur, au cas par cas, uniquement pour des campagnes de **6 mois ou plus** et une fois les coûts réels de flocage connus. À titre d'**exemple** de calcul seulement : 10 % de 249 € = 24,90 € par véhicule et par mois à retirer de la marge. Ce n'est pas une proposition de taux.

### 5.4 Google Workspace ou messagerie Infomaniak

| | Google Workspace Business Starter | Messagerie Infomaniak (Service Mail) |
| --- | --- | --- |
| Prix | **6,80 € par utilisateur et par mois** avec engagement annuel, **8,10 €** en mensuel flexible (page d'aide Google). Pour 1 utilisateur : **81,60 à 97,20 € par an HTVA**. | Page officielle : à partir de **CHF 2.29 par mois** ; des comparatifs en euros donnent de 1,50 à 1,80 € par mois. **Prix exact à relever le jour de l'achat.** |
| Avantage | La boîte reste Gmail : le connecteur Gmail de Claude (brouillons, lecture des réponses) fonctionne tel quel (`regles-envoi.md`, option A). | Coût faible, tout chez le même fournisseur que le domaine |
| Limite | Prix plus élevé | Les réponses doivent être relevées dans Gmail pour que Claude les lise (option B, plus fragile) |
| TVA | Fournisseur établi dans l'UE hors de Belgique (à vérifier sur la facture) : autoliquidation. Neutre si assujetti ; **en franchise, 21 % à payer en plus par déclaration spéciale.** | Selon l'entité qui facture : à vérifier |

**Recommandation : Google Workspace Business Starter, 1 utilisateur, engagement annuel.** La différence, de l'ordre de 60 à 80 € par an (exemple), est faible face au risque de perdre la réponse d'un prospect. La dépense est **à valider par le fondateur**.

---

## 6. Informations à demander au fondateur

Pour configurer le site (variables DigitalOcean, en `RUN_AND_BUILD_TIME` ou avec des pages dynamiques : voir le bug n° 1 du handoff `qa` du 11/11) et les contrats :

| # | Variable ou question | Ce qu'il faut exactement | Exemple de format |
| --- | --- | --- | --- |
| 1 | `COMPANY_SIGNATORY` | Prénom et nom **exactement comme inscrits à la BCE** | « Prénom Nom » |
| 2 | `COMPANY_ADDRESS` | Adresse géographique où l'activité est exercée, **telle qu'inscrite à la BCE** (rue, numéro, boîte, code postal, commune). Accord pour qu'elle soit publiée sur le site ? Domicile ou domiciliation ? | « Rue …, n° …, 1000 Bruxelles » |
| 3 | `COMPANY_VAT` | **Numéro d'entreprise BCE** (10 chiffres) et, si la TVA est activée, le numéro de TVA | `0123.456.789` / `BE0123456789` |
| 4 | `COMPANY_VAT_REGIME` | `assujetti` (recommandé) ou `franchise`, **et la date d'effet** (déclaration 604A, ou option pour le régime normal) | `assujetti` |
| 5 | Dénomination | « Ads Auto » est-elle **inscrite à la BCE** comme dénomination commerciale ? **Oui ou non** | oui / non |
| 6 | `COMPANY_LEGAL_FORM` | **À vider ou à remplacer** : aujourd'hui « SRL » dans `.do/app.yaml`, ce qui est faux | « Entreprise personne physique » |
| 7 | Téléphone professionnel | Exigé sur le site avec l'e-mail (SPF Économie, art. XII.6 CDE) | « +32 … » |
| 8 | Date de début d'activité et caisse d'assurances sociales | Pour vérifier le statut complémentaire | — |
| 9 | Comptable | Nom du comptable, outil de facturation **Peppol** choisi, accord sur les points « à confirmer » de cette note | — |
| 10 | IBAN professionnel | Pour le virement de repli et les factures | — |

---

## Points à faire valider par le comptable (liste de travail)

1. Assujetti normal plutôt que franchise, date d'effet, déclarations trimestrielles.
2. Libellés exacts : facture assujetti, mention de franchise, mention « Autofacturation ».
3. Facturation Peppol des marques : outil, numérotation, rôle des reçus Stripe, délai d'émission des factures pour un abonnement payé d'avance.
4. **Particuliers** : qualification (revenus mobiliers, divers ou professionnels), précompte mobilier et base de calcul, déclaration 273, TVA du particulier. Opportunité d'une **demande au SDA**.
5. Propriétaires entreprises : convention d'autofacturation, fiche 281.50 (non due s'il y a facture ?), taux de TVA de 21 % sur la mise à disposition d'espace publicitaire.
6. Taxes communales sur les véhicules publicitaires (avec le juriste).
7. Cotisations INASTI provisoires (demande de réduction ?), versements anticipés à l'IPP, moment opportun pour passer en SRL.
8. Assurances : RC professionnelle et RC exploitation, convention avec le floqueur.

---

## Sources (consultées le 11/11/2026)

- SPF Finances, régime SME (franchise UE) : https://finance.belgium.be/en/node/18249
- e-facture (SPF Finances / BOSA), champ de l'obligation : https://efacture.belgium.be/fr/article/pour-qui-la-facturation-electronique-deviendra-t-elle-obligatoire
- e-invoice, FAQ B2B (autofacturation, PDF, tolérance) : https://einvoice.belgium.be/en/FAQ/general-questions-b2b
- Belgium.be (business), créer une entreprise individuelle (coûts, TVA, compte, insaisissabilité) : https://business.belgium.be/fr/creer-votre-entreprise/enregistrer-votre-entreprise/creer-une-entreprise-individuelle
- SPF Économie, *Obligations d'information dans le cadre du e-commerce* (28/09/2026), art. XII.6 CDE : https://economie.fgov.be/sites/default/files/Files/Entreprises/guidelines-obligations-information-dans-le-cadre-du-e-commerce.pdf
- INASTI, *Cotisations 2026* (janvier 2026) : https://www.inasti.be/sites/rsvz/files/2024-01/folder_cotisations_sociales.pdf
- INASTI, indépendant à titre complémentaire : https://www.inasti.be/fr/independant-titre-complementaire
- INASTI, combien de cotisations : https://www.inasti.be/fr/faq/combien-de-cotisations-sociales-dois-je-payer
- Sénat, question écrite n° 5-10412 (précompte mobilier, location de biens mobiliers) : https://senate.be/www/?LANG=fr&LEG=5&MIval=Vragen%2FSchriftelijkeVraag&NR=10412
- Cour constitutionnelle n° 93/2014 (texte de l'art. 90, 5° CIR 92) : https://etaamb.openjustice.be/fr/loi_n2014204140.html
- Liantis, réforme de la franchise : https://www.liantis.be/fr/nouvelles/r%C3%A9forme-du-r%C3%A9gime-de-la-franchise-de-taxe-pour-les-petites-entreprises
- Optimeise, franchise art. 56bis : https://optimeise.be/blog/regime-franchise-tva-article-56bis
- Confiancia, franchise TVA (mention, listing) : https://confiancia.be/franchise-tva/
- OECCBB, hausse du seuil vers 30 000 € : https://blog.oeccbb.be/fr/article/regime-petite-entreprise-le-seuil-passera-progressivement-a-30.000-eur/32554
- Forum for the Future, franchise : ce qui change en 2026 : https://blog.forumforthefuture.be/fr/article/franchise-tva-pour-petites-entreprises-ce-qui-change-en-2026/30813
- Forum for the Future, circulaire 2022/C/96 (fiches 281.50) : https://blog.forumforthefuture.be/fr/article/circulaire-2022c96-relative-a-la-diminution-des-charges-administratives-en-matiere-de-fiches-281.50/16220
- Règlements communaux : Anderlecht https://www.anderlecht.be/sites/default/files/medias/Files/Reglementen%20en%20formulieren/%20formulaireFacturation/PUB1%20FR.pdf ; Woluwe-Saint-Pierre https://woluwe1200.be/app/uploads/2025/01/40-RT-apposition-imprim-pub-sur-vehicules-Extrait-FR-Ns.pdf ; Ville de Bruxelles https://www.bruxelles.be/taxes-communales ; Uccle https://www.uccle.be/sites/default/files/filemanager/Legal/Taxes/Reglement_Taxe_circulation_appareils_publicitaires_voie_publique_2023_REGL_TAXES_U1180_fr.pdf
- ISOC, taux réduit et rémunération minimale : https://www.partena-professional.be/fr/actualites/optimisez-encore-en-2026-votre-remuneration-pour-preserver-le-taux-reduit-dimpot-des
- Stripe, tarifs Belgique : https://stripe.com/fr-be/pricing
- Google Workspace, forfaits flexible et annuel : https://knowledge.workspace.google.com/admin/billing/compare-flexible-and-annual-fixed-term-payment-plans?hl=fr
- Infomaniak, messagerie : https://www.infomaniak.com/fr/workspace/messagerie-webmail
- Code du dépôt : `src/lib/plans.ts`, `src/lib/config.ts`, `src/lib/stripe.ts`, `src/lib/payouts.ts`, `src/app/proprietaires/earnings.ts`, `.do/app.yaml`
