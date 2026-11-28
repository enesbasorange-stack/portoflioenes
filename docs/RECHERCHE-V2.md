# Recherche · évolution « l'atelier qui imprime »

Explorée dans le navigateur le 27/11/2026. Complète [STRATEGIE-LIVRE.md](STRATEGIE-LIVRE.md)
(qui couvre les six premières références).

## 1. Ce que chaque nouvelle référence apprend réellement

| Référence | Observé | Le principe sous l'effet | Pour le livre |
|---|---|---|---|
| **Ponpon Mania** (+ making-of Codrops) | Scène illustrée en couches, titre aux lettres qui bougent, chapitres présentés comme des **pochettes de disque** dans un carrousel 3D, fond qui change entièrement de couleur, autocollants ronds. Making-of : BD presque en noir et blanc, **la couleur n'arrive qu'aux moments clés** ; navigation pensée comme un lecteur de musique (le récit dicte l'interface) ; *tout réagit doucement à la souris* (répulsion à ressort) ; textes de section qui entrent ligne par ligne. | Le **médium du récit dicte l'interface** ; la couleur est **méritée**, pas permanente ; le monde réagit au curseur par des ressorts, jamais par des effets. | La couleur des affiches « se cale » quand on s'en approche ; les cartons pop-up réagissent au passage du curseur. |
| **Ribbit** | Titres géants en **serif condensé à fort contraste** (FK Echo) sur une grotesque neutre (FK Grotesk Neue) ; personnages 3D posés **sur** les lettres ; boutons penchés, accordéons à « + », heure locale dans le pied. | **Deux voix typographiques** très contrastées : une voix d'auteur (serif) et une voix d'outil (grotesque). L'objet 3D et la typographie partagent la même scène. | Une voix « éditeur » (serif) pour les titres, une voix « presse » (grotesque grasse) pour les affiches et les numéros. |
| **Nomadic Tribe** (makemepulse) | Univers 3D qui **adopte les codes de la bande dessinée** (Moebius) : traits, aplats, textures peintes ; 4 chapitres ; rythme méditatif ; moteur maison. | La 3D n'imite pas le réel : elle parle **la langue du médium** qu'elle célèbre. | Notre médium est l'impression riso : la 3D doit en parler la langue jusque dans la lumière (grain, plaques, repérage). |
| **Moonwalk Audio** | Paysage illustré en couleurs **éteintes** ; au survol, l'objet **passe en pleine couleur** et joue un son. | Le survol est une **récompense** et une révélation, pas un changement d'état décoratif. | Une affiche au repos est imprimée sur une seule plaque ; survolée, les autres plaques tombent en repérage (c'est littéralement le *calage*). |
| **Aurélia Studio** (Granyon) | La police, les couleurs, les survols et les mises en page **varient d'une section à l'autre** mais racontent la même personne. | La personnalité se joue dans les **états** (survol, transition), pas seulement dans les maquettes. | Chaque chapitre garde la même grammaire mais sa propre encre, son affiche, son mécanisme. |
| **Patrick Heng** | Défilement horizontal de panneaux colorés pleine hauteur, interface réduite à « Work · About ». | La retenue rend chaque couleur forte. | Ne rien ajouter qui concurrence l'encre du chapitre. |

Recherche personnelle retenue (2 sur une dizaine consultées, les autres n'apportaient rien de spécifique) :

| Source | Apport précis |
|---|---|
| Codrops, *Creating a Risograph Grain Light Effect in Three.js* (R. Payot, 2022) | Ombrer en **grain** plutôt qu'en dégradé : la lumière devient une densité d'encre. Confirme la piste « la 3D parle riso ». |
| Codrops, *Digital meets Physical: Risograph Printing with WebGL* (M. Berndt, 2024) | Penser chaque image comme des **plaques séparées** qu'on superpose : base technique du « calage au survol ». |

Méthode empruntée au skill Motion Design (`motion-video-director`, conçu pour la vidéo : sa chaîne de rendu
ne s'applique pas à un site) : une seule famille de courbes, sorties plus rapides que les entrées, décalages de
40 à 80 ms, un seul point focal à la fois, direction constante (avancer = de droite à gauche, comme une page),
légère poussée de caméra sur les temps morts, typographie cinétique par lettres, et la **planche contact**
(regarder tout un mouvement image par image) pour vérifier chaque transition.

## 2. Trois pistes

| | A · « La presse en marche » | B · « Le carnet annoté » | C · « Le typographe » |
|---|---|---|---|
| Idée | Tout est imprimé en direct ; la couleur se mérite ; la lumière est du grain d'encre. | Le livre est un carnet de travail : croquis, annotations à la main, gribouillis animés dans les marges. | La typographie est le personnage : caractères géants, lettres qui se composent comme du plomb. |
| Typo | Grotesque grasse pour les plaques, serif pour la voix. | Manuscrite + grotesque. | Serif condensé géant + mono. |
| Couleur | Une plaque par chapitre, plein-couleur au survol et aux moments clés. | Crayon, papier kraft, une couleur. | Noir et papier, une encre. |
| 2D / 3D | La 3D parle riso (grain, plaques, repérage). | Dessins 2D superposés au livre. | Lettres en volume dans la scène. |
| Forces | Prolonge le concept *calage* ; chaque interaction raconte l'impression. | Très vivant, très personnel. | Très impactant, éditorial. |
| Faiblesses | Peut devenir terne si la couleur est trop retenue. | Glisse vers la BD (demandé : non) ; demande des illustrations qu'on n'a pas (inventer serait mentir). | Seul, le livre devient décor de la typo. |

**Choix : A, nourrie par C.** La presse en marche donne le récit (*la couleur se cale quand on
regarde*), le typographe donne la voix (deux voix typographiques). B est écartée : elle exigerait des
dessins et des annotations qui n'existent pas dans le projet.

## 3. Plan

1. Sauvegarde (`ANCIENNES-VERSIONS/8-…`).
2. **Deux voix** : titres de l'interface et des pages du livre en serif (voix de l'éditeur), affiches et
   numéros en grotesque grasse (voix de la presse) ; titres qui se composent lettre à lettre.
3. **Le calage au survol** : les affiches de projets sont imprimées sur une seule plaque au repos et se
   calent en pleine couleur quand le curseur les approche ; les cartons pop-up réagissent au curseur par
   un ressort.
4. **Les pages** : appareil éditorial commun (titre courant, folio, repères), sans inventer de contenu.
5. **Langage de mouvement** écrit en tokens et appliqué partout ; planches contact des transitions.
6. Mesures, accessibilité, responsive.
