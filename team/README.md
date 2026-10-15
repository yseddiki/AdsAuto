# Équipe Ads Auto — protocole de communication

```
                     ┌──────────────────────┐
         humain ───▶ │   Chef d'orchestre   │ ───▶ compte rendu + validations
                     │ (session principale) │
                     └──────────┬───────────┘
          brief ↓  ↑ handoff    │   team/BOARD.md (état de toutes les tâches)
   ┌──────────┬─────────────────┼──────────────┐
   ▼          ▼                 ▼              ▼
  dev  ──▶   qa             social   ◀──▶    ads
 (code)   (relecture)    (réseaux)      (pub payante)
```

Les agents ne s'appellent pas entre eux. Ils communiquent par **fichiers** que l'orchestrateur lit et transmet :

| Fichier | Qui écrit | Rôle |
| --- | --- | --- |
| `BOARD.md` | orchestrateur | Toutes les tâches : agent, statut, dépendances |
| `handoffs/AAAA-MM-JJ-<slug>-<agent>.md` | chaque agent | Ce qui a été fait, résultats, demandes aux autres |
| `brand.md` | humain / orchestrateur | Voix et règles de marque, lues par `ads` et `social` |
| `outils.md` | humain / orchestrateur | Outils connectés (Metricool, Meta Ads, Google Ads, DigitalOcean…) et leurs limites |
| `ads/` | `ads` | Plans de campagnes payantes |
| `social/` | `social` | Calendriers et posts |
| `deals/pipeline.md` | `deals` | Pipeline commercial |
| `finance/modele.md` | `finance` | Modèle financier, grille tarifaire |

## Flux type : nouvelle fonctionnalité

1. `dev` code sur une branche → handoff avec section « Pour le marketing ».
2. `qa` relit → verdict. Si « À corriger », retour à `dev`.
3. `social` et `ads` partent du handoff `dev` (en parallèle) → posts « à valider » dans Metricool + plan de campagne.
4. `ads` et `social` peuvent demander du travail à `dev` (pixel, landing page) via « Demandes à dev » → l'orchestrateur crée la tâche.
5. L'orchestrateur résume et liste ce qui attend la **validation humaine**.

## Statuts du board

`à faire` · `en cours` · `à relire` · `à valider (humain)` · `fait` · `bloqué`
