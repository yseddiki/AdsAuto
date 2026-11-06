# Outils de l'équipe

État vérifié le 15/10/2026. À mettre à jour quand un compte est connecté.

| Outil | Accès | Utilisé par | Ce qu'on peut faire | Limites |
| --- | --- | --- | --- | --- |
| **Metricool** | connecteur Claude (MCP) | `social`, `ads` | Programmer des posts **à valider** (`createScheduledPostForReview`), meilleurs créneaux (`getBestTimeToPostByNetwork`), statistiques (`getAnalyticsDataByMetrics`) | Voir « Marque Metricool » ci-dessous |
| **Instagram** | via Metricool | `social` | Posts, Reels, stories programmés ; stats | Publication seulement via Metricool, à valider |
| **Facebook** | via Metricool | `social` | Posts programmés ; stats de la page | Idem |
| **Meta Ads** | via Metricool (`metaAds`, `facebookAds`) | `ads` | Lire les performances des campagnes | Création / lancement / budget : **l'humain, dans le Gestionnaire de publicités** |
| **Google Ads** | via Metricool (`googleAds`) | `ads` | Lire les performances des campagnes | Création / lancement / budget : **l'humain, dans Google Ads** |
| **DigitalOcean** | CLI `doctl` (jeton dans l'environnement local, jamais dans le dépôt) + `.do/app.yaml` | `dev` | Lire l'état des déploiements et les logs (`doctl apps list`, `doctl apps logs <id>`), proposer des changements de spec | Modifier l'app, les variables ou la base de production : **validation humaine** |

## Marque Metricool — à configurer

Le compte Metricool contient aujourd'hui **une seule marque : `xvicalisthenics.be`** (Instagram/TikTok `xvi.calisthenics`, page Facebook associée). Aucune marque Ads Auto, et Meta Ads / Google Ads n'y sont pas encore reliés.

Règle : `social` et `ads` **n'utilisent que la marque indiquée ici**. Tant que la ligne ci-dessous est vide, ils préparent les contenus dans `team/social/` et `team/ads/` sans rien programmer.

```
METRICOOL_BRAND_ADSAUTO_ID = (à renseigner après création de la marque Ads Auto dans Metricool)
```

## Pour lancer des campagnes pub directement depuis Claude (optionnel)

Metricool ne crée pas de campagnes. Pour que `ads` puisse préparer des campagnes en brouillon dans Meta Ads et Google Ads, il faudrait connecter un connecteur dédié (ex. Adspirer) ; le lancement et le budget resteraient soumis à validation humaine.
