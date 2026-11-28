# « The Book Experience » · stratégie

Un seul site, un seul objet : le livre. Ce document garde la trace de l'analyse des six
références (explorées dans le navigateur le 27/11/2026), de ce qui en est retenu, et du plan.

## 1. Ce que font réellement les six références

| Référence | Ce qu'on y vit (observé) | Leçon retenue pour le livre | Ce qu'on écarte |
|---|---|---|---|
| **Antonio Scirica** | On « frappe à la porte » d'un studio 3D (« ON AIR »), puis des consignes arrivent une par une (« Drag to look around », « Click the objects : almost everything is interactive »). La personnalité passe par les objets. | Un **seuil** avant l'expérience, des consignes **progressives** (une à la fois, au bon moment), et la règle : *tout objet du livre réagit*. | La pièce à visiter, le mode sombre/clair. |
| **Accent Boissons** | Des bouteilles 3D passent **devant et derrière** un logotype géant sur un aplat rouge saturé. Chaque produit a sa couleur, une composition en trois temps : titre condensé / objet au centre / phrase en italique. Chargement : une capsule qui tourne et un pourcentage. | Faire **cohabiter la typographie géante et l'objet 3D dans le même espace**, une couleur forte par chapitre (déjà nos encres), la composition titre / objet / voix italique. | Les bouteilles qui tombent, le scroll vertical. |
| **Shutabug** | Une galerie 3D courbe qu'on longe au scroll, un projecteur par œuvre, une légende vivante « YOU ARE WALKING PAST · titre · ENTER THE COLLECTION → », un interrupteur Galerie / Liste dans la même page. | La **liste est un mode de la même expérience**, pas un autre site ; une légende qui dit où l'on est. | La galerie elle-même. |
| **Expedia Route 66** | Chargement : une carte topographique où une route se trace, un « Did you know ». Seuil : « Start your journey » / « Enter without audio ». Puis un diorama en flou de bascule, une route jalonnée et un compteur **à collectionner (0/8)**, une seule carte d'aide. | **Progression visible et récompensée** : on collectionne les découvertes ; le chargement raconte déjà quelque chose. | Le diorama géographique, le choix de véhicule. |
| **Nági Amsterdam** | Chargement par une phrase poétique (une définition). Une salle-galerie où un **grand titre en serif flotte derrière la sculpture**, partiellement caché par elle. Légende des gestes (clic, glisser, scroll) qu'on ferme d'un clic. Sommaire minuscule en bas à gauche. | Le **titre dans l'espace, derrière l'objet** (profondeur par la typographie), une **définition** comme ouverture, une retenue extrême. | Les vidéos plein écran. |
| **Quang Dinh** | Pourcentage à aberration chromatique, une ligne de lumière qui s'ouvre, une émission de télé (« Quang Dinh Present ») dans laquelle la caméra **plonge** au scroll. Méthode en 4 étapes numérotées, très sobres. | La **finition** : une ouverture de rideau, un seul mouvement continu par transition, des étapes numérotées sans fioriture. | L'univers rétro-télé. |

## 2. Une seule langue : « le livre posé sur l'affiche »

Les six leçons se rejoignent en une idée : **le livre est posé sur une affiche riso qui
s'imprime sous lui.** À chaque chapitre, la feuille de l'atelier reçoit une passe d'encre,
et avec elle **le titre du chapitre en très grand caractère**, imprimé derrière le livre et
caché en partie par lui (Accent + Nági). Le livre devient la pièce centrale d'une affiche
différente à chaque chapitre : une composition reconnaissable entre mille.

- **Présence** : un signet en satin qui sort du livre et repose sur la table, des
  ombres et une lumière qui donnent du poids, une caméra qui respire avec le regard.
- **Narration** : un seuil (définition du mot *calage* au chargement), des consignes
  données une à une, une progression visible : les **marques de calage** à collectionner
  (chaque mécanisme découvert pose une marque ; les six posées, le livre est « calé »).
- **Une seule expérience** : la version lecture séparée et la page projet séparée
  disparaissent. Sans WebGL, c'est la même fiche, les mêmes intercalaires, le même
  design system, en pleine page.

## 3. Plan priorisé

1. **Sauvegarde** dans `ANCIENNES-VERSIONS/7-…`.
2. **Unifier** : retirer `edition.html` et ce qui ne sert qu'à elle ; `projet.html` devient un simple
   renvoi vers `index.html#/projet/…` (les liens déjà partagés continuent de marcher) ; repli sans
   WebGL dans la même page.
3. **Cycle 1 · l'affiche** : titre géant imprimé sur la feuille, signet, chargement « définition ».
4. **Cycle 2 · le geste** : caméra qui suit doucement le regard, livre qui invite au geste quand on
   attend, marques de calage à collectionner.
5. **Cycle 3 · finitions** : à décider après captures (critique du rendu réel).
6. **Mesures** : temps d'image, mémoire, responsive, accessibilité, mode réduit, sans WebGL.

Règle de chaque cycle : observer, capturer, critiquer, modifier, comparer. On s'arrête quand le
gain devient marginal.
