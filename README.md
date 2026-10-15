# Ads Auto

La pub qui roule. Chaque kilomètre prouvé.

Ads Auto relie des **prestataires** (artisans, livreurs, agences de déménagement) qui roulent tous les jours en camionnette, et des **marques** qui veulent être vues dans la rue. Les véhicules sont floqués et équipés d'un GPS ; les objectifs de chaque contrat (zones, trajets A → B, kilomètres) sont suivis automatiquement.

## Pages

| Route | Accès | Contenu |
| --- | --- | --- |
| `/` | public | Accueil (l'aperçu « tracking » est un exemple illustratif) |
| `/vehicules` | public | Galerie des véhicules validés, filtres type / ville / disponibilité |
| `/devis` | public | Demande de devis → enregistrée en base + e-mails |
| `/connexion`, `/inscription`, `/espace` | — | Connexion (Auth0 ou démo), choix du rôle à la première connexion, redirection vers son espace |
| `/marque` | marque | Tableau de bord : KPI de la semaine, carte des véhicules, objectifs du contrat, km/jour, contrat |
| `/marque/rapport` | marque | Dernier rapport hebdomadaire (même contenu que l'e-mail du lundi) |
| `/prestataire` | prestataire | Objectifs du jour, statistiques, véhicule floqué, mes véhicules, campagne proposée (accepter / refuser), ajout de véhicule |
| `/admin` | admin | Validation des véhicules, clés des boîtiers GPS, suivi des demandes de devis |
| `/apercu-emails/{prestataire,marque,objectif-atteint}` | mode démo | Aperçu des e-mails sur les données d'exemple |

## Données (Postgres + Drizzle)

Schéma : `src/lib/db/schema.ts` — utilisateurs, marques, prestataires, véhicules, campagnes, véhicules de campagne, objectifs (par jour ou par semaine) et leur avancement, statistiques quotidiennes, positions GPS, offres aux prestataires, demandes de devis.

- **En local**, sans `DATABASE_URL` : Postgres embarqué (PGlite) dans `.data/pglite`, rien à installer.
- **En production** : `DATABASE_URL` (Postgres DigitalOcean).
- Modifier le schéma → `npm run db:generate` (crée une migration dans `drizzle/`) → commit. Les migrations s'appliquent avec `npm run db:migrate` (job « migrate » avant chaque déploiement sur DigitalOcean).
- En **mode démo**, une base vide reçoit automatiquement des données d'exemple (48 véhicules, la campagne « Brasserie Nova », le prestataire « Karim »), datées par rapport au jour du chargement.

## Comptes et rôles (Auth0)

- Auth0 gère l'identité (e-mail / mot de passe, Google…). Le **rôle** (`marque`, `prestataire`, `admin`) est enregistré dans notre base : à la première connexion, l'utilisateur choisit « marque » ou « prestataire » sur `/inscription`.
- **Admin** : toute adresse listée dans `ADMIN_EMAILS` **et vérifiée** par Auth0.
- Tant qu'Auth0 n'est pas configuré **et** que le mode démo est actif, `/connexion` propose deux comptes de démonstration (marque, prestataire). Ils disparaissent dès que les clés Auth0 sont renseignées.

Configuration Auth0 : créer une application **Regular Web Application**, puis
- Allowed Callback URLs : `https://adsauto.be/auth/callback` (et `http://localhost:3000/auth/callback`)
- Allowed Logout URLs : `https://adsauto.be` (et `http://localhost:3000`)
- Renseigner `AUTH0_DOMAIN`, `AUTH0_CLIENT_ID`, `AUTH0_CLIENT_SECRET`, `AUTH0_SECRET` (`openssl rand -hex 32`), `APP_BASE_URL`.

## GPS

Chaque boîtier envoie ses positions avec la clé générée dans `/admin` :

```bash
curl -X POST https://adsauto.be/api/gps \
  -H "Authorization: Bearer gps_xxx" -H "content-type: application/json" \
  -d '{"positions":[{"lat":50.846,"lng":4.352,"speedKmh":32,"recordedAt":"2026-10-12T08:15:00Z"}]}'
```

L'API stocke les positions (les renvois sont ignorés), met à jour les kilomètres et minutes de conduite du jour, marque le véhicule « en ligne » (hors ligne après 30 min sans position) et **valide automatiquement les objectifs « km »**, avec un e-mail « objectif atteint » envoyé une seule fois au prestataire. Les objectifs de type trajet / stationnement / passages demandent des zones géographiques : prochaine étape.

En mode démo, le véhicule V001 accepte la clé `gps_demo_master04`.

## E-mails (SendGrid)

- **Chaque jour, 7 h** (Bruxelles) : objectifs du jour à chaque prestataire en campagne — `POST /api/cron/daily-objectives`
- **Chaque lundi, 8 h** : rapport de la semaine écoulée à chaque marque (destinataires de la campagne) — `POST /api/cron/weekly-report`
- **Objectif atteint** : envoyé par l'API GPS
- **Devis** : notification à `ADSMOVE_SALES_EMAIL` + confirmation au client · **Nouveau véhicule** : notification à `ADSMOVE_OPS_EMAIL`

Sans `SENDGRID_API_KEY`, rien n'est envoyé : les e-mails sont écrits dans les logs.

Les routes `/api/cron/*` exigent `Authorization: Bearer $CRON_SECRET`. Elles sont appelées par `.github/workflows/scheduled-emails.yml` (deux heures UTC pour l'heure d'été/hiver ; l'app vérifie l'heure de Bruxelles). Lancer à la main : **Actions → E-mails planifiés → Run workflow**, ou `curl -X POST "$APP_URL/api/cron/weekly-report?force=1" -H "Authorization: Bearer $CRON_SECRET"`.

## Développement

```bash
cp .env.example .env.local
npm install
npm run dev        # http://localhost:3000 — base locale et données démo créées au premier accès
npm run build      # vérifie types + build de production
```

Stack : Next.js 15 (App Router) · React 19 · TypeScript · Tailwind CSS 4 · Drizzle ORM · Postgres / PGlite · Auth0 · Leaflet · SendGrid.

## Déploiement — DigitalOcean App Platform

1. Créer l'app depuis ce dépôt : `doctl apps create --spec .do/app.yaml` (ou panneau DigitalOcean → Create App → GitHub `yseddiki/AdsAuto`, branche `main`, puis importer la spec). La spec crée la base Postgres, le job de migration et le service web. Chaque push sur `main` redéploie.
2. App → Settings → Environment variables : renseigner les secrets `SENDGRID_API_KEY`, `CRON_SECRET`, et pour Auth0 `AUTH0_DOMAIN`, `AUTH0_CLIENT_ID`, `AUTH0_CLIENT_SECRET`, `AUTH0_SECRET`.
3. **Domaine (Infomaniak)** : DigitalOcean → Settings → Domains → `adsauto.be` ; chez Infomaniak (Zone DNS), créer les enregistrements indiqués (CNAME `www` → `<app>.ondigitalocean.app`, ALIAS/ANAME pour la racine, ou déléguer les DNS à DigitalOcean).
4. **SendGrid** : authentifier le domaine `adsauto.be` (Sender Authentication) et ajouter les CNAME chez Infomaniak.
5. **GitHub** → Settings → Secrets and variables → Actions : variable `APP_URL` (`https://adsauto.be`) et secret `CRON_SECRET` (même valeur que sur DigitalOcean).

La carte utilise les tuiles OpenStreetMap ; pour du trafic réel, prendre un fournisseur (MapTiler, Stadia…) via `NEXT_PUBLIC_MAP_TILES_URL`.

## Prochaines étapes

- [x] Auth0 : comptes marque / prestataire / admin
- [x] Postgres : véhicules, campagnes, objectifs, statistiques, positions GPS, devis
- [x] API GPS + validation automatique des objectifs « km »
- [ ] Objectifs trajet / stationnement / passages : zones géographiques et détection automatique
- [ ] Création des campagnes et objectifs depuis `/admin` (aujourd'hui : en base)
- [ ] DigitalOcean Spaces : photos des véhicules, visuels de flocage, PDF signés
- [ ] DocuSign : envoi du contrat à la signature après acceptation, webhook « signé »
- [ ] Metricool : marque Ads Auto pour publier les campagnes sur les réseaux
