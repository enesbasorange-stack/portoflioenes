# CALAGE · le livre animé · portfolio BUT MMI

> *Calage : en imprimerie, le réglage qui fait tomber les encres exactement les unes sur les autres.*

Le portfolio est un **livre pop-up en 3D, imprimé en encres risographe**, posé sur une table.
On l'ouvre, on le feuillette, et à chaque double page des cartons se déplient : un portrait,
des affiches de projets, un nuancier de compétences, un escalier pour la méthode, un tampon
« Bon à tirer » pour le contact. Le concept est détaillé dans
[docs/DIRECTION-ARTISTIQUE.md](docs/DIRECTION-ARTISTIQUE.md).

**Un seul site, un seul objet : le livre.** Tout se passe dans `index.html` : chapitres, fiches projet,
contact. Chaque état a son adresse (`#/profil`, `#/projet/mon-projet`…), partageable. Sans WebGL,
c'est le même livre « à plat » (même fiche, mêmes intercalaires). `projet.html?p=…` ne sert plus
qu'à rediriger les anciens liens vers la fiche dans le livre. La stratégie (analyse des six
références, choix retenus) est dans [docs/STRATEGIE-LIVRE.md](docs/STRATEGIE-LIVRE.md).

Aucune installation, aucun build : HTML, CSS et JavaScript natifs. Dépendances chargées depuis
un CDN : Three.js 0.170 (pour le livre) et les polices Google Fonts.

## 1. Lancer le site

Le plus simple : double-clique sur **`LANCER-LE-SITE.cmd`** dans ce dossier. Une fenêtre
s'ouvre (le serveur) et le navigateur affiche le site. Ferme la fenêtre pour arrêter.

Ou dans PowerShell, depuis ce dossier :

```powershell
powershell -ExecutionPolicy Bypass -File serve.ps1
```

Puis ouvre <http://localhost:5173>. `Ctrl+C` pour arrêter. Le serveur est recommandé : en
double-cliquant sur `index.html`, le navigateur n'imprime pas tes vraies images dans le livre
(il garde les affiches de démonstration).

Pour mettre en ligne : dépose le dossier tel quel sur GitHub Pages, Netlify ou Vercel.

## 2. Modifier tes informations

Tout est dans **`js/data/`** : le livre imprime ses pages et remplit sa fiche à partir de ces fichiers.

| Fichier | Contenu |
|---|---|
| `js/data/profile.js` | Nom, accroche, présentation, intérêts, objectifs, parcours, e-mail, LinkedIn, Instagram |
| `js/data/projects.js` | Tes réalisations et les catégories (encres) |
| `js/data/skills.js` | Le nuancier de compétences (niveaux 1 à 4) et ta méthode de travail |

- Un lien LinkedIn ou Instagram laissé vide n'est pas affiché.
- Les textes entre `[crochets]` sont des emplacements à remplacer.
- Ton nom s'imprime tout seul sur la couverture, ton accroche sur la page « Profil ».
- Ta photo : mets-la dans `assets/images/` et renseigne `about.portrait` dans `profile.js`.

**Formulaire de contact.** Avec `formEndpoint: ""`, il ouvre la messagerie du visiteur avec le
message pré-rempli. Pour un envoi direct, crée un formulaire sur [formspree.io](https://formspree.io)
et colle l'adresse dans `contact.formEndpoint`. Dans le livre, l'avion en papier de la dernière
page s'envole quand le message part.

## 3. Ajouter une réalisation

1. Mets tes images dans `assets/projects/mon-projet/` (`cover.jpg`, `01.jpg`…).
2. Dans `js/data/projects.js`, copie un bloc `{ ... }` du tableau `CALAGE.projects` et remplis-le
   (le modèle complet est en commentaire en haut du fichier).
3. Enregistre. Une affiche pop-up apparaît dans la double page « Réalisations » (les 8 premières ;
   au-delà, elles restent dans la liste du panneau), sa fiche s'ouvre dans le livre
   (`index.html#/projet/mon-projet`, bouton « Copier le lien » pour la partager).
4. Supprime les blocs de démonstration (`demo: true`) au fur et à mesure.

L'ordre du tableau est l'ordre dans le livre : mets tes meilleurs projets en premier.

## 4. Changer les couleurs, les typos, l'ambiance

- Encres et papier : `css/tokens.css` (interface) et `B.INK` en haut de `js/book/textures.js`
  (impressions du livre). Garde les mêmes valeurs aux deux endroits.
- Encre du monde pour chaque chapitre (`sheet`), titre dressé (`title`) et cadrage caméra : tableau
  `B.chapters` en haut de `js/book/spreads.js` (`cam.polar` = inclinaison, `cam.azim` = rotation, `cam.fitW` = recul).
- Le monde (« les encres vivantes ») : `js/book/atelier.js` : champ d'encre, lumière de studio, titre en
  plaques empilées (`TITLE_H`, `MAX_W`, `LAYERS`). Le concept complet : `docs/CONCEPT-ENCRES-VIVANTES.md`.
- Les Calés (les six gouttes d'encre) : `js/book/cales.js` (taille `SIZE`, endormissement `SLEEP_AFTER`,
  couleurs `INKS`, placement de la troupe `troupePoint`).
- Couverture : bloc « COUVERTURE » dans `js/book/spreads.js`.
- Le signet (ruban rouge) : bloc « Signet » dans `js/book/book.js` (couleur, tracé).
- Interface (étiquettes, fiche de travail, intercalaires, boutons) : le design system
  « les outils de l'atelier » est décrit dans `docs/DESIGN-SYSTEM.md`. Tailles de texte,
  espacements, ombres et durées sont des variables de `css/tokens.css`. L'encre de
  l'interface suit celle de chaque chapitre (règles `[data-chapter]` en haut de `css/book.css`).

## 5. Comment le livre fonctionne

```
js/book/
  boot.js      démarrage : WebGL, polices, Three.js, impression des pages
  world.js     rendu à la demande (rien n'est dessiné quand rien ne bouge), post-traitement
               « riso », qualité auto
  atelier.js   le monde : champ d'encre qui se répand depuis le livre, titre du chapitre dressé
               derrière lui (plaques qui tombent), lumière de studio
  cales.js     les Calés : six gouttes d'encre vivantes (regard, clignement, sauts, sommeil)
  book.js      feuilles qui se cambrent en tournant, cartons pop-up recto-verso et ombres de contact,
               pages imprimées à la demande, intercalaires, clics
  spreads.js   ce qui est imprimé sur chaque page et ce qui s'en déplie
  textures.js  impression procédurale en canvas : papier, grain, trames, titres, affiches
  director.js  adresses (#/profil…), molette, clavier, glisser la page, caméra, fiches
  ui.js        fiche de texte, intercalaires, fiche projet, réglages, marques de calage
  mechanisms.js  mécanismes de livre animé posés sur les pages : rabat (profil), roue du
               nuancier (compétences), tirette (méthode), pochette et carte (contact)
  sound.js     identité sonore synthétisée (aucun fichier) : papier, pliures, gouttes, et une
               ambiance générative en ré dont le mode change avec l'encre du chapitre
  tween.js     interpolations synchronisées sur la boucle 3D
```

- Le seuil : à la fin du chargement, « Entrer avec le son » ou « Entrer en silence » (ce clic est
  aussi le geste qui autorise l'audio). Puis l'intro (`intro()` dans `director.js`) : dans le noir,
  une goutte d'encre noire tombe sur la couverture et s'écrase, l'encre du papier se répand depuis
  le livre, la lumière monte, CALAGE tombe plaque par plaque, le Calé noir saute sur son titre. Pendant les mouvements de caméra, un léger flou de profondeur de
  champ apparaît puis se dissipe (`uBlur` dans `world.js`).

- L'adresse est la seule source de vérité : retour arrière du navigateur et liens partageables
  fonctionnent, une animation ne se déclenche jamais deux fois.
- Les pop-ups n'ont pas d'animation propre : leur angle dépend de l'ouverture de la page.
- La troupe des Calés : six gestes cachés (tourner une page à la main, rabat, affiche, roue,
  languette, pochette), un par chapitre. Tant que le geste d'un chapitre n'est pas trouvé, son
  Calé est hors repérage (double d'encre décalé, dans la scène comme dans l'encrier) ; trouvé, il
  se cale et rejoint la troupe devant le livre. Les six calés : la troupe saute de joie. Mémorisé
  sur l'appareil (`calage-marks`). Liste `MARKS` dans `ui.js`.
- L'encrier : la navigation du bas, ce sont les six Calés en 2D (leurs yeux suivent le curseur).
- Calage au survol : les affiches de projets sont imprimées sur une seule plaque (l'encre de leur
  discipline) et se calent en pleine couleur quand le curseur s'en approche ; les cartons pop-up
  se penchent et vacillent au passage du curseur (ressort). Réglages : `feel()` dans `director.js`,
  `uReg` et `sway` dans `book.js`. Sur écran tactile, les affiches sont en couleur d'emblée.
- Deux voix typographiques : titres en serif (Instrument Serif), affiches et numéros en grotesque
  grasse (Bricolage). Détail et langage de mouvement dans `docs/DESIGN-SYSTEM.md` ; la recherche
  qui a mené à ces choix est dans `docs/RECHERCHE-V2.md`.
- Invitation : sans geste pendant 6,5 s, la couverture s'entrouvre ou le coin de la page se
  soulève, une fois par chapitre (`IDLE_INVITE` dans `director.js`).
- Tout le contenu existe aussi en HTML (panneau, liste, fiche).
- Débogage : `CALAGE.book.debug.world.step(120)` dans la console avance la scène de 120 images.

## 6. Accessibilité, mobile, performances

- Souris : survoler un coin de page le soulève un peu ; on peut saisir la page n'importe où et la
  tirer (le coin attrapé se soulève d'abord, la feuille se courbe en diagonale). Un petit coup de
  molette tourne une page, un grand coup en tourne plusieurs en éventail. Réglages dans
  `js/book/book.js` (`CURL_R`, `ROWS`) et `js/book/director.js` (`WHEEL_RIFFLE`, `peekCorner`).
- Mécanismes : soulever le rabat du profil, tourner la roue des compétences (glisser en rond ou
  cliquer), tirer la languette verte de la méthode, sortir la carte de la pochette du contact.
  Cliquer une affiche la fait voler vers soi avant d'ouvrir sa fiche. Tout ce que montrent ces
  mécanismes existe aussi dans le panneau de texte (accessible au clavier et aux lecteurs d'écran).
- Clavier : flèches ← → pour tourner les pages, contrôles en HTML natif, fiche en boîte de dialogue
  (Échap pour fermer).
- `prefers-reduced-motion` respecté, interrupteur « Animations » dans Options (sans animations :
  pas d'intro, pas de flou, le livre est posé directement).
- Son : rien ne joue avant le seuil. Bouton son rapide dans l'en-tête ; dans Options, « Effets
  sonores » et « Ambiance » séparément (choix mémorisés). Onglet caché : le son se coupe.
- Les Calés s'endorment après 14 s sans geste : le rendu s'arrête alors (batterie, ventilateur).
- Mobile : livre en haut, fiche de texte en bas à trois hauteurs (tirer la poignée vers le haut
  ou le bas, ou la toucher pour réduire / déplier), mode léger automatique.
- Sans WebGL : le livre « à plat », sur l'aplat d'encre du chapitre, avec la même fiche et les
  mêmes intercalaires. Pour tester ce repli : <http://localhost:5173/?sans3d>.
- Mesuré (1366×768, qualité haute) : ~0,2 ms par image au repos (rien n'est redessiné), 2 à 3 ms
  pendant un changement de chapitre, ~19 Mo de mémoire JavaScript.

## 7. Identité et tests

- **Logo** : la page-C (une feuille posée qui s'enroule en C, deux plaques décalées, une goutte
  dans le creux). Fichiers : `assets/logo-mark.svg` (symbole), `assets/logo-calage.svg` (logo
  complet), `assets/favicon.svg`, `assets/og-image.svg`. Recherche et règles : `docs/IDENTITE.md`
  et la planche `docs/logo-recherche.html`. Dans l'en-tête, la plaque du logo prend l'encre du
  chapitre ; au chargement, le logo se dessine, se cale, et la goutte tombe.
- **Recette (tests de non-régression)** : ouvre <http://localhost:5173/?recette>. Le site se charge,
  sept scénarios s'exécutent (intro interrompue, navigation en rafale, mémoire sur trois tours,
  fiche en rafale, redimensionnement en transition, son, erreurs JavaScript) et un tableau
  s'affiche en bas à gauche. Code : `js/dev/recette.js` (inactif sans `?recette`).
- **Les Calés** ont des humeurs (calme, surprise, joie, sommeil) : surpris au survol et à
  l'atterrissage, joyeux quand ils se calent ; ils suivent des yeux les pages qui tournent et se
  penchent sous leur souffle (`setMood`, `pageTurn` dans `cales.js`).
- **Son** : la couverture a deux voix (ouverture, fermeture), un rouleau encreur accompagne chaque
  passe d'encre (`inkPass` dans `sound.js`).
## Anciennes versions

Elles sont rangées à côté de ce dossier, dans `../ANCIENNES-VERSIONS/`, numérotées dans
l'ordre où elles ont été faites (de 1, la plus ancienne, à 10). Chacune a un `LISEZMOI.txt`.
Pour en ouvrir une, depuis ce dossier :

```powershell
powershell -ExecutionPolicy Bypass -File serve.ps1 -Dossier "..\ANCIENNES-VERSIONS\1-plongee-ocean"
```


## 8. Papillote : le monde autour du livre

- **Nom et identité** : *Papillote*. Le symbole est l'œil-livre (voir `docs/IDENTITE.md`).
- **Le pays plié** (`js/book/monde.js`) : collines, arbres et herbe en carton prédécoupé autour du livre, imprimés à l'encre du chapitre. Chaque pompon a sa maison : encrier, maisonnette, haie, télescope, champignon, boîte aux lettres. À chaque chapitre, le paysage se replie et se relève dans la nouvelle encre. Une page qui tourne envoie un souffle d'air, et un papillon de papier se pose çà et là.
- **Les pompons** (`js/book/pompons.js`) : Plomb, Bulle, Brume, Zeste, Mousse et Braise. Leur fourrure est faite de couches de « shells » (une seule instance par pompon). Leurs yeux sont en volume, avec des paupières et des reflets, et chacun a son caractère.
- **La relève** : le pompon du coin droit saute sur la page, se laisse porter, puis bondit sur le nouveau titre. Cliquer un pompon de coin tourne la page.
- **La carte du pocheton** : elle glisse sous la poche, sort par l'ouverture, puis se dresse sans jamais traverser la poche.
- **Son** : plus doux. Papier feutré, petites voix « mm », brise, et une boîte à musique à la place de la cloche.
- **Recette** : `?recette` lance 10 scénarios, dont la relève, les yeux et le pocheton.
- **Direction** : la note `docs/MONDE.md` contient l'analyse, les 3 directions, le storyboard et les choix.
- **Sauvegarde** : la version précédente se trouve dans `ANCIENNES-VERSIONS/11-livre-avant-monde`.