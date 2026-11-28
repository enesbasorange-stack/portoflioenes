/* =====================================================================
   COMPÉTENCES — le « nuancier ».
   level = densité d'encre, de 1 à 4 :
     1 = Découverte · 2 = En apprentissage · 3 = À l'aise · 4 = Maîtrisé
   Les niveaux ci-dessous sont des valeurs de DÉPART prudentes :
   ajuste-les honnêtement à ta situation réelle.
   ===================================================================== */
window.CALAGE = window.CALAGE || {};

window.CALAGE.levels = ["Découverte", "En apprentissage", "À l'aise", "Maîtrisé"];

window.CALAGE.skills = [
  {
    id: "dev", name: "Développement", ink: "blue",
    note: "Construire des pages qui fonctionnent, comprendre ce qui se passe sous le capot.",
    items: [
      { name: "HTML sémantique", level: 2 },
      { name: "CSS & responsive", level: 2 },
      { name: "JavaScript", level: 1 },
      { name: "PHP", level: 1 }
    ]
  },
  {
    id: "graphisme", name: "Design graphique", ink: "orange",
    note: "Composer, hiérarchiser, choisir une typo pour de bonnes raisons.",
    items: [
      { name: "Illustrator", level: 2 },
      { name: "Photoshop", level: 2 },
      { name: "InDesign", level: 1 },
      { name: "Typographie & mise en page", level: 2 }
    ]
  },
  {
    id: "uiux", name: "UI/UX", ink: "pink",
    note: "Penser à la personne qui va utiliser l'interface avant de la dessiner.",
    items: [
      { name: "Figma (maquettes)", level: 2 },
      { name: "Prototypage", level: 1 },
      { name: "Parcours utilisateur", level: 1 },
      { name: "Accessibilité", level: 1 }
    ]
  },
  {
    id: "av", name: "Audiovisuel", ink: "yellow",
    note: "Raconter en images : cadrer, monter, rythmer.",
    items: [
      { name: "Tournage & cadrage", level: 1 },
      { name: "Montage (Premiere Pro)", level: 2 },
      { name: "Motion design (After Effects)", level: 1 },
      { name: "Son", level: 1 }
    ]
  },
  {
    id: "com", name: "Communication", ink: "green",
    note: "Savoir à qui l'on parle, et pourquoi.",
    items: [
      { name: "Stratégie de communication", level: 1 },
      { name: "Réseaux sociaux", level: 2 },
      { name: "Rédaction web", level: 2 },
      { name: "Marketing", level: 1 }
    ]
  },
  {
    id: "outils", name: "Outils numériques", ink: "ink",
    note: "La boîte à outils du quotidien.",
    items: [
      { name: "VS Code", level: 2 },
      { name: "Git & GitHub", level: 1 },
      { name: "Suite Office / Google", level: 3 },
      { name: "Notion / organisation", level: 2 }
    ]
  }
];

/* Méthode de travail — la section « Passe 04 ». */
window.CALAGE.method = [
  { title: "Comprendre", text: "Je relis la demande, je pose des questions, je cherche pour qui je fabrique et pourquoi." },
  { title: "Explorer", text: "Références, moodboard, croquis rapides : je multiplie les pistes avant d'en choisir une." },
  { title: "Caler", text: "Maquette, prototype, premier montage : je teste tôt et j'ajuste les couches une à une." },
  { title: "Tirer", text: "Je produis la version finale avec soin : détails, cohérence, accessibilité." },
  { title: "Relire", text: "Je fais le bilan : ce qui a marché, ce que j'améliorerai la prochaine fois." }
];
