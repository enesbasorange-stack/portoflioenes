# « Les encres vivantes » · concept de la refonte

Une seule phrase, posée avant toute géométrie (règle du skill *Immersive 3D Web*) :
**cette scène montre les encres qui impriment le livre, qui bougent comme de l'encre liquide
(visqueuse, qui s'écrase, qui coule), parce que *calage* veut dire faire tomber les encres
exactement les unes sur les autres.**

## Méthode

Phase A : recherche dans le navigateur (références des missions précédentes, plus l'expérience 2019 de
makemepulse, *My Little Storybook* de Lusion, et l'article Awwwards sur le sound design), lecture des
skills (*Immersive 3D Web*, *threejs-audio*, *Motion Design*), et **deux regards indépendants**
demandés à des sous-agents : un directeur artistique / character designer et un sound designer.
Le directeur artistique a proposé, sans voir mes notes, le même univers que celui que j'envisageais :
c'est l'argument le plus fort pour le retenir.

## Trois univers

| | A · « Repérage » (retenu) | B · « Théâtre de papier » | C · « Cases » |
|---|---|---|---|
| Idée | Le monde **est** l'encre. Un aplat plein écran à l'encre du chapitre ; les six encres sont des personnages, *les Calés*. | Le livre ouvert devient une scène, rideaux en feuilles, un pantin articulé présente chaque chapitre. | Les pages se déplient en cases de BD en 3D ; des bulles vivantes portent le texte. |
| Personnages | Six gouttes d'encre aux yeux en **croix de repérage**, contour encré, une par chapitre. | Un pantin à attaches parisiennes. | Des phylactères avec des yeux. |
| Lien avec *calage* | Total : le repérage est la mécanique même. | Faible : le riso devient décor. | Moyen. |
| Faisabilité, perfs | Haute : capsules, plans, aplats, peu de lumières. | Moyenne (faisceaux, fils). | Risquée sur carte graphique intégrée (contours, trame, overdraw). |
| Risque | « Enfantin », maîtrisé par la typographie géante et la retenue. | Kermesse. | Gadget, doublon avec le riso. |

## Ce qui est construit

- **Le monde** : le bureau de nuit disparaît. Le livre est posé sur un champ d'encre infini (le sol se
  fond dans un fond de la même encre). À chaque chapitre, l'encre se répand **depuis le livre**.
- **Le titre dans l'espace** : le titre du chapitre se dresse derrière le livre, en lettres épaisses
  faites de plaques empilées (fausse extrusion) ; à chaque chapitre, les plaques tombent une à une.
- **Les Calés** : chaque chapitre a son Calé, perché sur son titre. Il regarde le curseur, cligne,
  s'écrase quand on le touche, s'endort quand on ne fait rien (et le rendu s'arrête avec lui).
  Tant que le geste caché de son chapitre n'est pas trouvé, il est **hors repérage** (son double
  d'encre décalé) ; trouvé, il se cale et rejoint la troupe, assise devant le livre.
- **Le seuil et l'intro** : à la fin du chargement, « Entrer avec le son » ou « Entrer en silence ».
  Dans le noir, une goutte d'encre noire tombe sur la couverture, s'écrase ; l'encre du papier se
  répand depuis le livre, la lumière monte, le titre CALAGE tombe plaque par plaque.
- **L'identité sonore** (Web Audio, aucun fichier) : papier, pliures, gouttes, et une ambiance
  générative en ré dont le mode change avec l'encre de chaque chapitre. Ambiance et effets
  réglables séparément, rien avant un geste.
- **L'interface** : l'encrier (navigation par les gouttes), la troupe, les repères de coupe autour
  de l'écran, les réglages du son.

## Identité sonore (recettes, d'après le sound designer)

| Moment | Recette |
|---|---|
| Page | bruit rose, passe-haut 400 Hz, passe-bande balayé 1,8 → 3,4 kHz sur la durée réelle du geste ; « flop » à l'atterrissage (bruit passe-bas 600 Hz + sinus 100 Hz) |
| Couverture | bruit passe-bas balayé 900 → 300 Hz, « thump » de reliure (sinus 70 Hz), petits craquements |
| Carton, roue, tirette | souffle 800 → 2400 Hz puis « tic » de pliure ; crans courts (bruit 3 kHz + sinus 2,4 kHz) |
| Goutte qui se pose | sinus glissant (hauteur propre à chaque encre, ±50 cents) |
| Calé effleuré | deux notes de verre dans le mode de son encre |
| Plaque calée | « clac » sec : bruit 2,5 kHz + sinus 180 → 140 Hz |
| Ambiance | souffle de la pièce (bruit brun très bas) ; nappe de sinus désaccordés (4 voix max, attaques de 3 à 6 s) ; une cloche FM toutes les 20 à 40 s |
| Modes (centre : ré) | noir dorien · rose lydien · bleu éolien · jaune ionien (octave haute) · vert mixolydien · orange pentatonique |

Mixage : bus effets et ambiance séparés → compresseur → limiteur ; une réverbération générée (1,8 s) ;
l'ambiance s'efface de 40 % sous chaque effet ; 24 voix au plus ; un temps de repos par son ;
fondu puis veille quand l'onglet est caché ; à −30 % en mouvement réduit.
