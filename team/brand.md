# Marque Ads Auto — repères pour ads et social

Tiré des textes actuels du site. À compléter par l'humain (logo, couleurs exactes, interdits).

## Promesse
- **Marques** : « Votre marque sur la route. Chaque km prouvé. »
- **Prestataires** : « Votre camionnette roule déjà. Faites-la payer. »
- Signature : « La pub qui roule. Chaque kilomètre prouvé. »

## Preuves à mettre en avant
- GPS sur chaque véhicule, suivi en temps réel.
- Objectifs écrits dans le contrat : zones, trajets A → B, kilomètres — validés automatiquement.
- Rapport automatique chaque lundi par e-mail.
- Ciblage commune par commune ; camionnettes d'artisans (présence locale répétée) et camions de déménagement (jusqu'à 20 m², tout le pays).
- Devis en 2 minutes, réponse sous 24 h, contrat signé en ligne.

## Ton
Direct, concret, belge. Phrases courtes. On montre une preuve plutôt qu'un superlatif (« 1 240 km prouvés cette semaine » > « une visibilité incroyable »). Vouvoiement pour les marques ; tutoiement possible sur TikTok/Instagram côté prestataires.

## Langues
FR pour Bruxelles et la Wallonie ; NL pour Anvers, Gand, Louvain, Bruges (à faire relire par un natif avant publication).

## Interdits
- Chiffres inventés présentés comme réels (sinon : « exemple »).
- Promesse de revenu garanti aux prestataires.
- Nom ou logo d'une marque cliente sans accord écrit.
- Dénigrement nominatif d'un concurrent.

## Identité visuelle — « la plaque »

Idée : ce qui identifie un véhicule belge, c'est sa **plaque** (blanche, caractères bordeaux, bande bleue « B »). Ads Auto *est* une plaque (logo « ADS-AUTO ») : le logo, les compteurs et les étiquettes de véhicule en reprennent le langage. Pas de mascotte, pas de dessins de camionnettes, pas de dégradés.

### Logo (`public/brand/`)
- `adsauto-plaque.svg` — logo principal : plaque blanche, bord et lettres bordeaux, bande bleue « B ». Toujours sur fond blanc de plaque, il marche donc sur fond clair comme foncé. Taille mini : 96 px de large.
- `adsauto-mark.svg` — symbole carré (favicon, avatar Instagram/Facebook/TikTok, pastille d'app).
- `adsauto-wordmark.svg` — mot seul en encre, pour les petits formats texte et le flocage discret.
- Zone de protection : la largeur de la bande bleue tout autour. Ne pas déformer, recolorer, ni ajouter d'ombre.

### Couleurs
| Nom | Hex | Usage |
| --- | --- | --- |
| Blanc plaque | `#FFFFFF` | Fonds principaux, cartes |
| Béton | `#E6E7E2` | Fonds secondaires, bandes de section (gris froid, pas de crème) |
| Bordeaux plaque | `#A3192F` | Couleur de marque : boutons principaux, liens, logo |
| Bleu bande | `#1D3C8F` | Accent rare : bande « B », liens secondaires, carte |
| Encre | `#16181D` | Texte, fonds foncés (pied de page, carte) |
| Vert validé | `#1E7A4C` | Uniquement « objectif atteint », « en ligne » |

### Typographie
**Barlow** (Google Fonts, dessinée d'après la signalétique routière et les plaques) — une seule famille :
- Titres : *Barlow Condensed* 800, casse normale (pas de capitales partout), interlignage serré.
- Texte : *Barlow* 400/500/600, 17–18 px, lignes < 75 caractères.
- Chiffres (km, compteurs) : Barlow avec chiffres tabulaires — le compteur kilométrique est l'élément signature.

### Images
Vraies photos uniquement : camionnettes et camions floqués des prestataires, dans des rues belges reconnaissables. Pas d'images générées par IA présentées comme réelles. En attendant les photos, on montre des données réelles (carte, compteurs) plutôt que des illustrations.
