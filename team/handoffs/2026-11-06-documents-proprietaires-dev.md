---
mission: documents-proprietaires
agent: dev
date: 2026-11-06
statut: à relire
pour: qa, orchestrateur (puis social / ads pour la section marketing)
---

## Résumé
Les propriétaires envoient depuis leur espace leur pièce d'identité, puis le certificat d'immatriculation et l'attestation d'assurance de chaque véhicule (photo ou PDF, depuis le téléphone). Ads Auto les contrôle dans le nouvel onglet admin « Propriétaires » (identité complète, aperçu, Vérifier / Refuser avec motif, e-mail au propriétaire). Une fiche véhicule admin complète a été ajoutée. RGPD et droit belge : le numéro de registre national doit être masqué avant l'envoi ; le fichier de la pièce d'identité est supprimé dès la décision, ou au plus tard 30 jours après l'envoi (purge dans le cron quotidien). Les fichiers ne sont servis qu'à l'admin et au propriétaire concerné.

## Livrables
Rien n'est commité (consigne). Fichiers :
- **Données** : `src/lib/db/schema.ts` (enums `document_kind`, `document_status`, table `provider_documents`, index `provider_documents_provider_idx`, relations), migration `drizzle/0004_documents.sql` + `drizzle/meta/0004_snapshot.json` + `_journal.json`. SQL relu : seulement mes objets, 7 instructions et un `--> statement-breakpoint` entre chaque.
- **Stockage** : `src/lib/storage.ts` : `deleteFile(key)` pour les 3 stockages (Spaces `DeleteObjectCommand`, base `stored_files`, disque `unlink` qui ignore ENOENT).
- **Logique** : `src/lib/documents.ts` (nouveau, `server-only`) : validation à l'envoi (type déclaré + signature des premiers octets, 10 Mo, clé `docs/<providerId>/<uuid>.<ext>` sans le nom d'origine), remplacement (l'ancien fichier est supprimé), suppression par le propriétaire, `reviewDocument` (réservation de la décision : pas de double traitement ; fichier supprimé pour une pièce d'identité ou un document refusé), `purgeExpiredDocuments`, contrôle d'accès `getDocumentFileFor`, requêtes admin.
- **Route protégée** : `src/app/documents/[id]/route.ts` : admin, ou le propriétaire pour ses documents ; 404 dans tous les autres cas. En-têtes `Cache-Control: private, no-store`, `Content-Disposition: inline`, `nosniff`, `noindex`, CSP (`sandbox` pour les images, `frame-ancestors 'self'` pour les PDF, sinon le lecteur PDF ne s'affiche pas).
- **Cron** : `src/app/api/cron/daily-objectives/route.ts` : `purgeExpiredDocuments()` appelé à côté de `purgeOldPositions`, résultat dans le JSON (`documents: { identityExpired, filesCleaned, before }`). Une pièce d'identité expirée passe en « refusé » avec un motif automatique (« Non vérifiée dans les 30 jours… »), pour que le propriétaire voie qu'il doit la renvoyer. La purge réessaie aussi les suppressions de fichiers qui avaient échoué.
- **Espace propriétaire** : `src/app/prestataire/documents-section.tsx`, `actions.ts`, `document-submit.tsx` (nouveaux) et `page.tsx` (lien « Documents » dans la navigation, section `#documents`). Pour chaque document : son état (à envoyer / en vérification / vérifié / refusé + motif), l'envoi (`accept="image/*,application/pdf"`), voir le fichier, remplacer, supprimer. Pour la pièce d'identité : encadré « masquez le numéro de registre national » (photo masquable aussi) et case à cocher obligatoire, contrôlée aussi côté serveur.
- **Admin** :
  - `src/app/admin/admin-nav.tsx` : entrée « Propriétaires » placée après « Véhicules », avec la pastille du nombre de documents à vérifier (server action `pendingDocumentsBadge`).
  - `src/app/admin/proprietaires/page.tsx` : identité complète, contact, compte, véhicules, état des documents, filtres « Documents à vérifier » / « Dossiers incomplets », recherche.
  - `src/app/admin/proprietaires/[id]/page.tsx` : fiche du propriétaire et `document-card.tsx` (aperçu image ou PDF en `<object>`, Vérifier, Refuser avec motif obligatoire et motifs proposés).
  - `src/app/admin/proprietaires/actions.ts` : contrôle du rôle admin dans chaque action, retour limité à des chemins admin (pas de redirection ouverte).
  - `src/app/admin/vehicules/[code]/page.tsx` : fiche véhicule (plaque, modèle, type, ville, km/semaine, surface, photos, statut, propriétaire avec nom complet / téléphone / e-mail, documents, campagnes en cours et passées, GPS : en ligne, date et heure de la dernière position, km du jour). Un bandeau signale, sans rien bloquer, un véhicule validé dont les documents ne sont pas tous vérifiés.
  - `src/app/admin/vehicules/[code]/photo/[n]/route.ts` : photos réservées à l'admin, quel que soit le statut du véhicule (`/media` ne sert que les véhicules publics).
  - `src/app/admin/vehicules/page.tsx` : liens vers la fiche, colonne « Documents » (à vérifier et flotte), et **champ `name="reason"` (motif du refus, facultatif) dans le formulaire Valider / Refuser**, demandé par l'orchestrateur pour l'e-mail « véhicule refusé » lu par `setVehicleStatus` (`src/app/actions.ts`, que je n'ai pas touché).
- **E-mail** : `src/lib/email/document-templates.ts` : « Document vérifié » / « Document à renvoyer » (avec le motif), réutilise `layout`, `button`, `C`, `esc`.
- **Confidentialité** : `src/app/confidentialite/page.tsx` : catégorie de données, section `#documents` (registre national, loi du 8 août 1983), finalité et bases légales (mesures précontractuelles / exécution du contrat, intérêt légitime de prévenir la fraude), durées, destinataires (Ads Auto seulement), DigitalOcean et sécurité mis à jour.
- **Démo** : `src/lib/db/seed.ts` : 8 documents (Karim : identité vérifiée, certificat V001 à vérifier, assurance à envoyer ; Sofia : identité et assurance à vérifier ; Van Ost : dossier complet ; Luc : identité refusée). Les fichiers sont de petits PNG générés en mémoire et écrits directement dans le stockage configuré (le seed tourne pendant `getDb()`, donc pas de `putFile` en mode base).
- **Purge démo** : `scripts/purge-demo.mjs` supprime les fichiers en base et les lignes des documents de démo.
- `src/lib/data.ts` : ajout seulement de `export const isVehicleOnline`.

## Vérifications
- `npx tsc --noEmit` : OK, sur tout le projet, y compris le travail des autres agents à l'instant T.
- Script de test temporaire (`npx tsx --conditions=react-server`, `PGLITE_DIR=.data/pglite-agent-docs`), lancé **deux fois** (stockage base puis disque) : **44/44 OK** dans les deux cas. Couvert : documents de démo, accès (admin oui ; propriétaire oui pour les siens ; autre propriétaire, marque, anonyme et id invalide refusés), envoi (type texte, faux PNG, plus de 10 Mo, fichier vide, véhicule d'autrui, type inconnu, identité déjà vérifiée : tous refusés ; clé `docs/<id>/<uuid>.pdf` ; remplacement sans doublon et ancien fichier supprimé), vérification (motif obligatoire, identité vérifiée = fichier supprimé, double décision refusée, assurance vérifiée = fichier gardé, refus = fichier supprimé et motif gardé), suppression par le propriétaire, purge (identité de plus de 30 jours, moins de 30 jours intacte, reliquat nettoyé, purge idempotente), états par véhicule, e-mail échappé.
- `npx tsx scripts/db.ts seed` (sans react-server) sur une base jetable : OK. Puis `purge-demo.mjs --confirm` : documents et fichiers de démo à 0.
- Fichiers temporaires supprimés (script, base `.data/pglite-agent-docs`, `.data/uploads/docs`).
- **Pas lancés** (consigne) : `npm run build`, `npm run dev`, curl sur la route. Rendu des pages et aperçu PDF en `<object>` **non vus dans un navigateur** : à faire par qa.

## En attente de validation humaine
- Merge et migration `0004_documents` en production (auto-appliquée au démarrage si `DATABASE_AUTO_MIGRATE` n'est pas `false`, sinon via le job « migrate »).
- Faire relire par un juriste les textes RGPD (section `#documents`, bases légales, durées, mention de la loi du 8 août 1983) et l'encadré du formulaire d'identité.

## Demandes à dev / ads / social
- **qa** : parcours dans le navigateur. Côté propriétaire, sur mobile : envoyer, remplacer, supprimer. Côté admin : aperçu image et PDF, Vérifier, Refuser. Vérifier aussi qu'une marque connectée reçoit 404 sur `/documents/<id>`, et regarder le JSON du cron (`?force=1`).
- **orchestrateur / dev** (hors de mon périmètre) :
  1. La pastille « Propriétaires » passe par une server action appelée à chaque changement de page. C'est plus propre d'ajouter `{ href: "/admin/proprietaires", label: "Propriétaires", badge }` dans `src/app/admin/layout.tsx` avec `countDocumentsToReview()`. `AdminNav` n'ajoute plus rien quand l'entrée existe déjà, et on pourra alors retirer l'appel.
  2. La base locale `.data/pglite` existante (serveur sur :3000) recevra la migration au prochain redémarrage, mais **pas** les documents de démo (le seed ne tourne que sur une base vide). Pour les voir : supprimer `.data/pglite` ou lancer avec une autre `PGLITE_DIR`.
  3. Avec Spaces, `purge-demo.mjs` ne supprime pas les objets `docs/…` du bucket (à faire à la main si des documents de démo y ont été écrits).
  4. À décider : la durée de conservation du certificat et de l'assurance **après** la collaboration. Aujourd'hui : « pendant la collaboration » ; aucune purge automatique après la fin ni pour un véhicule refusé. Proposition : 1 an après la dernière campagne, comme les photos.
  5. Risque de conflit : si un autre agent a aussi généré une migration `0004_*` sur le schéma, régénérer l'une des deux avant le merge.
- Formats : HEIC n'est pas accepté (message clair renvoyé). En principe, iOS convertit les photos en JPEG à l'envoi.

## Pour le marketing
**Pour un propriétaire (déménageur, artisan)** : il envoie ses documents en deux minutes depuis son téléphone, une photo par document, sans e-mail ni papier. Il voit l'état de chaque document (à envoyer, en vérification, vérifié, refusé avec la raison) et il est prévenu par e-mail. Message clé, vrai et vérifiable : « Votre carte d'identité ne reste pas chez nous : elle est supprimée dès qu'on l'a vérifiée, et vous masquez votre numéro de registre national. Vos documents ne sont jamais montrés aux marques. »

**Pour une marque** : chaque véhicule qui porte sa pub est contrôlé (titulaire vérifié, véhicule assuré) avant d'entrer dans une campagne. À formuler comme « véhicules contrôlés par Ads Auto », pas comme une garantie juridique.

**À montrer** :
- Capture mobile de `/prestataire#documents` (compte démo Karim) : on y voit les trois états d'un coup (identité vérifiée, certificat en vérification, assurance à envoyer) et l'encadré « masquez le numéro de registre national ».
- La section « Documents des propriétaires » de `/confidentialite#documents`, comme preuve de sérieux RGPD.
- Pas de chiffre réel pour l'instant : les données de démo sont des exemples et ne doivent pas être présentées comme réelles. Ne pas montrer le back-office admin : il contient des identités.
