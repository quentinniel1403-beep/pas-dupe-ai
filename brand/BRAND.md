# PAS DUPE — Identité graphique (bible)

Signature : **« Pas Dupe : une arnaque décryptée chaque jour. »**

## Palette
| Rôle | Couleur | Hex |
|---|---|---|
| Fond / nuit | Bleu nuit | `#0E1A2B` |
| Marque / héros | Turquoise PAS DUPE | `#19D3C5` |
| Alerte / mots clés | Jaune alerte | `#FFC83D` |
| Danger / arnaque | Rouge danger | `#FF4D5E` |
| Escroc | Violet Filou | `#6B3FA0` |
| Bon réflexe | Vert sûr | `#3DDC84` |

## Typographies (licences libres, dans `public/fonts/`)
- Titres et accroches : **Luckiest Guy** (Apache 2.0)
- Sous-titres et interfaces : **Baloo 2 ExtraBold** (OFL)

## Logo
Bouclier turquoise avec un œil barré d'une coche jaune, mot-symbole « PAS DUPE » en Luckiest Guy.
Toujours en haut à gauche, dans la zone sûre des Shorts.

## Personnages récurrents (ne jamais modifier sans mettre à jour `src/characters.tsx`)
### Léo — le héros (le spectateur)
- Grosse tête ronde (style chibi 3D), peau `#F2C29B`, cheveux châtains `#5A3A22` avec une mèche relevée.
- Sweat à capuche **turquoise** `#19D3C5` avec un **badge bouclier jaune** sur la poitrine.
- Jean bleu `#2F4A7A`, baskets blanches à semelle turquoise.
- Grands yeux blancs expressifs, sourcils épais. Il réagit : curieux → méfiant → choqué → déterminé → fier.

### Le Filou — l'escroc (toujours le même méchant)
- Silhouette fine, **capuche violette** `#6B3FA0` toujours relevée, **masque loup noir**.
- Yeux verts brillants `#7CFF6B`, sourire en coin, mains qui se frottent.
- Il n'est jamais violent : il manipule. Il disparaît (fondu violet) quand Léo applique le bon réflexe.

## Règles de mise en scène
- Format 9:16, 1080×1920 (sortie 2K possible), 30 im/s.
- Zone sûre des Shorts : haut 8 %, droite 16 %, bas 25 %, gauche 4 %. Les sous-titres vont entre 58 % et 72 % de la hauteur.
- Accroche **dans les 2 premières secondes** : phrase choc + carton « ATTENTION ».
- Structure fixe en 6 temps : accroche → présentation → piège → danger → protection → conclusion + abonnement.
- Toute interface d'arnaque à l'écran porte la mention « exemple fictif ». Aucun vrai nom de marque, de banque ou de domaine.
- Musique et bruitages : uniquement générés par le pipeline (synthèse originale, sans droits tiers).
