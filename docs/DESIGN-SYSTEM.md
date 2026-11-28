# Design system · « les outils de l'atelier »

Le livre vit dans un atelier d'imprimeur, la nuit, sous une lampe. L'interface
n'est pas posée *par-dessus* cette scène : ce sont les objets de l'atelier,
éclairés par la même lampe. Chaque règle ci-dessous découle de cette idée.

Les valeurs vivent dans `css/tokens.css`. Les composants du livre sont dans
`css/book.css`, les composants partagés avec la version lecture dans `css/base.css`.

## 1. Matière

| Objet | Rôle | Classe |
|---|---|---|
| Étiquette | en-tête, indications, infobulles | `.hud-brand`, `.hud-btn`, `.stage__hint` |
| Fiche de travail | contenu du chapitre (le panneau) | `.panel.paper.cropped` |
| Grande feuille | fiche projet, posée sur l'atelier encré | `.sheet-modal__paper` |
| Intercalaires | navigation entre chapitres | `.tabs__item` |

- Papier : `--paper` + grain (`.paper`). Coins coupés à 3 px (`--r-paper`), jamais de pastilles.
- Repères de coupe aux coins des grandes feuilles (`.cropped`), clairs sur fond sombre, foncés sur fond clair (`--mark`, réglé par chapitre).
- Ombres : la lampe est en haut à gauche (`atelier.js`), les ombres tombent vers la droite et le bas. Trois niveaux : `--shadow-label`, `--shadow-paper`, `--shadow-lift` (survol). Aucune ombre noire plate.

## 2. Encre

- Six encres riso (`--ink-*`). Les encres claires ne portent jamais de petit texte.
- **Encre du chapitre** : `--ch` (aplats) et `--ch-accent` (filets, double du titre). Elles changent avec `body[data-chapter]`, en même temps et au même rythme (`--t-ink`, 1,5 s) que la passe d'encre sur la feuille 3D de l'atelier. La couverture utilise le rose comme accent.
- Les encres des disciplines (`data-ink` → `--c` / `--on-c`) remplissent les éléments choisis : filtres, liste, intercalaire courant.

## 3. Typographie

**Deux voix** (leçon de Ribbit), plus une étiquette. Trois familles en tout, aucune de plus.

| Voix | Police | Où | Pourquoi |
|---|---|---|---|
| **L'éditeur** | Instrument Serif (romain pour les titres, italique pour le chapeau) | Titres de la fiche, de la fiche projet, des pages du livre ; chapeaux | Un serif condensé à fort contraste : la voix d'auteur, humaine, éditoriale. Très grand, très serré (−0,025 em). |
| **La presse** | Bricolage Grotesque 800 condensée | Couverture « CA LA GE. », affiches imprimées sur la feuille, numéros, glyphes des affiches | La voix de la machine : massive, imprimée, en surimpression d'encre. |
| L'étiquette | JetBrains Mono majuscules, +0,08 em | Folio, titres courants, compteurs, boutons | La voix de l'atelier : repères, réglages. |

Le texte courant reste en Bricolage 400 (`--fs-body`, 16 px, interligne 1,55) : la lisibilité d'abord.
Tailles : `--fs-display` 48-80 px, `--fs-title` 42-61 px, `--fs-lede` 18-21 px, `--fs-body` 16 px,
`--fs-small` 14 px, `--fs-label` 12 px (jamais en dessous). Les pages 3D utilisent les mêmes voix
(`textures.js` : `misprint()` en serif pour les titres de chapitre).

## 4. Espace

Grille de 4 px : `--s-1` (4) à `--s-8` (64). Dans la fiche : 32 px entre les blocs, 16 px dans un bloc.
Zone cliquable minimale : `--target` (44 px).

## 5. Composants

- **Boutons** : `.btn--solid` (l'action principale, une par écran), `.btn` (secondaire), `.link` (renvoi souligné). Au survol, une bande d'encre monte sous le bouton principal.
- **Folio** : `02 / 05 · Le tirage`, filet de 3 px à l'encre du chapitre.
- **Choix** : `.chooser`, une pastille carrée d'encre. Une fois choisie, elle se remplit de son encre.
- **Interrupteurs** : `.switch` (`role="switch"`, `aria-checked`) avec nom, état en clair et piste.
- **Comment feuilleter** : `<details>`, ouvert à la première visite puis replié (`localStorage: calage-guided`).

## 6. Mouvement

Un seul langage, pour la 2D comme pour la 3D. Principes (repris du skill Motion Design) : une famille de
courbes, des sorties plus rapides que les entrées, des décalages de 30 à 80 ms, un seul point focal à la
fois, le sens de lecture comme direction (avancer = la page part vers la gauche).

| Famille | Moment | Durée | Courbe |
|---|---|---|---|
| **Le geste** (lourd, physique) | Page qui tourne | 1,25 s (0,85 s en éventail) | `--ease-page` / `page` |
| | Caméra qui se recadre | 1,6 s | `inOut` |
| | Affiche qui vole vers soi / revient | 1,05 s / 0,9 s | `inOut` |
| **L'encre** (lente, liquide) | Passe d'encre et affiche | `--t-ink` 1,5 s | `inOut` |
| | Calage au survol : se cale / sèche | ≈ 0,25 s / ≈ 0,9 s | exponentielle |
| **Le papier** (léger, rebond) | Objet qui se pose (fiche, étiquette) | 0,45 à 0,8 s | `--ease-settle` |
| | Lettres du titre qui se composent | 0,64 s, +32 ms par lettre | `--ease-settle` |
| | Carton qui réagit au curseur | ressort amorti (k = 70, c = 9) | léger dépassement |
| **L'outil** (sec) | Survol d'un contrôle | 180 ms | `--ease-out` |

**Le calage**, signature du site : à chaque chapitre, la plaque d'encre du titre (son double) est déjà
là ; les lettres noires tombent dessus une à une et se calent pendant que la page 3D se pose, puis le
reste de la fiche s'imprime ligne à ligne (`.pchap.is-calage` → `.is-set`).
**Le calage au survol** : les affiches de projets sont imprimées sur une seule plaque (l'encre de leur
discipline, un peu hors repérage) ; en approchant le curseur, les plaques tombent en place et la pleine
couleur apparaît. Sur écran tactile, elles sont calées d'emblée.
En mouvement réduit : tout est posé directement, aucun ressort ; la couleur suit toujours le survol.

## 7. Dans la scène : l'affiche, le signet, les marques

- **L'affiche** : la feuille sous le livre reçoit, avec chaque passe d'encre, le titre du chapitre en
  Bricolage 800 condensé, en surimpression de la même encre (30 %, 62 % en noir sur la couverture).
  Livre fermé : derrière lui, en partie caché. Livre ouvert : dans la bande avant, étiré
  verticalement (anamorphose) pour se lire droit depuis la caméra.
- **Le signet** : ruban de satin rouge garance, la seule couleur fixe de la scène, lisible sur toutes
  les encres. Il sort du pied du livre, dans la gouttière.
- **Les marques de calage** : le repère d'impression (cercle et croix) est l'icône de la progression.
  Une marque trouvée prend l'encre de son chapitre et arrive décalée avant de se caler.
- **Le seuil** : le chargement donne la définition du mot *calage* pendant que deux repères se calent.

## 8. Ce qu'on ne fait pas

- Pas de pastilles arrondies, pas d'ombres noires plates, pas de dégradés décoratifs.
- Pas d'information répétée : le chapitre courant se lit dans le folio et l'intercalaire, nulle part ailleurs.
- Pas d'effet qui coûte du calcul 3D : toute l'interface est en CSS.
