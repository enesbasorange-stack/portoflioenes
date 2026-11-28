/* =====================================================================
   PROFIL — toutes tes informations personnelles sont ici.
   Modifie les textes entre guillemets. Les champs laissés vides ("")
   sont automatiquement masqués sur le site (aucun faux lien).
   ===================================================================== */
window.CALAGE = window.CALAGE || {};

window.CALAGE.profile = {
  firstName: "Prénom",
  lastName: "Nom",
  role: "Étudiant en BUT MMI",
  year: "1re année",
  school: "IUT de [Ville]",          // ex. « IUT de Bordeaux Montaigne »
  location: "[Ville], France",
  available: "Ouvert aux projets & stages",

  // Phrase d'accroche sous ton nom (une ligne, ton à toi).
  tagline: "Je suis en première année : mes encres ne sont pas encore toutes calées, et c'est justement ce qui rend la feuille intéressante.",

  // --- À PROPOS -------------------------------------------------------
  about: {
    // Citation en grand (ta « voix »).
    quote: "J'aime comprendre comment une idée devient une image, puis une interface, puis quelque chose qu'on utilise vraiment.",
    // Paragraphes de présentation (autant que tu veux).
    intro: [
      "[Présente-toi ici en 3 ou 4 phrases : d'où tu viens, ce qui t'a amené au BUT MMI, ce qui te fait vibrer dans le multimédia.]",
      "[Deuxième paragraphe : ce que tu cherches à apprendre cette année, ce que tu aimes fabriquer, ce qui te différencie.]"
    ],
    // Centres d'intérêt créatifs (étiquettes courtes).
    interests: ["[Intérêt 1]", "[Intérêt 2]", "[Intérêt 3]", "[Intérêt 4]", "[Intérêt 5]"],
    // Objectifs & ambitions.
    goals: "[Où veux-tu aller après le BUT ? Quel métier, quel type de structure, quelle spécialité de 2e année t'attire ?]",
    // Portrait : chemin vers ta photo (ex. "assets/images/portrait.jpg"). Vide = visuel de démonstration.
    portrait: "",
    portraitAlt: "Portrait de Prénom Nom"
  },

  // --- PARCOURS (du plus récent au plus ancien) --------------------------
  timeline: [
    { period: "2026 — 2027", title: "BUT MMI · 1re année", place: "IUT de [Ville]", text: "Métiers du Multimédia et de l'Internet : développement web, design, audiovisuel, communication." },
    { period: "[Année]", title: "[Diplôme précédent, ex. Baccalauréat]", place: "[Établissement]", text: "[Spécialités, mention ou option — facultatif]" }
  ],

  // --- CONTACT ----------------------------------------------------------
  contact: {
    email: "prenom.nom@exemple.fr",   // ← remplace par ta vraie adresse
    linkedin: "",                     // ex. "https://www.linkedin.com/in/ton-profil" — vide = masqué
    instagram: "",                    // ex. "https://www.instagram.com/ton-compte" — vide = masqué
    // Envoi du formulaire :
    //  - laissé vide  → le formulaire ouvre ta messagerie avec le message pré-rempli (mailto).
    //  - rempli       → envoi direct via un service comme Formspree (voir README).
    formEndpoint: ""
  },

  // Métadonnées SEO par défaut.
  seo: {
    siteUrl: "",   // ex. "https://ton-domaine.fr" (utilisé pour les liens de partage)
    description: "Portfolio de Prénom Nom, étudiant en BUT MMI : développement web, UI/UX, graphisme, audiovisuel et communication."
  }
};
