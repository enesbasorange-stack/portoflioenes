/* =====================================================================
   RÉALISATIONS — la seule source de vérité pour tes projets.
   Ajouter un projet = copier un bloc { ... } dans PROJECTS et le remplir.
   La galerie, l'index, les filtres et la page détaillée se mettent à jour
   tout seuls. Voir README.md > « Ajouter une réalisation ».
   ===================================================================== */
window.CALAGE = window.CALAGE || {};

/* Catégories = encres. `ink` correspond à une variable CSS (css/tokens.css). */
window.CALAGE.categories = {
  dev:       { label: "Développement web",        short: "Dev",       ink: "blue"   },
  uiux:      { label: "UI/UX Design",             short: "UI/UX",     ink: "pink"   },
  graphisme: { label: "Graphisme & print",        short: "Graphisme", ink: "orange" },
  av:        { label: "Audiovisuel & motion",     short: "Audiovisuel", ink: "yellow" },
  com:       { label: "Communication & marketing", short: "Com",      ink: "green"  },
  perso:     { label: "Projet personnel",          short: "Perso",    ink: "ink"    }
};

/* Les 5 compétences officielles du BUT MMI (référentiel national). */
window.CALAGE.butSkills = {
  comprendre:   "Comprendre",
  concevoir:    "Concevoir",
  exprimer:     "Exprimer",
  developper:   "Développer",
  entreprendre: "Entreprendre"
};

/*
  MODÈLE D'UN PROJET (tous les champs sauf slug/title/category sont facultatifs)
  {
    slug: "mon-projet",            // identifiant unique, sans espace ni accent → adresse : index.html#/projet/mon-projet
    demo: false,                   // true = affiche l'étiquette « Démo » (à retirer quand c'est un vrai projet)
    title: "Nom du projet",
    year: "2026",
    category: "dev",               // une clé de CALAGE.categories
    context: "SAÉ 1.03 — ...",     // matière, SAÉ, ressource ou cadre perso
    format: "large",               // taille dans la planche : "large" | "tall" | "wide" | "square"
    summary: "Une phrase qui résume le projet.",
    cover: { src: "assets/projects/mon-projet/cover.jpg", alt: "Description de l'image" },
    objective: "...",
    problem: "...",
    work: ["paragraphe 1", "paragraphe 2"],
    tools: ["Figma", "HTML", "CSS"],
    butSkills: ["concevoir", "developper"],   // clés de CALAGE.butSkills
    skills: ["Compétence précise mobilisée", "..."],
    media: [
      { type: "image", src: "assets/projects/mon-projet/01.jpg", alt: "...", caption: "..." },
      { type: "video", src: "assets/projects/mon-projet/teaser.mp4", poster: "...", caption: "..." },
      { type: "embed", src: "https://www.youtube-nocookie.com/embed/ID", caption: "..." }
    ],
    result: "...",
    feedback: "...",
    links: [{ label: "Voir le site", url: "https://..." }]
  }
*/

/* ---------------------------------------------------------------------
   Emplacements de DÉMONSTRATION : remplace-les par tes vrais projets
   (ou supprime-les). Rien ici n'est une vraie réalisation.
   --------------------------------------------------------------------- */
const demoText = {
  objective: "[Objectif du projet : quelle demande, quel livrable attendu, pour qui ?]",
  problem: "[Problématique : quelle question ou quelle contrainte fallait-il résoudre ?]",
  work: [
    "[Travail réalisé — étape 1 : recherche, analyse, inspirations.]",
    "[Travail réalisé — étape 2 : conception, maquettes, prototypes, tournage…]",
    "[Travail réalisé — étape 3 : production, itérations, finalisation.]"
  ],
  result: "[Résultat final : ce qui a été livré, la note ou le retour obtenu si tu veux le partager.]",
  feedback: "[Retour personnel : ce que tu as appris, ce qui a été difficile, ce que tu ferais autrement.]"
};

window.CALAGE.projects = [
  {
    slug: "demo-developpement-web",
    demo: true,
    title: "Ton projet de développement web",
    year: "2026",
    category: "dev",
    context: "[SAÉ / Ressource — à préciser]",
    format: "large",
    summary: "Emplacement pour un site ou une application : HTML, CSS, JavaScript, PHP.",
    tools: ["HTML", "CSS", "JavaScript", "PHP"],
    butSkills: ["developper", "concevoir"],
    skills: ["[Compétence mobilisée]", "[Compétence mobilisée]"],
    ...demoText,
    media: [],
    links: []
  },
  {
    slug: "demo-ui-ux",
    demo: true,
    title: "Ton projet UI/UX",
    year: "2026",
    category: "uiux",
    context: "[SAÉ / Ressource — à préciser]",
    format: "tall",
    summary: "Emplacement pour une maquette Figma, un parcours utilisateur, un prototype.",
    tools: ["Figma"],
    butSkills: ["comprendre", "concevoir"],
    skills: ["[Compétence mobilisée]"],
    ...demoText,
    media: [],
    links: []
  },
  {
    slug: "demo-graphisme",
    demo: true,
    title: "Ton projet graphique",
    year: "2026",
    category: "graphisme",
    context: "[SAÉ / Ressource — à préciser]",
    format: "square",
    summary: "Emplacement pour une affiche, une identité, une mise en page.",
    tools: ["Illustrator", "Photoshop", "InDesign"],
    butSkills: ["exprimer"],
    skills: ["[Compétence mobilisée]"],
    ...demoText,
    media: [],
    links: []
  },
  {
    slug: "demo-audiovisuel",
    demo: true,
    title: "Ta vidéo ou ton motion design",
    year: "2026",
    category: "av",
    context: "[SAÉ / Ressource — à préciser]",
    format: "wide",
    summary: "Emplacement pour un court-métrage, un montage, une animation.",
    tools: ["Premiere Pro", "After Effects"],
    butSkills: ["exprimer", "concevoir"],
    skills: ["[Compétence mobilisée]"],
    ...demoText,
    media: [],
    links: []
  },
  {
    slug: "demo-communication",
    demo: true,
    title: "Ta campagne de communication",
    year: "2026",
    category: "com",
    context: "[SAÉ / Ressource — à préciser]",
    format: "square",
    summary: "Emplacement pour une stratégie, un plan de com, une campagne réseaux sociaux.",
    tools: ["Canva", "Suite Adobe"],
    butSkills: ["comprendre", "entreprendre"],
    skills: ["[Compétence mobilisée]"],
    ...demoText,
    media: [],
    links: []
  },
  {
    slug: "demo-projet-personnel",
    demo: true,
    title: "Ton projet personnel",
    year: "2026",
    category: "perso",
    context: "Projet personnel",
    format: "tall",
    summary: "Emplacement pour ce que tu fabriques en dehors des cours.",
    tools: ["[Outils]"],
    butSkills: ["entreprendre"],
    skills: ["[Compétence mobilisée]"],
    ...demoText,
    media: [],
    links: []
  }
];
