# Identité : Papillote

L'ancienne identité « Calage » (logo page-C, cercle, croix et goutte) a été abandonnée et reste consultable dans `ANCIENNES-VERSIONS/11-livre-avant-monde`. Le choix du nom est expliqué dans `docs/MONDE.md` (§3).

## Le nom

**Papillote.** Le mot porte trois sens :
- une papillote, c'est du *papier roulé* autour d'une mèche pour la boucler, donc à la fois le papier et les boucles des pompons ;
- *papilloter*, c'est *cligner des yeux* : le regard, les yeux des pompons ;
- le mot sonne doux et joueur.

## Six pistes de symbole

| # | Piste | Verdict |
|---|---|---|
| 1 | **L'œil-livre** : la paupière du haut est un livre ouvert vu par la tranche (le creux central = la reliure), la paupière du bas ferme l'amande, la pupille est un point d'encre | **Retenue.** Elle dit livre + regard + encre, et l'animation va de soi : le livre se referme = l'œil cligne = il papillote. Lisible à 16 px. |
| 2 | Le bonbon-papillote (papier torsadé aux deux bouts) | Trop « confiserie », hors sujet. |
| 3 | La boucle de papier (spirale) | Se confond avec un @ ou un escargot. |
| 4 | Le papillon plié en origami | Générique, vu partout. |
| 5 | Le coin de page qui se corne avec un cil | Illisible en petit. |
| 6 | Le monogramme P plié | Sans personnalité. |

Ce n'est pas un pompon détourné : le symbole vient du livre et du mot, pas des personnages.

## Dessin

- Amande : `M6 34C14 20 26 18 32 27C38 18 50 20 58 34C46 50 18 50 6 34Z` (grille 64×64).
- Reliure : trait court au creux (32,27 → 32,31).
- Pupille : cercle de rayon 6,8 en (32 ; 37,5), avec un reflet papier de rayon 1,9.
- Deux plaques riso : le rose `#ff48b0` décalé de (2,2 ; 1,8), le noir `#17161a` calé.
- Logotype : *papillote* en Instrument Serif italique, avec son double rose décalé et la mention « LE LIVRE ANIMÉ » en JetBrains Mono espacé.

## Fichiers

| Fichier | Usage |
|---|---|
| `assets/logo-mark.svg` | Symbole seul |
| `assets/logo-papillote.svg` | Logo complet (symbole, logotype, mention) |
| `assets/favicon.svg` | Icône d'onglet (sur carré papier, traits épaissis) |
| `assets/og-image.svg` | Image de partage 1200×630 |
| `index.html` | Symbole en ligne dans l'en-tête et dans le chargement |
| Couverture du livre (`js/book/spreads.js`) | Imprimé en deux plaques sur le soleil jaune |

## Animations

- **Chargement** : l'amande se trace avec la progression, la plaque rose se cale, puis la pupille tombe dans l'œil.
- **En-tête, au survol** : l'œil cligne une fois (il papillote). La plaque rose prend l'encre du chapitre.
- **Mouvement réduit** : aucune animation, le logo reste fixe.
