/* =====================================================================
   SPREADS — ce qui est imprimé sur chaque page et ce qui s'en déplie.
   Tout est généré à partir de js/data/*.js : ajouter un projet ajoute
   une affiche pop-up dans le livre, sans toucher à ce fichier.

   Règle de composition : la moitié HAUTE de chaque page (côté dos de la
   scène) est la « scène » où se lèvent les pop-ups ; la moitié BASSE
   (côté lecteur) porte les textes imprimés, jamais masqués.
   ===================================================================== */
(function () {
  const C = window.CALAGE;
  const B = (C.book = C.book || {});
  const D = B.draw;
  const { pad, isSet, fullName } = C.utils;

  /* Chapitres : encre de la feuille d'atelier (sheet), cadrage caméra (polar = angle depuis la verticale). */
  B.chapters = [
    { id: "", num: "00", name: "Couverture", title: "Papillote", pass: "Le livre animé", ink: "ink", world: "#26232d", sheet: "#ebe4d6", cam: { tx: 0.5, tz: -0.22, polar: 0.86, azim: -0.2, fitW: 2.6 } },
    { id: "profil", num: "01", name: "Le profil", title: "Profil", pass: "Le profil", ink: "pink", world: "#e8459f", sheet: "#ff48b0", cam: { tx: 0, tz: -0.22, polar: 1.02, azim: 0.1, fitW: 3.05 } },
    { id: "realisations", num: "02", name: "Réalisations", title: "Réalisations", pass: "Le tirage", ink: "blue", world: "#34539f", sheet: "#3255a4", cam: { tx: 0, tz: -0.2, polar: 1.06, azim: 0, fitW: 3.0 } },
    { id: "competences", num: "03", name: "Compétences", title: "Compétences", pass: "Le nuancier", ink: "yellow", world: "#eec53a", sheet: "#ffe14d", cam: { tx: 0, tz: -0.22, polar: 1.03, azim: -0.16, fitW: 3.1 } },
    { id: "methode", num: "04", name: "Méthode", title: "Méthode", pass: "La méthode", ink: "green", world: "#11975a", sheet: "#00a95c", cam: { tx: 0, tz: -0.22, polar: 1.05, azim: 0.2, fitW: 3.15 } },
    { id: "contact", num: "05", name: "Contact", title: "Contact", pass: "Bon à tirer", ink: "orange", world: "#ef6430", sheet: "#ff6c2f", cam: { tx: 0, tz: -0.22, polar: 1.0, azim: -0.08, fitW: 3.05 } }
  ];
  B.MAX_CARDS = 8;

  function build(opts) {
    const PW = opts.pageRes, PH = Math.round(PW * 1.42), U = PW / 640; // U : unité typographique
    const P = C.profile || {};
    const projects = C.projects || [];
    const flats = [], tabs = [], pending = [];

    /* Une page n'est imprimée qu'à l'approche de sa double page (book.printSpread). */
    function page(seed, fn, color) {
      return {
        lazy: true,
        draw() {
          const c = D.canvas(PW, PH), g = c.getContext("2d");
          D.paper(g, PW, PH, color, seed);
          fn && fn(g, PW, PH);
          return c;
        }
      };
    }
    /* Canvas transparent pour un élément découpé. */
    function cut(w, h, fn) {
      const c = D.canvas(Math.round(w), Math.round(h)), g = c.getContext("2d");
      fn(g, c.width, c.height);
      return c;
    }
    const flatRes = (w, h) => { const k = (opts.flatRes || 512) / Math.max(w, h); return [w * k, h * k]; };

    /* Pied de page commun : folio + marques. */
    function folio(g, w, h, n, label, left) {
      D.cropMarks(g, w, h);
      // titre courant, comme dans un vrai livre : le titre de l'ouvrage à gauche, le chapitre à droite
      const head = left ? "Papillote · le livre animé" : label;
      D.mono(g, head, left ? 52 * U : w - 52 * U, 64 * U, { size: 12 * U, align: left ? "left" : "right", color: "soft" });
      g.fillStyle = "rgba(23,22,26,.18)"; g.fillRect(52 * U, 76 * U, w - 104 * U, 1.2 * U);
      D.mono(g, `${label}`, left ? w - 46 * U : 46 * U, h - 40 * U, { size: 13 * U, align: left ? "right" : "left", color: "soft" });
      D.mono(g, n, left ? 46 * U : w - 46 * U, h - 40 * U, { size: 13 * U, align: left ? "left" : "right", color: "soft" });
      // gamme de contrôle de l'imprimeur, en pied de page de droite : les six encres + un repère
      if (!left) {
        const inks = ["ink", "pink", "blue", "yellow", "green", "orange"], s = 13 * U, x0 = w / 2 - (inks.length * s) / 2;
        inks.forEach((k, i) => { g.fillStyle = D.inkOf(k); g.globalAlpha = 0.85; g.fillRect(x0 + i * s, h - 52 * U, s - 2 * U, s - 2 * U); });
        g.globalAlpha = 1; g.strokeStyle = "rgba(23,22,26,.5)"; g.lineWidth = 1.2 * U;
        const rx = x0 + inks.length * s + 16 * U, ry = h - 46 * U;
        g.beginPath(); g.arc(rx, ry, 6 * U, 0, 7); g.moveTo(rx - 10 * U, ry); g.lineTo(rx + 10 * U, ry); g.moveTo(rx, ry - 10 * U); g.lineTo(rx, ry + 10 * U); g.stroke();
      }
    }
    /* Un « chapeau » imprimé dans la moitié basse. */
    /* Le guide du chapitre : son pompon, en vignette (même dessin que dans l'interface). */
    const GUIDE = { ink: "Plomb", pink: "Bulle", blue: "Brume", yellow: "Zeste", green: "Mousse", orange: "Braise" };
    function pompon(g, cx, cy, r, ink) {
      g.beginPath();
      for (let k = 0; k <= 26; k++) { const a = (k / 26) * Math.PI * 2, rr = k % 2 ? r * 1.08 : r * 0.95; g[k ? "lineTo" : "moveTo"](cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.94); }
      g.closePath(); g.fillStyle = D.inkOf(ink); g.fill(); g.lineWidth = r * 0.08; g.strokeStyle = B.INK.ink; g.stroke();
      [-1, 1].forEach((s) => {
        g.beginPath(); g.arc(cx + s * r * 0.36, cy - r * 0.1, r * 0.3, 0, 7); g.fillStyle = "#fbf7ef"; g.fill(); g.stroke();
        g.beginPath(); g.arc(cx + s * r * 0.36, cy - r * 0.05, r * 0.16, 0, 7); g.fillStyle = "#121116"; g.fill();
      });
    }
    function headline(g, w, h, kicker, title, ink, y0 = 0.62) {
      const x = 52 * U; let y = h * y0;
      // le grand numéro de chapitre, en creux (contour seul), dans la marge de droite
      const num = (kicker.match(/^\d+/) || [""])[0];
      if (num) { D.setFont(g, 800, 230 * U, B.FONT.display, "condensed"); g.save(); g.textAlign = "right"; g.lineWidth = 2.2 * U; g.strokeStyle = D.inkOf(ink); g.globalAlpha = 0.55; g.strokeText(num, w - 46 * U, y + 40 * U); g.restore(); }
      D.mono(g, kicker, x, y, { size: 15 * U });
      g.fillStyle = D.inkOf(ink); g.beginPath(); g.arc(x - 18 * U, y - 5 * U, 6 * U, 0, Math.PI * 2); g.fill();
      if (GUIDE[ink]) { pompon(g, x + 14 * U, y - 52 * U, 15 * U, ink); D.mono(g, "Votre guide · " + GUIDE[ink], x + 38 * U, y - 46 * U, { size: 12 * U, color: "soft" }); }
      y += 100 * U;
      // la voix de l'éditeur : le titre en serif, la passe d'encre décalée dessous
      D.misprint(g, title, x, y, 112 * U, { under: ink, maxW: w - 2 * x, family: B.FONT.serif, weight: 400, stretch: "normal", tracking: `${-1.5 * U}px` });
      return y;
    }

    /* =============== COUVERTURE (recto de la feuille 0) =============== */
    const cover = (() => {
      const c = D.canvas(PW, PH), g = c.getContext("2d");
      g.fillStyle = "#24305e"; g.fillRect(0, 0, PW, PH);
      // toile : trame croisée
      g.globalAlpha = 0.07; g.strokeStyle = "#fff";
      for (let i = 0; i < PW + PH; i += 3) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i - PH, PH); g.stroke(); }
      g.globalAlpha = 1;
      D.halftone(g, (k) => k.arc(PW * 0.8, PH * 0.2, PW * 0.42, 0, Math.PI * 2), "yellow", 11 * U, 4.2 * U, 0.3, PW, PH, (u, v) => 1 - v * 0.6);
      D.mono(g, "Portfolio · BUT MMI", 54 * U, 74 * U, { size: 16 * U, color: "paper" });
      ["PAPIL", "LOTE."].forEach((t, i) => {
        const y = PH * 0.5 + i * 150 * U;
        D.setFont(g, 800, 190 * U, B.FONT.display, "condensed");
        g.save(); g.globalCompositeOperation = "screen"; g.fillStyle = "#ffe14d"; g.fillText(t, 54 * U + 9 * U, y + 7 * U); g.restore();
        g.save(); g.fillStyle = "#ff48b0"; g.globalCompositeOperation = "source-over"; g.globalAlpha = 0.92; g.fillText(t, 54 * U, y); g.restore();
      });
      // le symbole : l'œil-livre, imprimé en deux plaques sur le soleil jaune
      const eye = new Path2D("M6 34C14 20 26 18 32 27C38 18 50 20 58 34C46 50 18 50 6 34Z");
      g.save(); g.translate(PW * 0.8 - 128 * U, PH * 0.2 - 150 * U); g.scale(4 * U, 4 * U); g.lineJoin = "round"; g.lineWidth = 4;
      g.save(); g.translate(2.2, 1.8); g.strokeStyle = "#ff48b0"; g.stroke(eye); g.restore();
      g.fillStyle = "#f6f1e7"; g.fill(eye); g.strokeStyle = "#17161a"; g.stroke(eye);
      g.beginPath(); g.arc(32, 37.5, 6.8, 0, 7); g.fillStyle = "#17161a"; g.fill();
      g.beginPath(); g.arc(29.6, 35.2, 1.9, 0, 7); g.fillStyle = "#f6f1e7"; g.fill();
      g.restore();
      D.text(g, fullName() || "Portfolio", 54 * U, PH - 120 * U, { size: 40 * U, weight: 700, color: "paper" });
      D.text(g, `${P.role || ""} · ${P.year || ""}`, 54 * U, PH - 80 * U, { size: 24 * U, family: B.FONT.serif, color: "paper" });
      D.mono(g, "Un livre à déplier", PW - 54 * U, PH - 80 * U, { size: 13 * U, color: "paper", align: "right" });
      return c;
    })();

    /* =============== 01 · PROFIL ======================================= */
    const profilLeft = page(11, (g, w, h) => {
      let y = headline(g, w, h, "01 · Le profil", "Qui tient la presse ?", "pink");
      D.wrap(g, P.tagline || "", 52 * U, y + 50 * U, w - 104 * U, { size: 25 * U, family: B.FONT.serif, lh: 1.2, maxLines: 4 });
      folio(g, w, h, "01", fullName(), true);
    });
    const profilRight = page(12, (g, w, h) => {
      const x = 52 * U; let y = h * 0.6;
      D.mono(g, "Parcours", x, y, { size: 15 * U });
      y += 24 * U;
      (P.timeline || []).slice(0, 3).forEach((t) => {
        g.fillStyle = "rgba(23,22,26,.25)"; g.fillRect(x, y, w - 2 * x, 1.5 * U);
        D.mono(g, t.period || "", x, y + 34 * U, { size: 13 * U, color: "soft" });
        D.wrap(g, t.title || "", x + 170 * U, y + 36 * U, w - x * 2 - 170 * U, { size: 26 * U, weight: 700, maxLines: 2, lh: 1.05 });
        y += 96 * U;
      });
      folio(g, w, h, "02", P.school || "", false);
    });

    // pop-ups du profil
    flats.push({
      spread: 1, page: "left", s: 0.52, v: -0.06, w: 0.66, h: 0.62, lean: 0.95, delay: 0, order: 0,
      canvas: cut(...flatRes(0.66, 0.62), (g, w, h) => {
        g.beginPath(); g.arc(w / 2, h / 2, w / 2 - 2, 0, Math.PI * 2); g.closePath();
        g.save(); g.clip(); D.paper(g, w, h, "#f6d6ea", 3);
        D.halftone(g, (k) => k.rect(0, 0, w, h), "pink", w / 34, w / 80, 0.5, w, h, (u, v) => 0.35 + v * 0.75);
        g.restore();
      })
    });
    const portraitFlat = {
      spread: 1, page: "left", s: 0.42, v: 0.1, w: 0.44, h: 0.56, lean: 1, delay: 0.12, order: 2,
      canvas: cut(...flatRes(0.44, 0.56), (g, w, h) => {
        D.paper(g, w, h, B.INK.paper, 5);
        D.poster(g, w * 0.06, w * 0.06, w * 0.88, h - w * 0.26, { seed: "portrait-" + (P.firstName || ""), category: "portrait", ink: "pink", label: "Ta photo ici" });
        D.mono(g, isSet(P.about?.portrait) ? (fullName() || "") : "Emplacement portrait", w * 0.06, h - w * 0.07, { size: Math.round(w * 0.045) });
      })
    };
    flats.push(portraitFlat);
    if (isSet(P.about?.portrait)) pending.push({ src: P.about.portrait, flat: portraitFlat, box: (w, h) => [w * 0.06, w * 0.06, w * 0.88, h - w * 0.26], gray: true });

    [["blue", -0.38, 0.86, 0.26, 0.02], ["orange", -0.22, 0.92, 0.2, 0.1], ["green", -0.06, 0.96, 0.15, 0.18]].forEach(([ink, v, wd, ht, delay], i) => {
      flats.push({
        spread: 1, page: "right", s: 0.5, v, w: wd, h: ht, lean: 1, delay, order: i,
        canvas: cut(...flatRes(wd, ht), (g, w, h) => {
          const r = C.utils.rng(40 + i);
          const path = (k) => {
            k.moveTo(0, h); k.lineTo(0, h * 0.55);
            for (let x = 0; x <= w; x += w / 6) k.quadraticCurveTo(x + w / 12, h * (0.05 + r() * 0.45), x + w / 6, h * (0.3 + r() * 0.35));
            k.lineTo(w, h); k.closePath();
          };
          g.save(); g.beginPath(); path(g); g.clip(); D.paper(g, w, h, B.INK.paper, 9 + i);
          D.halftone(g, (k) => k.rect(0, 0, w, h), ink, h / 9, h / 24, 0.6, w, h, (u, v) => 0.2 + v);
          g.restore();
          g.lineWidth = 2; g.strokeStyle = D.inkOf(ink); g.beginPath(); path(g); g.stroke();
        })
      });
    });
    flats.push({
      spread: 1, page: "right", s: 0.74, v: 0.08, w: 0.26, h: 0.46, lean: 1, delay: 0.25, order: 4,
      canvas: cut(...flatRes(0.26, 0.46), (g, w, h) => {
        g.fillStyle = B.INK.ink; g.fillRect(w * 0.45, h * 0.3, w * 0.1, h * 0.7);
        g.fillStyle = B.INK.paper; g.fillRect(0, 0, w, h * 0.36);
        g.fillStyle = B.INK.pink; g.fillRect(0, h * 0.3, w, h * 0.06);
        D.text(g, "BUT MMI", w / 2, h * 0.17, { size: w * 0.19, weight: 800, align: "center", stretch: "condensed" });
        D.mono(g, P.year || "1re année", w / 2, h * 0.27, { size: w * 0.07, align: "center" });
      })
    });

    /* =============== 02 · RÉALISATIONS ================================ */
    const worksLeft = page(21, (g, w, h) => {
      const y = headline(g, w, h, "02 · Le tirage", "Réalisations", "blue");
      D.mono(g, `${projects.length} feuille${projects.length > 1 ? "s" : ""} · cliquez une affiche`, 52 * U, y + 52 * U, { size: 14 * U, color: "soft" });
      folio(g, w, h, "03", "Le tirage", true);
    });
    const worksRight = page(22, (g, w, h) => {
      const x = 52 * U; let y = h * 0.62;
      D.mono(g, "Une encre par discipline", x, y, { size: 15 * U });
      y += 46 * U;
      Object.entries(C.categories).forEach(([k, c], i) => {
        const cx = x + (i % 2) * (w / 2 - x), cy = y + Math.floor(i / 2) * 46 * U;
        g.fillStyle = D.inkOf(c.ink); g.beginPath(); g.arc(cx + 9 * U, cy - 7 * U, 9 * U, 0, Math.PI * 2); g.fill();
        D.text(g, c.label, cx + 28 * U, cy, { size: 19 * U, weight: 600 });
      });
      folio(g, w, h, "04", "Réalisations", false);
    });

    const slots = [ // 4 par page : rang du fond (grand) + rang de devant (petit)
      ["left", 0.73, -0.24, 0.36, 0.46], ["left", 0.27, -0.24, 0.36, 0.46], ["left", 0.73, 0.13, 0.34, 0.34], ["left", 0.27, 0.13, 0.34, 0.34],
      ["right", 0.27, -0.24, 0.36, 0.46], ["right", 0.73, -0.24, 0.36, 0.46], ["right", 0.27, 0.13, 0.34, 0.34], ["right", 0.73, 0.13, 0.34, 0.34]
    ];
    projects.slice(0, B.MAX_CARDS).forEach((p, i) => {
      const [pg, s, v, wd, ht] = slots[i];
      const cat = C.categories[p.category] || {};
      const card = {
        spread: 2, page: pg, s, v, w: wd, h: ht, lean: 1, delay: 0.05 + i * 0.06, order: i, group: "cards",
        action: { type: "project", index: i }, project: p,
        plate: D.inkOf(cat.ink || "ink"),   // la plaque unique de l'affiche au repos (calage au survol)
        canvas: cut(...flatRes(wd, ht), (g, w, h) => {
          D.paper(g, w, h, B.INK.paper, 30 + i);
          D.poster(g, w * 0.06, w * 0.06, w * 0.88, h - w * 0.36, { seed: p.slug, category: p.category, ink: cat.ink, label: "Visuel à venir", number: pad(i + 1) });
          g.fillStyle = D.inkOf(cat.ink); g.beginPath(); g.arc(w * 0.09, h - w * 0.2, w * 0.025, 0, Math.PI * 2); g.fill();
          D.mono(g, `${cat.short || ""} · ${p.year || ""}`, w * 0.14, h - w * 0.185, { size: Math.round(w * 0.04) });
          D.wrap(g, p.title, w * 0.06, h - w * 0.1, w * 0.88, { size: Math.round(w * 0.062), weight: 700, maxLines: 1 });
          if (p.demo) { g.save(); g.translate(w * 0.8, h - w * 0.42); g.rotate(-0.2); g.strokeStyle = B.INK.pink; g.lineWidth = w * 0.008; g.strokeRect(-w * 0.12, -w * 0.045, w * 0.24, w * 0.09); D.mono(g, "Démo", 0, w * 0.02, { size: Math.round(w * 0.045), align: "center", color: "pink" }); g.restore(); }
        })
      };
      flats.push(card);
      if (p.cover && isSet(p.cover.src)) pending.push({ src: p.cover.src, flat: card, box: (w, h) => [w * 0.06, w * 0.06, w * 0.88, h - w * 0.36] });
    });

    /* =============== 03 · COMPÉTENCES ================================= */
    const skills = C.skills || [], levels = C.levels || [];
    const skillsLeft = page(31, (g, w, h) => {
      const y = headline(g, w, h, "03 · Le nuancier", "Compétences", "yellow");
      D.wrap(g, "Pas de pourcentages inventés : une densité d'encre, qui augmentera au fil des semestres.", 52 * U, y + 50 * U, w - 104 * U, { size: 23 * U, family: B.FONT.serif, lh: 1.2, maxLines: 3 });
      folio(g, w, h, "05", "Le nuancier", true);
    });
    const skillsRight = page(32, (g, w, h) => {
      const x = 52 * U; let y = h * 0.62;
      D.mono(g, "Densité d'encre", x, y, { size: 15 * U });
      y += 40 * U;
      levels.forEach((l, i) => {
        for (let d = 0; d < 4; d++) { g.beginPath(); g.arc(x + 10 * U + d * 26 * U, y - 7 * U, 9 * U, 0, Math.PI * 2); g.lineWidth = 2 * U; g.strokeStyle = B.INK.ink; g.stroke(); if (d <= i) { g.fillStyle = B.INK.ink; g.fill(); } }
        D.text(g, `${i + 1} · ${l}`, x + 120 * U, y, { size: 20 * U, weight: 600 });
        y += 40 * U;
      });
      D.mono(g, "Tournez la roue ou touchez une bande", x, y + 26 * U, { size: 13 * U, color: "soft" });
      folio(g, w, h, "06", "Compétences", false);
    });
    skills.slice(0, 6).forEach((sk, i) => {
      const avg = sk.items.reduce((a, b) => a + b.level, 0) / Math.max(1, sk.items.length);
      // les six bandes en éventail sur la page de gauche (la roue occupe la page de droite)
      const ht = 0.3 + (avg / 4) * 0.3, wd = 0.135;
      const pg = "left";
      const s = 0.88 - i * 0.152;
      flats.push({
        spread: 3, page: pg, s, v: -0.02 - (i % 2) * 0.12, w: wd, h: ht, lean: 1, delay: 0.05 + i * 0.07, order: i, group: "swatches",
        action: { type: "skill", index: i },
        canvas: cut(...flatRes(wd, ht), (g, w, h) => {
          D.paper(g, w, h, B.INK.paper, 50 + i);
          const col = sk.ink === "ink" ? B.INK.ink : B.INK[sk.ink];
          g.fillStyle = col; g.fillRect(0, 0, w, h * 0.72);
          const on = sk.ink === "ink" || sk.ink === "blue" ? "paper" : "ink";
          g.save(); g.translate(w * 0.2, h * 0.68); g.rotate(-Math.PI / 2);
          D.text(g, sk.name, 0, 0, { size: w * 0.15, weight: 800, color: on, stretch: "condensed" });
          g.restore();
          D.mono(g, pad(i + 1), w * 0.86, w * 0.16, { size: w * 0.09, align: "right", color: on });
          for (let d = 0; d < 4; d++) { g.beginPath(); g.arc(w * 0.16 + d * w * 0.22, h * 0.82, w * 0.07, 0, Math.PI * 2); g.lineWidth = w * 0.015; g.strokeStyle = B.INK.ink; g.stroke(); if (d < Math.round(avg)) { g.fillStyle = B.INK.ink; g.fill(); } }
          D.mono(g, `Niv. moy. ${avg.toFixed(1)}`, w * 0.08, h * 0.95, { size: w * 0.065 });
        })
      });
    });

    /* =============== 04 · MÉTHODE ===================================== */
    const steps = C.method || [];
    const methodLeft = page(41, (g, w, h) => {
      const y = headline(g, w, h, "04 · La méthode", "Comment je travaille", "green");
      D.wrap(g, "Cinq marches, comme cinq passes d'impression. Touchez-en une.", 52 * U, y + 50 * U, w - 104 * U, { size: 23 * U, family: B.FONT.serif, lh: 1.2, maxLines: 3 });
      folio(g, w, h, "07", "La méthode", true);
    });
    const methodRight = page(42, (g, w, h) => {
      const x = 52 * U; let y = h * 0.62;
      D.mono(g, "Tirez la languette :", x, y, { size: 15 * U }); D.mono(g, "les marches montent une à une", x, y + 26 * U, { size: 13 * U, color: "soft" });
      folio(g, w, h, "08", "Méthode", false);
    });
    const stepPos = [["left", 0.8], ["left", 0.38], ["right", 0.16], ["right", 0.52], ["right", 0.86]];
    const stepInks = ["blue", "pink", "orange", "yellow", "green"];
    steps.slice(0, 5).forEach((st, i) => {
      const [pg, s] = stepPos[i], ht = 0.2 + i * 0.09, wd = 0.3;
      flats.push({
        spread: 4, page: pg, s, v: -0.04, w: wd, h: ht, lean: 1, delay: 0.04 + i * 0.09, order: i, group: "steps",
        action: { type: "step", index: i },
        canvas: cut(...flatRes(wd, ht), (g, w, h) => {
          D.paper(g, w, h, B.INK.paper, 60 + i);
          g.fillStyle = D.inkOf(stepInks[i]); g.fillRect(0, 0, w, w * 0.06);
          D.halftone(g, (k) => k.rect(0, h * 0.55, w, h * 0.45), stepInks[i], w / 30, w / 85, 0.5, w, h, (u, v) => v * 1.2);
          D.misprint(g, pad(i + 1), w * 0.08, w * 0.42, w * 0.34, { under: stepInks[i] });
          D.wrap(g, st.title, w * 0.08, w * 0.6, w * 0.84, { size: w * 0.12, weight: 700, maxLines: 1 });
        })
      });
    });

    /* =============== 05 · CONTACT ===================================== */
    const email = P.contact?.email || "";
    const contactLeft = page(51, (g, w, h) => {
      const y = headline(g, w, h, "05 · Bon à tirer", "Bon à tirer ?", "orange");
      D.wrap(g, "Un stage, un projet, une question : il ne manque que votre signature.", 52 * U, y + 50 * U, w - 104 * U, { size: 23 * U, family: B.FONT.serif, lh: 1.2, maxLines: 3 });
      if (email) D.text(g, email, 52 * U, h - 90 * U, { size: 22 * U, weight: 700 });
      folio(g, w, h, "09", "Contact", true);
    });
    const contactRight = page(52, (g, w, h) => {
      D.mono(g, "La carte est dans la pochette", w / 2, h * 0.9, { size: 13 * U, color: "soft", align: "center" });

      folio(g, w, h, "10", "Fin", false);
    });
    flats.push({
      spread: 5, page: "left", s: 0.5, v: -0.1, w: 0.56, h: 0.56, lean: 0.96, delay: 0.05, order: 0,
      canvas: cut(...flatRes(0.56, 0.56), (g, w, h) => {
        const r = w / 2 - 2;
        g.beginPath(); g.arc(w / 2, h / 2, r, 0, Math.PI * 2); g.save(); g.clip();
        D.paper(g, w, h, "#ffd9c9", 7);
        D.halftone(g, (k) => k.rect(0, 0, w, h), "orange", w / 30, w / 75, 0.4, w, h, (u, v) => 0.3 + u * 0.7);
        g.restore();
        g.lineWidth = w * 0.012; g.strokeStyle = B.INK.ink; g.beginPath(); g.arc(w / 2, h / 2, r * 0.8, 0, Math.PI * 2); g.stroke();
        D.text(g, "BAT", w / 2, h * 0.58, { size: w * 0.3, weight: 800, align: "center", stretch: "condensed" });
        D.mono(g, "Bon à tirer", w / 2, h * 0.72, { size: w * 0.055, align: "center" });
      })
    });

    /* =============== Intercalaires =================================== */
    for (let k = 2; k <= 5; k++) {
      const ch = B.chapters[k];
      tabs.push({
        leafIndex: k - 1, chapter: k, z: -0.52 + (k - 2) * 0.27,
        canvas: cut(96, 216, (g, w, h) => {
          g.fillStyle = D.inkOf(ch.ink); g.fillRect(0, 0, w, h);
          const on = ch.ink === "blue" ? "paper" : "ink";
          g.save(); g.translate(w / 2, h / 2); g.rotate(-Math.PI / 2);
          D.text(g, ch.num, 0, w * 0.16, { size: w * 0.42, weight: 800, align: "center", color: on });
          g.restore();
        })
      });
    }

    return {
      faces: [
        { front: cover, back: profilLeft },
        { front: profilRight, back: worksLeft },
        { front: worksRight, back: skillsLeft },
        { front: skillsRight, back: methodLeft },
        { front: methodRight, back: contactLeft }
      ],
      base: contactRight,
      clothColor: "#24305e",
      flats, tabs, pending
    };
  }

  /* Avion en papier (géométrie construite à la main). */
  function paperPlane(THREE) {
    const v = [
      0, 0.004, -0.2,     -0.11, 0.03, 0.12,   0, 0.004, 0.12,     // aile gauche
      0, 0.004, -0.2,      0, 0.004, 0.12,    0.11, 0.03, 0.12,    // aile droite
      0, 0.004, -0.2,      0, -0.045, 0.12,   0, 0.004, 0.12       // quille
    ];
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0xf6f2ea, emissive: 0x4a443c, roughness: 0.9, side: THREE.DoubleSide, flatShading: true }));
    m.castShadow = true;
    m.position.y = 0.045;
    const holder = new THREE.Group(); holder.add(m);
    return holder;
  }

  /* Charge les vraies images (photo, couvertures) puis réimprime le carton. */
  function loadImages(pending, markDirty) {
    pending.forEach((job) => {
      const img = new Image();
      img.decoding = "async";
      img.onload = () => {
        const c = job.flat.canvas, g = c.getContext("2d");
        const [x, y, w, h] = job.box(c.width, c.height);
        const k = Math.max(w / img.width, h / img.height), iw = img.width * k, ih = img.height * k;
        g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
        if (job.gray) g.filter = "grayscale(1) contrast(1.1)";
        g.drawImage(img, x + (w - iw) / 2, y + (h - ih) / 2, iw, ih);
        g.restore();
        try { markDirty(c); } catch (e) { /* image locale ouverte en file:// : on garde l'affiche */ }
      };
      img.src = job.src;
    });
  }

  B.spreads = { build, paperPlane, loadImages };
})();
