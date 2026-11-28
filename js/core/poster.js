/* =====================================================================
   POSTER — génère une affiche « riso » en SVG pour les projets qui n'ont
   pas encore d'image. Déterministe : un même projet = toujours la même
   affiche. Clairement étiquetée « Visuel à venir ».
   ===================================================================== */
(function () {
  const C = window.CALAGE;
  const { hash, rng, esc } = C.utils;
  let uid = 0;

  const INKS = ["blue", "pink", "orange", "yellow", "green"];
  const GLYPHS = { dev: "</>", uiux: "UX", graphisme: "Aa", av: "REC", com: "@", perso: "&", portrait: "?" };
  const SIZES = { large: [400, 300], tall: [400, 500], wide: [480, 270], square: [400, 400], portrait: [400, 500] };
  const fill = (ink) => `style="fill:var(--${ink === "ink" ? "ink" : "ink-" + ink})"`;

  /**
   * @param {object} o  { seed, category, ink, format, label, number }
   * @returns {string}  balise <svg>
   */
  function poster(o) {
    const id = `p${++uid}`;
    const [W, H] = SIZES[o.format] || SIZES.large;
    const r = rng(hash(o.seed || "calage"));
    const inkA = o.ink || "pink";
    const pool = INKS.filter((i) => i !== inkA);
    const inkB = pool[Math.floor(r() * pool.length)];
    const m = Math.min(W, H);
    const type = Math.floor(r() * 3);
    const angle = Math.round(r() * 60 - 30);

    let l1 = "", l2 = "";
    if (type === 0) {
      const cx = W * (0.45 + r() * 0.3), cy = H * (0.35 + r() * 0.25), rad = m * (0.3 + r() * 0.12);
      l1 = `<circle cx="${cx}" cy="${cy}" r="${rad}" ${fill(inkA)}/>`;
      l2 = `<rect x="${W * 0.08}" y="${H * 0.3}" width="${W * 0.55}" height="${H * 0.5}" fill="url(#ht-${id})" transform="rotate(${angle} ${W / 2} ${H / 2})"/>`;
    } else if (type === 1) {
      const n = 3 + Math.floor(r() * 3), bh = H * 0.09;
      for (let i = 0; i < n; i++) {
        const w = W * (0.35 + r() * 0.55);
        l1 += `<rect x="${W * 0.08}" y="${H * 0.14 + i * bh * 1.5}" width="${w}" height="${bh}" ${fill(inkA)}/>`;
      }
      l2 = `<circle cx="${W * (0.55 + r() * 0.2)}" cy="${H * 0.55}" r="${m * 0.36}" fill="url(#ht-${id})"/>`;
    } else {
      const cx = W * (0.35 + r() * 0.3), rad = m * 0.42;
      l1 = `<path d="M ${cx - rad} ${H} A ${rad} ${rad} 0 0 1 ${cx + rad} ${H} Z" ${fill(inkA)}/>`;
      l2 = `<rect x="${W * 0.45}" y="${H * 0.08}" width="${W * 0.42}" height="${H * 0.6}" fill="url(#ht-${id})" transform="rotate(${angle / 2} ${W * 0.66} ${H * 0.38})"/>`;
    }

    const glyph = GLYPHS[o.category] || "*";
    const fs = Math.round(H * 0.36);
    const label = esc(o.label || "Visuel à venir");
    const num = o.number ? `N° ${esc(o.number)}` : "";

    return `<svg class="poster" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${label}">
  <defs><pattern id="ht-${id}" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(${angle})"><circle cx="4.5" cy="4.5" r="2.6" ${fill(inkB)}/></pattern></defs>
  <rect width="${W}" height="${H}" style="fill:var(--paper-2)"/>
  <g class="l2" style="mix-blend-mode:multiply">${l2}</g>
  <g class="l1" style="mix-blend-mode:multiply">${l1}</g>
  <text x="${W * 0.07}" y="${H * 0.9}" style="fill:var(--ink);font-family:var(--font-display);font-weight:800;font-size:${fs}px;letter-spacing:-0.04em;mix-blend-mode:multiply">${esc(glyph)}</text>
  <text x="${W * 0.07}" y="${H * 0.1}" style="fill:var(--ink);font-family:var(--font-mono);font-size:11px;letter-spacing:1px">${esc((o.label || "Visuel à venir").toUpperCase())}</text>
  <text x="${W * 0.93}" y="${H * 0.1}" text-anchor="end" style="fill:var(--ink);font-family:var(--font-mono);font-size:11px;letter-spacing:1px">${num}</text>
</svg>`;
  }

  /* Visuel d'un projet : son image de couverture si elle existe, sinon une affiche. */
  function cover(project, index, opts = {}) {
    const cat = C.categories[project.category] || {};
    if (project.cover && C.utils.isSet(project.cover.src)) {
      const eager = opts.eager ? 'fetchpriority="high"' : 'loading="lazy"';
      return `<img src="${esc(project.cover.src)}" alt="${esc(project.cover.alt || "")}" ${eager} decoding="async">`;
    }
    return poster({
      seed: project.slug, category: project.category, ink: cat.ink, format: opts.format || project.format,
      label: `Visuel à venir — ${cat.short || ""}`, number: C.utils.pad(index + 1)
    });
  }

  C.poster = poster;
  C.cover = cover;
})();
