---
mission: emails-parcours
agent: dev
date: 2026-11-06
statut: à relire
pour: orchestrateur, qa, humain (relecture des textes)
---

## Résumé
9 e-mails transactionnels ajoutés au parcours marque et propriétaire (`src/lib/email/lifecycle-templates.ts`, charte « la plaque »). Chacun est branché sur la transition d'état, donc envoyé une seule fois. Chacun a son aperçu `/apercu-emails/<type>`.
Les envois passent par `sendQuietly` : une erreur (construction, base, SendGrid) est journalisée (`[email:error] …`) et ne fait jamais échouer l'action métier.
Au passage, trois transitions sont devenues atomiques pour que l'e-mail parte une seule fois : choix du rôle, statut du véhicule, passage « en préparation » d'une campagne.

## Livrables (non commités, branche main)
- `src/lib/email/lifecycle-templates.ts` (nouveau). Exporte `sendQuietly`, `brandWelcomeEmail`, `ownerWelcomeEmail`, `orderReceivedEmail`, `proposalAcceptedBrandEmail`, `paymentConfirmedEmail`, `vehicleReceivedEmail`, `vehicleApprovedEmail`, `vehicleRejectedEmail`, `campaignOfferEmail`. Les liens sont absolus (`SITE_URL` de `config.ts`) et toute donnée utilisateur passe par `esc`.
- Branchements :
  | E-mail | Où | Déclencheur (une fois) |
  | --- | --- | --- |
  | Bienvenue marque / propriétaire | `src/app/actions.ts` `completeSignup` | `UPDATE users SET role … WHERE role IS NULL RETURNING`. Sur un double envoi, il n'y a plus de deuxième marque ni de deuxième prestataire créé |
  | Commande reçue (récap HTVA/TVAC + lien `/contrats/<id>/signer`) | `src/app/commander/actions.ts` | création de la commande |
  | Proposition acceptée (marque + contact de la proposition) | `src/lib/sales.ts` `acceptProposal` | après le verrou d'acceptation existant |
  | Paiement confirmé / campagne en préparation (flocage sous `WRAP_DELAY_DAYS` jours, date limite, envoi des visuels) | `src/lib/contracts.ts` `notifyReadyForWrap` | `UPDATE campaigns SET status='en-preparation' WHERE status IN ('a-payer','a-signer') RETURNING`, dans `markCampaignPaid` (webhook Stripe, retour de paiement, paiement démo, virement admin) et dans `markSigned` (payé avant signature) |
  | Véhicule reçu (vérification sous 48 h) | `src/app/api/vehicules/route.ts` | création du véhicule |
  | Véhicule validé / refusé (+ motif) | `src/app/actions.ts` `setVehicleStatus` (l'action est là, pas dans `admin/actions.ts`) | mise à jour conditionnelle sur l'ancien statut. Validé : `en-verification` ou `refuse` → `disponible`. Refusé : `en-verification` ou `disponible` → `refuse` |
  | Nouvelle campagne proposée | `src/app/actions.ts` `adminProposeVehicle` | `INSERT offers … ON CONFLICT DO NOTHING RETURNING`, rien n'est renvoyé si l'offre existe déjà |
- Aperçus (mode démo, données fictives, sans lecture de la base) : `/apercu-emails/` + `bienvenue-marque`, `bienvenue-proprietaire`, `commande-recue`, `paiement-confirme`, `proposition-acceptee`, `vehicule-recu`, `vehicule-valide`, `vehicule-refuse`, `campagne-proposee`.

## Vérifications
- `npx tsc --noEmit` : OK.
- Script temporaire (PGlite en mémoire, supprimé ensuite) : 23/23 OK.
  - échappement d'un `<script>` ;
  - liens absolus ;
  - les 9 aperçus en 200, sans « undefined / NaN / null » ;
  - `sendQuietly` absorbe une exception ;
  - proposition acceptée : e-mail à la marque et au contact ;
  - 4 appels à `markCampaignPaid`, dont 3 simultanés : 1 seul « paiement confirmé » et 1 seul interne « À planifier » ;
  - payé puis signé : 1 seul e-mail.
- `scripts/flow-test.ts` (parcours complet) : tout vert, pas de régression.
- Pas de `build` ni de `dev` lancés (consigne : serveur partagé sur `.next`). Les server actions qui dépendent des cookies (inscription, validation de véhicule, offre) ont été relues, pas exécutées : à tester dans le navigateur par QA.

## Risques / points d'attention
- **Motif de refus** : `setVehicleStatus` lit déjà un champ facultatif `reason` (500 caractères max). Le formulaire de `src/app/admin/vehicules/page.tsx` (hors de mon périmètre) n'a pas encore ce champ. Sans motif, l'e-mail affiche un texte générique et invite à répondre. À ajouter : `<input name="reason">` à côté du bouton « Refuser ».
- **Documents** : l'e-mail de bienvenue propriétaire et l'e-mail « véhicule reçu » listent les pièces à préparer (identité, immatriculation, assurance) sans lien de dépôt. Un autre agent construit un dépôt de documents dans `/prestataire`. Une fois livré, on pourra pointer vers sa section.
- Les e-mails « commande reçue » et « proposition acceptée » renvoient vers `/contrats/<id>/signer`, qui demande d'être connecté avec le compte marque. Le contact secondaire d'une proposition arrivera donc sur la page de connexion : c'est voulu, le lien reste privé.
- Les comptes démo ont déjà un rôle : l'e-mail de bienvenue ne part que pour un vrai nouveau compte (Auth0).
- README : la liste des aperçus et la section « E-mails » ne sont pas à jour, car le fichier n'était pas dans mon périmètre. À compléter.
- Les textes doivent être relus par un humain, surtout la rémunération : on écrit « X € par mois de campagne », versée au prorata des jours floqués, sans aucune promesse de revenu garanti.

## En attente de validation humaine
- Relecture des textes (aperçus ci-dessus), puis commit / merge / déploiement. Rien à changer côté DigitalOcean : aucune nouvelle variable. `WRAP_DELAY_DAYS`, `COMPANY_EMAIL` et `APP_BASE_URL` / `NEXT_PUBLIC_SITE_URL` sont déjà utilisées.

## Demandes à dev / ads / social
- dev : champ « motif » sur le bouton Refuser de `/admin/vehicules`, et mise à jour du README (liste des aperçus, section E-mails).
- qa : en local, parcours inscription marque puis prestataire, commande, paiement démo, ajout de véhicule, validation et refus admin, proposition de campagne. Pour chaque étape, vérifier une seule ligne `[email:dry-run]` dans les logs.

## Pour le marketing
- **Marques** : après chaque étape, un e-mail dit où on en est et quelle est la suite. Il y en a un à l'inscription, un à la commande (récapitulatif chiffré HTVA/TVAC et bouton « Signer le contrat ») et un au paiement : « campagne en préparation, flocage au plus tard le … », avec un rappel d'envoyer les visuels. Une proposition acceptée est aussi confirmée par écrit. Message : « Vous savez toujours où en est votre campagne. »
- **Propriétaires** : un e-mail de bienvenue explique les 4 étapes et les documents à préparer. Ensuite : « véhicule reçu, vérifié sous 48 h », « véhicule validé » ou « non validé, avec le motif », et enfin « nouvelle campagne proposée » (marque, durée, zone, rémunération mensuelle, bouton pour accepter et signer). Message : « Vous acceptez chaque campagne, rien ne se fait sans vous. » Ne pas promettre de revenu garanti.
- **À montrer** : captures des aperçus `/apercu-emails/commande-recue`, `/apercu-emails/paiement-confirme` et `/apercu-emails/campagne-proposee` (données fictives, à présenter comme « exemple »). Aucun chiffre réel pour l'instant : ce sont des e-mails transactionnels, aucune statistique n'est encore produite.
