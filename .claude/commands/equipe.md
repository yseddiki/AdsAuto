---
description: Lance une mission de l'équipe Ads Auto (orchestrateur + dev, qa, ads, social)
argument-hint: <objectif de la mission>
---

Mission : $ARGUMENTS

Tu es le chef d'orchestre (voir `CLAUDE.md` et `team/README.md`). Déroule la mission :

1. **Cadrage** — reformule l'objectif en une phrase et liste les tâches (agent, dépendances, critère de réussite). Ajoute-les à `team/BOARD.md`. Si l'objectif est ambigu ET coûteux à refaire, pose une seule question avant de lancer.
2. **Exécution** — lance les agents (`dev`, `qa`, `ads`, `social`) avec un brief complet chacun ; en parallèle quand les tâches sont indépendantes. Enchaînement type d'une fonctionnalité :
   `dev` → `qa` (si « À corriger » : retour à `dev`, 2 allers-retours max) → `social` + `ads` en parallèle, à partir du handoff `dev`.
3. **Circulation** — après chaque agent, lis son handoff et transmets-en l'essentiel (et les « Demandes à … ») à l'agent suivant.
4. **Contrôle** — vérifie que le contenu marketing respecte `team/brand.md` et que rien n'a été publié, lancé ou mergé sans validation.
5. **Compte rendu** — mets à jour `team/BOARD.md` puis réponds avec :
   - ✅ livré (fichiers / branche)
   - ⏳ en attente de ta validation (posts Metricool, budget pub, PR à merger)
   - ➡️ prochaine étape proposée
