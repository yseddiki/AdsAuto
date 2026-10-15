---
mission: refonte-ads-auto
agent: qa
date: 2026-10-15
relu: b5687b9 (branche equipe-agents), handoff 2026-10-15-refonte-ads-auto-dev.md
---

## Verdict : OK pour PR

Aucun problème bloquant. Je recommande de corriger 1 et 2 avant le merge : ce sont des corrections d'une ligne. Les autres points peuvent attendre.

Contrôle de rôle, server actions, routes API et formulaires : aucune ligne fonctionnelle modifiée. Le diff ne touche ni `require*`, ni `redirect`, ni `action=`, ni `name=`, ni `onSubmit`, ni `fetch`. Les changements portent sur les classes, les textes et le nouveau prop `animate` de la carte.

## Problèmes (du plus grave au moins grave)

1. **Fiche véhicule : virgule orpheline quand l'activité est vide.** `src/components/vehicle-card.tsx:35`, `{v.trade}, {v.city}`.
   - Le champ « Activité » est facultatif (`src/app/api/vehicules/route.ts:37`, stocké `null`) et `src/lib/data.ts:32` le transforme en `""`.
   - Scénario : un prestataire envoie un véhicule sans activité, l'admin le valide, la galerie `/vehicules` et l'accueil affichent « , Liège ».
   - Avant le commit, une ligne vide s'affichait sans ponctuation.
   - Correction : `{[v.trade, v.city].filter(Boolean).join(", ")}`.

2. **Contour de focus invisible sur les fonds encre (WCAG 1.4.11, AA).** `src/app/globals.css:48`.
   - Le contour bleu bande `#1D3C8F` sur l'encre `#16181D` a un contraste de **1,77:1**, le minimum est 3:1.
   - Scénario : navigation au clavier sur la bande carte de l'accueil (« Voir le tableau de bord »), le pied de page, la barre latérale de `/marque`, l'encart « Votre campagne » de `/devis` ou l'en-tête de `/admin`. On ne voit pas l'élément qui a le focus.
   - Le défaut existait déjà avec l'asphalte, mais le handoff dev le présente comme vérifié.
   - Correction : `.bg-ink :focus-visible { outline-color: var(--color-paper); }`. Le blanc sur encre est à plus de 15:1.

3. **Code de la mini-plaque muet pour les lecteurs d'écran.** `src/components/vehicle-card.tsx:16`.
   - `aria-label` est posé sur un `<span>` sans rôle. ARIA 1.2 interdit de nommer un élément générique, et NVDA ou VoiceOver l'ignorent en mode lecture. Les deux enfants sont en `aria-hidden`.
   - Résultat : le code V0xx n'est pas annoncé dans la fiche. Il ne l'est que par le lien « Réserver le véhicule V0xx ».
   - Correction : ajouter `role="img"` au conteneur, ou retirer les `aria-hidden` et ajouter `<span className="sr-only">Véhicule </span>`.

4. **Légende de la carte incohérente dans `/marque`.** `src/app/marque/page.tsx:152`.
   - La carte et la légende montrent « Hors ligne » en gris (`#5A5E66`), mais la liste « Flotte en temps réel » utilise toujours un point rouge (`bg-danger`) pour le même état.
   - Correction : utiliser `bg-muted`, ou remettre le rouge dans la carte et la légende.

5. **Vert validé utilisé hors de son usage (`team/brand.md` : « uniquement atteint / en ligne »).** Pas un bug, un écart de charte à arbitrer.
   - Étiquette « Disponible » : `src/components/vehicle-card.tsx:6`.
   - Étiquette « Signé » : `src/app/marque/page.tsx:227`.
   - Icône de succès du devis : `src/app/devis/quote-form.tsx:88`.
   - Bloc « Véhicule envoyé pour vérification » : `src/app/prestataire/add-vehicle-form.tsx:48-49`.

## Points vérifiés sans problème

- **Odomètre** (`src/components/odometer.tsx`).
  - Composant serveur pur, sans état client, donc aucun risque d'hydratation.
  - Lecteur d'écran : `role="img"` avec `aria-label="6 482 kilomètres prouvés cette semaine"`, chiffres et « km » en `aria-hidden`. Le nombre est lu en une fois, pas chiffre par chiffre (vérifié dans le HTML SSR).
  - Avec `prefers-reduced-motion`, l'animation est coupée mais le `transform` statique reste, donc le bon chiffre s'affiche.
  - Valeur bornée entre 0 et 999 999.
  - La largeur tient à 360 px : environ 280 px au minimum de 52 px.
- **Carte Leaflet** : `animate={false}` sur l'accueil et animation conservée sur `/marque`. Le `useEffect` dépend de `animate` et le `clearInterval` est intact.
- **E-mails** (`/apercu-emails/marque`, `/prestataire`, `/objectif-atteint` rendus depuis le serveur de dev).
  - HTML équilibré : table, tr, td et div ouverts et fermés en nombre égal.
  - Aucun « Adsmove ».
  - Deux liens seulement, `${SITE}/prestataire` et `${SITE}/marque`, inchangés.
  - Toutes les clés `C.*` utilisées existent : sinon le typecheck échouerait.
- **Tokens** : tous les utilitaires de couleur utilisés dans `src/` correspondent à un `--color-*` défini.
  - Aucun reste de `signal`, `asphalt`, `route`, `surface`, `raised`, `eyebrow`, `btn-signal`, `font-black` ni `#FFB81C`.
  - Présents dans le CSS compilé : `accent-brand`, `min-h-13` (via `.btn-lg`), `border-t-brand`, `.tag`, `.choice-*` et `odo-roll`.
- **Ancien nom** : seules restent les occurrences du domaine `adsmove.be` et les identifiants techniques, listés dans le handoff dev et en attente de décision. Aucun « Adsmove » visible en dehors de ces cas.
- **Logo** : `public/brand/adsauto-plaque.svg` existe et sa viewBox de 390 × 110 correspond au ratio du code.
- **Contrastes** (texte, AA 4,5:1).

  | Combinaison | Contraste |
  | --- | --- |
  | Bordeaux sur blanc | 7,67 |
  | Bordeaux sur béton | 6,17 |
  | Bordeaux sur brand-soft | 6,45 |
  | Blanc sur bordeaux | 7,67 |
  | Muted sur béton | 5,23 |
  | Vert sur blanc | 5,33 |
  | Vert sur ok-soft | 4,53 (juste) |
  | Blanc sur vert | 5,33 |
  | Bleu bande sur band-soft | 8,32 |
  | Line sur encre | 11,5 |
  | Muted-dark sur encre | 7,89 |

  À éviter : le vert sur béton fait 4,28. Il n'est utilisé nulle part aujourd'hui.

## Vérifications lancées

- `npm run typecheck` dans le dépôt : OK, aucune erreur.
- `npm run build` dans un worktree temporaire de HEAD après `npm ci`, parce qu'un `next dev` tournait : OK, 17 routes, compilé en 20,2 s. Le worktree a été supprimé ensuite.
- `curl` sur le serveur de dev (HEAD, arbre propre) : `/`, `/vehicules`, `/devis`, `/connexion` et les trois aperçus d'e-mails répondent 200.
- Greps des tokens utilisés par rapport aux tokens définis, des anciens noms et des classes de composants.
- Calcul des contrastes WCAG.
- Non vérifié : rendu visuel dans les vrais clients mail (Outlook, Gmail) et lecteur d'écran réel. L'analyse s'appuie sur le code et le HTML SSR.
