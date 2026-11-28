/* =====================================================================
   PROJECT VIEW — génère la fiche détaillée d'une réalisation (HTML).
   Utilisé par la fiche qui s'ouvre dans le livre (avec ou sans 3D) :
   une seule mise en forme à maintenir.
   Les rubriques vides ne s'affichent pas.
   ===================================================================== */
(function () {
  const C = window.CALAGE;
  const { esc, pad, isSet } = C.utils;

  const has = (v) => (Array.isArray(v) ? v.filter((x) => (typeof x === "string" ? isSet(x) : x)).length > 0 : isSet(v));
  const paras = (v) => (Array.isArray(v) ? v : [v]).filter(isSet).map((t) => `<p>${esc(t)}</p>`).join("");

  function media(m) {
    const cap = isSet(m.caption) ? `<figcaption class="mono">${esc(m.caption)}</figcaption>` : "";
    if (m.type === "video") {
      return `<figure class="media media--video"><video controls preload="metadata" playsinline ${isSet(m.poster) ? `poster="${esc(m.poster)}"` : ""}><source src="${esc(m.src)}">Votre navigateur ne lit pas cette vidéo.</video>${cap}</figure>`;
    }
    if (m.type === "embed") {
      return `<figure class="media media--embed"><div class="media__frame"><iframe src="${esc(m.src)}" title="${esc(m.caption || "Vidéo intégrée")}" loading="lazy" allow="fullscreen; picture-in-picture" allowfullscreen></iframe></div>${cap}</figure>`;
    }
    return `<figure class="media"><img src="${esc(m.src)}" alt="${esc(m.alt || "")}" loading="lazy" decoding="async">${cap}</figure>`;
  }

  /** Rubriques numérotées d'un projet → [{ title, html }] */
  function chapters(p) {
    const cat = C.categories[p.category] || { label: p.category, short: p.category, ink: "ink" };
    const out = [];
    const add = (title, html) => html && out.push({ title, html });
    add("Objectif", has(p.objective) && paras(p.objective));
    add("Problématique", has(p.problem) && paras(p.problem));
    add("Travail réalisé", has(p.work) && paras(p.work));
    add("Outils utilisés", has(p.tools) && `<ul class="tags">${p.tools.map((t) => `<li class="tag">${esc(t)}</li>`).join("")}</ul>`);
    const but = (p.butSkills || []).filter((k) => C.butSkills[k]);
    add("Compétences mobilisées", (but.length || has(p.skills)) &&
      `${but.length ? `<p class="mono proj__but-label">Compétences du BUT MMI</p><ul class="but">${but.map((k) => `<li>${esc(C.butSkills[k])}</li>`).join("")}</ul>` : ""}
       ${has(p.skills) ? `<ul class="skills-list">${p.skills.filter(isSet).map((s) => `<li>${esc(s)}</li>`).join("")}</ul>` : ""}`);
    if (has(p.media)) add("Images & médias", `<div class="gallery">${p.media.map(media).join("")}</div>`);
    else if (p.demo) add("Images & médias", `<div class="gallery"><figure class="media">${C.poster({ seed: p.slug + "-g", category: p.category, ink: cat.ink, format: "wide", label: "Captures à venir" })}<figcaption class="mono">Emplacement — ajoute tes images dans « media »</figcaption></figure></div>`);
    add("Résultat final", has(p.result) && paras(p.result));
    add("Retour personnel", has(p.feedback) && paras(p.feedback));
    return out;
  }

  /**
   * @param {object} p        projet
   * @param {number} i        index dans CALAGE.projects
   * @param {object} opts     { backHref, backLabel, titleTag, idPrefix }
   */
  function render(p, i, opts = {}) {
    const projects = C.projects || [];
    const cat = C.categories[p.category] || { label: p.category, short: p.category, ink: "ink" };
    const H = opts.titleTag || "h1";
    const idp = opts.idPrefix || "ch";
    const links = (p.links || []).filter((l) => isSet(l.url));
    const chs = chapters(p);
    return `
      <header class="proj__head wrap">
        ${opts.backHref ? `<a class="proj__back mono" href="${esc(opts.backHref)}"><span class="arrow" aria-hidden="true">←</span> ${esc(opts.backLabel || "Toutes les réalisations")}</a>` : ""}
        <p class="proj__kicker mono"><i aria-hidden="true"></i>Réalisation N° ${pad(i + 1)} / ${pad(projects.length)} · ${esc(cat.label)}</p>
        <${H} class="proj__title printed" ${opts.titleId ? `id="${esc(opts.titleId)}"` : ""} data-reveal>${esc(p.title)}</${H}>
        ${isSet(p.summary) ? `<p class="proj__summary serif" data-reveal>${esc(p.summary)}</p>` : ""}
        ${p.demo ? `<p class="proj__demo mono">Emplacement de démonstration — à remplacer dans <code>js/data/projects.js</code></p>` : ""}
      </header>

      <dl class="proj__meta wrap" data-reveal>
        <div><dt class="mono">Année</dt><dd>${esc(p.year || "—")}</dd></div>
        <div><dt class="mono">Contexte</dt><dd>${esc(p.context || "—")}</dd></div>
        <div><dt class="mono">Discipline</dt><dd>${esc(cat.label)}</dd></div>
        <div><dt class="mono">Outils</dt><dd>${esc((p.tools || []).join(", ") || "—")}</dd></div>
      </dl>

      <figure class="proj__cover" data-reveal>${C.cover(p, i, { format: "wide", eager: true })}</figure>

      <div class="proj__body wrap">
        ${chs.map((c, k) => `
          <section class="chapter" aria-labelledby="${idp}-${k}" data-reveal>
            <h2 class="chapter__label" id="${idp}-${k}"><span class="mono">${pad(k + 1)}</span>${esc(c.title)}</h2>
            <div class="chapter__content">${c.html}</div>
          </section>`).join("")}
        ${links.length ? `<div class="proj__links">${links.map((l) => `<a class="btn btn--solid" href="${esc(l.url)}" target="_blank" rel="noopener noreferrer">${esc(l.label || "Voir le projet")} <span class="arrow" aria-hidden="true">↗</span><span class="sr-only">(nouvel onglet)</span></a>`).join("")}</div>` : ""}
      </div>`;
  }

  C.projectView = { render, chapters };
})();
