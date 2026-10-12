# Adsmove

La pub qui roule. Chaque kilomètre prouvé.

Adsmove relie des **prestataires** (artisans, livreurs, agences de déménagement) qui roulent tous les jours en camionnette, et des **marques** qui veulent être vues dans la rue. Les véhicules sont floqués et équipés d'un GPS ; les objectifs de chaque contrat (zones, trajets A → B, kilomètres) sont validés automatiquement.

## Pages

| Route | Contenu |
| --- | --- |
| `/` | Accueil : promesse, flotte, 4 étapes, comparatif, aperçu véhicules, carte en direct, prestataires |
| `/vehicules` | Galerie des véhicules en ligne, filtres type / ville / disponibilité |
| `/devis` | Demande de devis marque (objectif, zones, flotte, durée, flocage) → `POST /api/devis` |
| `/marque` | Tableau de bord marque : KPI, carte Leaflet animée, flotte, objectifs du contrat, km/jour, prochain rapport, contrat |
| `/prestataire` | Espace prestataire : objectifs du jour (green flags), gains, véhicule, nouvelle campagne à signer, ajout de véhicule → `POST /api/vehicules` |
| `/apercu-emails/prestataire` · `/marque` · `/objectif-atteint` | Aperçu des e-mails (mode démo uniquement) |

Toutes les données viennent de `src/lib/mock.ts` (48 véhicules, une campagne, un prestataire), **fictives**. Le bandeau « démonstration » s'enlève avec `NEXT_PUBLIC_DEMO_MODE=false` — à faire seulement une fois les vraies données branchées.

## E-mails (SendGrid)

- **Chaque jour, 7 h** (Bruxelles) : objectifs du jour à chaque prestataire — `POST /api/cron/daily-objectives`
- **Chaque lundi, 8 h** : rapport de la semaine à chaque marque — `POST /api/cron/weekly-report`
- **Objectif atteint** : gabarit `objectiveReachedEmail` prêt, à déclencher par le flux GPS
- **Devis** : notification à `ADSMOVE_SALES_EMAIL` + confirmation au client

Sans `SENDGRID_API_KEY`, rien n'est envoyé : les e-mails sont écrits dans les logs.

Les routes `/api/cron/*` exigent `Authorization: Bearer $CRON_SECRET`. Elles sont appelées par `.github/workflows/scheduled-emails.yml` (deux heures UTC pour gérer l'heure d'été/hiver ; l'app vérifie l'heure de Bruxelles). Pour lancer à la main : onglet **Actions → E-mails planifiés → Run workflow**, ou `curl -X POST "$APP_URL/api/cron/weekly-report?force=1" -H "Authorization: Bearer $CRON_SECRET"`.

## Développement

```bash
cp .env.example .env.local
npm install
npm run dev        # http://localhost:3000
npm run build      # vérifie types + build de production
```

Stack : Next.js 15 (App Router) · React 19 · TypeScript · Tailwind CSS 4 · Leaflet · SendGrid.

## Déploiement — DigitalOcean App Platform

1. Créer l'app depuis ce dépôt : `doctl apps create --spec .do/app.yaml` (ou via le panneau DigitalOcean → Create App → GitHub `yseddiki/AdsAuto`, branche `main`). Chaque push sur `main` redéploie.
2. Dans l'app → Settings → Environment variables : renseigner `SENDGRID_API_KEY` et `CRON_SECRET` (secrets).
3. **Domaine (Infomaniak)** : dans DigitalOcean → Settings → Domains, ajouter `adsmove.be` ; puis chez Infomaniak (Zone DNS) créer l'enregistrement indiqué par DigitalOcean (CNAME `www` → `<app>.ondigitalocean.app`, et pour la racine un ALIAS/ANAME, ou déléguer les serveurs DNS à DigitalOcean).
4. **SendGrid** : authentifier le domaine `adsmove.be` (Settings → Sender Authentication) et ajouter chez Infomaniak les CNAME fournis, sinon les e-mails partent en spam.
5. **GitHub** → Settings → Secrets and variables → Actions : variable `APP_URL` (ex. `https://adsmove.be`) et secret `CRON_SECRET` (même valeur que dans DigitalOcean).

La carte utilise les tuiles OpenStreetMap par défaut ; pour du trafic réel, prendre un fournisseur (MapTiler, Stadia…) et renseigner `NEXT_PUBLIC_MAP_TILES_URL`.

## Prochaines étapes

- [ ] **Auth0** : comptes marque et prestataire (rôles), protection de `/marque` et `/prestataire`
- [ ] **Postgres managé DigitalOcean** : véhicules, campagnes, objectifs, positions GPS, demandes de devis
- [ ] **DigitalOcean Spaces** : photos des véhicules, visuels de flocage, PDF signés
- [ ] **DocuSign** : envoi du contrat (objectifs inclus) à la marque et au prestataire, webhook « signé »
- [ ] **GPS** : choix du boîtier / de l'app, réception des positions, calcul automatique des objectifs et e-mail « objectif atteint »
- [ ] **Metricool** : marque Adsmove pour publier les campagnes sur les réseaux
