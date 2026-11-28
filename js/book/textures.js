/* =====================================================================
   TEXTURES — tout est imprimé procéduralement dans des <canvas> :
   papier (grain + fibres), titres « hors repérage », trames de points,
   affiches riso des projets. Aucun fichier image à télécharger.
   ===================================================================== */
(function () {
  const C = window.CALAGE;
  const B = (C.book = C.book || {});
  const { hash, rng } = C.utils;

  const INK = {
    paper: "#f3efe7", paper2: "#e8e2d6", paper3: "#d9d1c1",
    ink: "#17161a", soft: "#46434d",
    blue: "#3255a4", pink: "#ff48b0", yellow: "#ffe14d", green: "#00a95c", orange: "#ff6c2f"
  };
  const inkOf = (k) => INK[k] || INK.ink;

  const FONT = {
    display: '"Bricolage Grotesque", "Arial Narrow", sans-serif',
    serif: '"Instrument Serif", Georgia, serif',
    mono: '"JetBrains Mono", Consolas, monospace'
  };

  function canvas(w, h) { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; }

  /* Tuile de grain (générée une fois). */
  let grainTile = null;
  function grain() {
    if (grainTile) return grainTile;
    const c = canvas(256, 256), g = c.getContext("2d"), d = g.createImageData(256, 256), r = rng(7);
    for (let i = 0; i < d.data.length; i += 4) { const v = 150 + (r() - 0.5) * 150; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
    g.putImageData(d, 0, 0);
    return (grainTile = c);
  }

  /* Fond papier : couleur + grain + fibres + léger jaunissement des bords. */
  function paper(g, w, h, color = INK.paper, seed = 1) {
    const r = rng(seed);
    g.fillStyle = color; g.fillRect(0, 0, w, h);
    g.save(); g.globalCompositeOperation = "multiply"; g.globalAlpha = 0.1;
    g.fillStyle = g.createPattern(grain(), "repeat"); g.fillRect(0, 0, w, h); g.restore();
    g.save(); g.globalAlpha = 0.05; g.strokeStyle = INK.soft; g.lineWidth = 1;
    for (let i = 0; i < 70; i++) {
      const x = r() * w, y = r() * h, l = 6 + r() * 18, a = r() * Math.PI;
      g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + 3, y + Math.sin(a) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
    }
    g.restore();
    const vg = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.max(w, h) * 0.75);
    vg.addColorStop(0, "rgba(120,100,60,0)"); vg.addColorStop(1, "rgba(120,100,60,0.12)");
    g.fillStyle = vg; g.fillRect(0, 0, w, h);
  }

  /* Encre : dessine en mode « multiply », comme une vraie passe riso. */
  function ink(g, fn) { g.save(); g.globalCompositeOperation = "multiply"; fn(g); g.restore(); }

  function setFont(g, weight, size, family, stretch) {
    g.font = `${weight} ${size}px ${family}`;
    if ("fontStretch" in g) g.fontStretch = stretch || "normal";
  }

  /* Ajuste une taille de police pour que le texte tienne dans maxW. */
  function fitSize(g, text, weight, size, family, maxW, stretch) {
    setFont(g, weight, size, family, stretch);
    const w = g.measureText(text).width;
    return w > maxW ? Math.floor(size * (maxW / w)) : size;
  }

  /* Titre « hors repérage » : une passe de couleur décalée sous le noir. */
  function misprint(g, text, x, y, size, o = {}) {
    const family = o.family || FONT.display, weight = o.weight || 800, stretch = o.stretch || "condensed";
    const s = o.maxW ? fitSize(g, text, weight, size, family, o.maxW, stretch) : size;
    setFont(g, weight, s, family, stretch);
    g.textBaseline = "alphabetic"; g.textAlign = o.align || "left";
    if ("letterSpacing" in g) g.letterSpacing = o.tracking || `${-0.03 * s}px`;
    ink(g, (c) => { c.fillStyle = inkOf(o.under || "pink"); c.fillText(text, x + s * 0.045, y + s * 0.03); });
    ink(g, (c) => { c.fillStyle = inkOf(o.color || "ink"); c.fillText(text, x, y); });
    if ("letterSpacing" in g) g.letterSpacing = "0px";
    return s;
  }

  function text(g, str, x, y, o = {}) {
    setFont(g, o.weight || 400, o.size || 20, o.family || FONT.display, o.stretch);
    g.textAlign = o.align || "left"; g.textBaseline = o.baseline || "alphabetic";
    if ("letterSpacing" in g) g.letterSpacing = o.tracking || "0px";
    // une encre claire sur fond foncé ne peut pas « multiplier » : on l'imprime en opaque
    const light = o.color === "paper" || o.color === "paper2";
    if (light) { g.fillStyle = inkOf(o.color); g.fillText(str, x, y); }
    else ink(g, (c) => { c.fillStyle = inkOf(o.color || "ink"); c.fillText(str, x, y); });
    if ("letterSpacing" in g) g.letterSpacing = "0px";
  }
  const mono = (g, str, x, y, o = {}) => text(g, str.toUpperCase(), x, y, { family: FONT.mono, weight: 500, size: o.size || 15, tracking: "1.5px", ...o });

  /* Texte sur plusieurs lignes. Renvoie la position y après le bloc. */
  function wrap(g, str, x, y, maxW, o = {}) {
    setFont(g, o.weight || 400, o.size || 20, o.family || FONT.display, o.stretch);
    const lh = (o.size || 20) * (o.lh || 1.3);
    const words = String(str).split(/\s+/); let line = "", lines = [];
    words.forEach((w) => { const t = line ? line + " " + w : w; if (g.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t; });
    if (line) lines.push(line);
    if (o.maxLines && lines.length > o.maxLines) { lines = lines.slice(0, o.maxLines); lines[lines.length - 1] += "…"; }
    lines.forEach((l, i) => text(g, l, x, y + i * lh, o));
    return y + lines.length * lh;
  }

  /* Trame de points (similigravure) dans un chemin donné. */
  function halftone(g, pathFn, color, step = 9, rMax = 3.4, angle = 0.4, w = 2048, h = 2048, gradient) {
    g.save(); g.beginPath(); pathFn(g); g.clip();
    ink(g, (c) => {
      c.fillStyle = inkOf(color);
      c.translate(w / 2, h / 2); c.rotate(angle); c.translate(-w, -h);
      c.beginPath();
      for (let y = 0; y < h * 2; y += step) for (let x = 0; x < w * 2; x += step) {
        const rr = gradient ? rMax * gradient(x / (w * 2), y / (h * 2)) : rMax;
        if (rr < 0.4) continue;
        c.moveTo(x + rr, y); c.arc(x, y, rr, 0, Math.PI * 2);
      }
      c.fill();
    });
    g.restore();
  }

  /* Marques de coupe dans les coins. */
  function cropMarks(g, w, h, m = 26, l = 22) {
    ink(g, (c) => {
      c.strokeStyle = INK.ink; c.globalAlpha = 0.55; c.lineWidth = 1.5;
      [[m, m, 1, 1], [w - m, m, -1, 1], [m, h - m, 1, -1], [w - m, h - m, -1, -1]].forEach(([x, y, sx, sy]) => {
        c.beginPath(); c.moveTo(x, y + sy * l); c.lineTo(x, y); c.lineTo(x + sx * l, y); c.stroke();
      });
    });
  }

  /* Gamme de couleurs (barre de contrôle d'impression). */
  function colorBar(g, x, y, size = 14, vertical = false) {
    ["blue", "pink", "orange", "yellow", "green"].forEach((k, i) => {
      g.fillStyle = INK[k];
      vertical ? g.fillRect(x, y + i * (size + 4), size, size) : g.fillRect(x + i * (size + 4), y, size, size);
    });
  }

  /* Affiche riso d'un projet (même logique que js/core/poster.js, en canvas). */
  const GLYPHS = { dev: "</>", uiux: "UX", graphisme: "Aa", av: "REC", com: "@", perso: "&", portrait: "?" };
  function poster(g, x0, y0, W, H, o) {
    const r = rng(hash(o.seed || "calage"));
    const inkA = o.ink || "pink";
    const pool = ["blue", "pink", "orange", "yellow", "green"].filter((i) => i !== inkA);
    const inkB = pool[Math.floor(r() * pool.length)];
    const m = Math.min(W, H), type = Math.floor(r() * 3), angle = r() * 1 - 0.5;
    g.save(); g.translate(x0, y0); g.beginPath(); g.rect(0, 0, W, H); g.clip();
    paper(g, W, H, INK.paper2, hash(o.seed || "x") % 997);
    const colA = inkA === "ink" ? INK.ink : INK[inkA];
    if (type === 0) {
      const cx = W * (0.45 + r() * 0.3), cy = H * (0.35 + r() * 0.25), rad = m * (0.3 + r() * 0.12);
      halftone(g, (c) => { c.save(); c.translate(W / 2, H / 2); c.rotate(angle); c.rect(-W * 0.42, -H * 0.15, W * 0.55, H * 0.5); c.restore(); }, inkB, m / 40, m / 110, angle, W, H);
      ink(g, (c) => { c.fillStyle = colA; c.beginPath(); c.arc(cx, cy, rad, 0, Math.PI * 2); c.fill(); });
    } else if (type === 1) {
      halftone(g, (c) => c.arc(W * (0.55 + r() * 0.2), H * 0.55, m * 0.36, 0, Math.PI * 2), inkB, m / 40, m / 110, angle, W, H);
      const n = 3 + Math.floor(r() * 3), bh = H * 0.09;
      ink(g, (c) => { c.fillStyle = colA; for (let i = 0; i < n; i++) c.fillRect(W * 0.08, H * 0.14 + i * bh * 1.5, W * (0.35 + r() * 0.55), bh); });
    } else {
      const cx = W * (0.35 + r() * 0.3), rad = m * 0.42;
      halftone(g, (c) => { c.save(); c.translate(W * 0.66, H * 0.38); c.rotate(angle / 2); c.rect(-W * 0.21, -H * 0.3, W * 0.42, H * 0.6); c.restore(); }, inkB, m / 40, m / 110, angle, W, H);
      ink(g, (c) => { c.fillStyle = colA; c.beginPath(); c.arc(cx, H, rad, Math.PI, 0); c.fill(); });
    }
    const glyph = GLYPHS[o.category] || "*";
    text(g, glyph, W * 0.07, H * 0.9, { weight: 800, size: Math.round(H * 0.3), stretch: "condensed", tracking: `${-H * 0.01}px` });
    mono(g, o.label || "Visuel à venir", W * 0.07, H * 0.1, { size: Math.max(10, Math.round(W * 0.045)) });
    if (o.number) mono(g, "N° " + o.number, W * 0.93, H * 0.1, { size: Math.max(10, Math.round(W * 0.045)), align: "right" });
    g.restore();
  }

  B.INK = INK;
  B.FONT = FONT;
  B.draw = { canvas, paper, ink, misprint, text, mono, wrap, halftone, cropMarks, colorBar, poster, fitSize, setFont, inkOf };
})();
