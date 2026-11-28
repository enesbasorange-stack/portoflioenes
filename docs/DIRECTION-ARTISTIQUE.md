# CALAGE — Direction artistique

## Saison 2 : le livre animé (expérience 3D)

**Phrase-concept** (règle « concept-to-form » du Skill *immersive-3d-web*) :
*la scène montre un livre pop-up imprimé en risographie, qui bouge comme du papier cartonné
(charnières, plis, léger rebond), parce que « Calage » parle de couches qui se déplient —
celles d'un étudiant qui découvre ses disciplines.*

Pourquoi un livre pop-up plutôt qu'un musée, une maison ou un monde ouvert :
- c'est **la continuité naturelle** de l'identité riso (papier, encres, impression) ;
- c'est un objet que tout le monde sait manipuler : **tourner une page** est une navigation
  universelle, la 3D ne demande aucun apprentissage ;
- le papier est fait de **plans** : la géométrie reste minuscule, la qualité vient de la lumière,
  des ombres et des textures — d'où des performances excellentes, y compris sur mobile ;
- un pop-up **révèle progressivement** : chaque double page est une petite scène de théâtre de papier.

| Référence | Ce qu'on en a gardé dans le livre |
|---|---|
| Antonio Scirica | Un lieu-objet que l'on « ouvre » (sa porte → notre couverture) |
| Accent Boissons | Le monde change de couleur saturée à chaque chapitre, grain, typo géante |
| Shutabug | Galerie spatiale + liste textuelle équivalente (affiches 3D ↔ liste du panneau) |
| Route 66 | Compteur de chargement narratif, découverte étape par étape |
| Nági | Chapitres toujours visibles (intercalaires), consignes d'interaction explicites |
| Quang Dinh | La méthode en étapes numérotées (l'escalier pop-up) |

Mise en scène : caméra qui arrive du dessus sur le livre fermé ; feuilles qui se cambrent en
tournant ; pop-ups dont l'angle dépend de l'ouverture réelle de la page ; feuilletage en cascade
quand on saute plusieurs chapitres ; encre GLSL qui se répand depuis l'affiche cliquée avant
d'ouvrir la fiche ; post-traitement « riso » (grain, léger hors-repérage optique sur les bords).

---

## Saison 1 : la version lecture (2D)

> *Calage (n. m.) — en imprimerie, réglage qui permet aux différentes encres d'une impression de tomber exactement les unes sur les autres.*

## L'idée

Une première année de BUT MMI, c'est exactement ça : on apprend le code, le design, la vidéo,
la com… plusieurs disciplines qui ne sont **pas encore parfaitement superposées**.
Le portfolio est donc pensé comme **une feuille qui passe sous une presse risographe** :
chaque discipline est une encre, chaque section est une *passe*, et au fil de la visite
les couches se calent les unes sur les autres pour former un profil.

Le concept est honnête (il assume le « en construction » d'un étudiant de 1re année)
tout en étant ambitieux visuellement — et il s'enrichira naturellement au fil des années :
plus de projets = plus d'encre sur la feuille.

## Ce que l'on a retenu des références

| Référence | Qualité retenue | Traduction dans Calage |
|---|---|---|
| Antonio Scirica | Une métaphore de lieu forte (frapper à la porte d'un studio) | Une métaphore d'atelier : la presse, la feuille, le nuancier |
| Accent Boissons | Aplats saturés, grain, serif géant, humour | Encres riso saturées, grain papier, Instrument Serif italique, ton complice |
| Shutabug | Galerie + bascule **Galerie / Liste** | Bascule **Planche / Index** dans les réalisations |
| Route 66 | Récit progressif, compteur de chargement, étapes | « Passes » numérotées, barre de progression d'encre, parcours en étapes |
| Nági | Navigation par chapitres toujours visible, consignes claires | Indicateur de passe dans l'en-tête + consigne d'interaction explicite |
| Quang Dinh | Process numéroté, sobriété maîtrisée | Section « Méthode » en feuilles empilées numérotées |

On n'a **pas** retenu la 3D temps réel : la métaphore imprimée est plus forte en 2D,
beaucoup plus légère, et fonctionne aussi bien sur mobile.

## Système (issu du Skill UI UX Pro Max)

- **Styles combinés** : *Editorial Grid / Magazine* (grille asymétrique, citations, gros visuels)
  + *Kinetic Typography* (nom qui se cale) + *Anti-Polish / Raw* (grain, défauts de repérage volontaires).
  Recommandation du Skill pour « Portfolio/Personal » : *Motion-Driven + Swiss*, pattern *Storytelling-Driven*.
- **Typographie** (logique « triple stack » du pairing *Minimalist Monochrome Editorial*) :
  - **Bricolage Grotesque** (variable, axes opsz/wdth/wght) — titres et texte courant ;
  - **Instrument Serif** italique — la voix, les accents ;
  - **JetBrains Mono** — étiquettes techniques, marques de coupe, métadonnées.
- **Couleurs** : papier + 5 encres riso. Les encres claires (rose, jaune, vert, orange) ne portent
  jamais de petit texte : elles servent d'aplats sur lesquels on écrit en noir (contraste ≥ 7:1).
  Le bleu et le noir portent le texte sur papier (≥ 6:1).
- **Mouvement** : uniquement `transform` / `opacity`, 150–300 ms pour les micro-interactions,
  500–900 ms pour les entrées. Aucun « scroll-jacking » : le défilement reste natif.
  `prefers-reduced-motion` désactive les décalages, la presse et les transitions de page.

## Carte des encres

| Encre | Variable | Discipline |
|---|---|---|
| Bleu médium | `--ink-blue` | Développement web |
| Rose fluo | `--ink-pink` | UI/UX |
| Orange | `--ink-orange` | Graphisme & print |
| Jaune | `--ink-yellow` | Audiovisuel & motion |
| Vert | `--ink-green` | Communication & marketing |
| Noir | `--ink` | Projets personnels |
