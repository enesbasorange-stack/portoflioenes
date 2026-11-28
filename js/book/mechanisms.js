/* =====================================================================
   MECHANISMS — l'ingénierie papier devient l'interface.
   Des mécanismes de vrais livres animés, posés à plat sur les pages :
   • Profil       : un RABAT qu'on soulève (dessous : le parcours imprimé)
   • Compétences  : une ROUE (volvelle) qu'on tourne pour choisir une famille
   • Méthode      : une TIRETTE qu'on tire pour faire monter les marches
   • Contact      : une POCHETTE d'où l'on sort la carte « Bon à tirer »
   Chaque mécanisme suit sa page (y compris quand elle tourne) et reste
   synchronisé avec le panneau HTML (qui reste l'accès accessible).

   Repère local d'un mécanisme : origine sur la page au point (s, v),
   X vers la droite, Y = normale de la page, Z vers le lecteur.
   ===================================================================== */
(function () {
  const C = window.CALAGE;
  const B = (C.book = C.book || {});
  const D = () => B.draw;

  function create(world, book, cb) {
    const { THREE, renderer } = world;
    const tw = B.tween;
    const reduced = world.state.reduced;
    const RES = world.state.tier === "high" ? 1 : 0.6;
    const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const mechs = [];

    /* ---- utilitaires ------------------------------------------------- */
    function canvasTex(w, h, fn) {
      const c = D().canvas(Math.round(w * RES), Math.round(h * RES)), g = c.getContext("2d");
      g.scale(RES, RES); fn(g, w, h);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso;
      return t;
    }
    /* Plan couché sur la page (normale +Y), étendu de z0 à z1 et de x0 à x1. */
    function flatPlane(x0, x1, z0, z1) {
      const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0);
      g.rotateX(-Math.PI / 2);                       // (x, y) → (x, 0, -y)
      g.translate((x0 + x1) / 2, 0, (z0 + z1) / 2);
      return g;
    }
    const paperMat = (map, extra = {}) => new THREE.MeshStandardMaterial({ map, roughness: 0.9, ...extra });
    const versoMat = () => new THREE.MeshStandardMaterial({ color: "#efe8dc", roughness: 0.92, side: THREE.BackSide });
    function interactive(mesh, mech, part, label) {
      mesh.userData.flat = { action: { type: "mech", mech, part }, label };
      book.addInteractive(mesh);
    }
    /* Intersection du rayon pointeur avec le plan local d'un mécanisme → point local. */
    const plane = new THREE.Plane(), tmpV = new THREE.Vector3(), tmpN = new THREE.Vector3();
    function localHit(group, ray) {
      group.updateMatrixWorld();
      tmpN.set(0, 1, 0).transformDirection(group.matrixWorld);
      plane.setFromNormalAndCoplanarPoint(tmpN, tmpV.setFromMatrixPosition(group.matrixWorld));
      const p = ray.intersectPlane(plane, new THREE.Vector3());
      return p ? group.worldToLocal(p) : null;
    }
    function attach(mech, spread, page, s, v, lift = 0.003) {
      const group = new THREE.Group();
      book.addRider({ spread, page, s, v, obj: group, minOpen: 0.03, lift });
      mech.group = group;
      mechs.push(mech);
      return group;
    }
    const shadowed = (m) => { m.castShadow = true; m.receiveShadow = true; return m; };

    /* =================================================================
       1. RABAT — Profil, page de droite. Charnière en haut, on le soulève.
       ================================================================= */
    const flap = (() => {
      const W = 0.82, H = 0.44;
      const mech = { id: "flap", open: 0, openT: 0, hover: 0 };
      const group = attach(mech, 1, "right", 0.5, 0.155, 0.0035);
      const hinge = new THREE.Group(); group.add(hinge);
      const front = canvasTex(820, 440, (g, w, h) => {
        D().paper(g, w, h, "#f6efe3", 61);
        D().halftone(g, (k) => k.rect(w * 0.62, 0, w * 0.38, h), "pink", 9, 3.2, 0.6, w, h, (u, v) => 0.2 + u);
        D().mono(g, "Rabat · soulevez", 34, 50, { size: 15 });
        D().misprint(g, "Mon parcours", 34, 170, 92, { under: "pink", maxW: w * 0.62 });
        D().wrap(g, "D'où je viens, ce que j'apprends : c'est dessous.", 34, 240, w * 0.55, { size: 28, family: B.FONT.serif, lh: 1.15 });
        g.strokeStyle = B.INK.ink; g.lineWidth = 3; g.beginPath(); g.moveTo(w * 0.86, h * 0.78); g.lineTo(w * 0.86, h * 0.36); g.lineTo(w * 0.83, h * 0.42); g.moveTo(w * 0.86, h * 0.36); g.lineTo(w * 0.89, h * 0.42); g.stroke();
      });
      // verso imprimé : rabat levé, on le voit de dos et à l'envers → on le dessine retourné verticalement
      const back = canvasTex(820, 440, (g, w, h) => {
        g.translate(0, h); g.scale(1, -1);
        D().paper(g, w, h, "#f3eadb", 62);
        D().halftone(g, (k) => k.rect(0, 0, w, h * 0.45), "pink", 10, 3.6, 0.4, w, h, (u, v) => 1 - v * 2);
        D().mono(g, "Le parcours est juste en dessous", 34, h * 0.68, { size: 17 });
        D().text(g, "↓", w - 70, h * 0.86, { size: 60, weight: 800 });
      });
      const geo = flatPlane(-W / 2, W / 2, 0, H);
      const m1 = shadowed(new THREE.Mesh(geo, paperMat(front)));
      const m2 = shadowed(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: back, roughness: 0.92, side: THREE.BackSide })));
      m2.position.y = -0.0015;
      hinge.add(m1, m2);
      interactive(m1, mech, "flap", "Soulever le rabat");
      mech.update = (dt) => {
        const target = Math.max(mech.openT, mech.hover * 0.07);
        const moving = Math.abs(target - mech.open) > 0.0005;
        if (moving && !mech.tweening) mech.open += (target - mech.open) * Math.min(1, dt * 6);
        hinge.rotation.x = -mech.open * (Math.PI * 0.56); // ~100° : debout, sans toucher les collines
        return moving || !!mech.tweening;
      };
      mech.click = () => mech.set(mech.openT < 0.5);
      mech.set = (open) => {
        mech.openT = open ? 1 : 0;
        B.sound?.pop();
        if (reduced) { mech.open = mech.openT; return; }
        mech.tweening = true;
        tw.to(mech, { open: mech.openT }, { dur: open ? 0.9 : 0.6, ease: open ? "back" : "inOut", onComplete: () => (mech.tweening = false) });
        cb.onFlap && cb.onFlap(open);
      };
      return mech;
    })();

    /* =================================================================
       2. ROUE (volvelle) — Compétences, page de droite.
          Un disque imprimé tourne sous un cache percé d'une fenêtre.
       ================================================================= */
    const wheel = (() => {
      const skills = C.skills || [], n = Math.max(1, skills.length), R = 0.34, step = (Math.PI * 2) / n;
      const mech = { id: "wheel", angle: 0, index: 0, n };
      const group = attach(mech, 3, "right", 0.5, -0.2, 0.003);
      const S = 1024;
      const discTex = canvasTex(S, S, (g) => {
        const c = S / 2;
        g.beginPath(); g.arc(c, c, c - 2, 0, Math.PI * 2); g.clip();
        D().paper(g, S, S, "#f3ecdf", 71);
        skills.forEach((sk, i) => {
          const a = Math.PI / 2 + i * step; // secteur i centré sur l'angle a (bas du canvas = vers le lecteur)
          g.save();
          g.beginPath(); g.moveTo(c, c); g.arc(c, c, c - 2, a - step / 2, a + step / 2); g.closePath();
          g.fillStyle = D().inkOf(sk.ink); g.globalAlpha = 0.92; g.fill(); g.restore();
          g.save(); g.translate(c, c); g.rotate(a - Math.PI / 2);
          const on = sk.ink === "ink" || sk.ink === "blue" ? "paper" : "ink";
          D().text(g, sk.name, 0, c * 0.78, { size: 46, weight: 800, align: "center", color: on, stretch: "condensed" });
          const avg = sk.items.reduce((s, x) => s + x.level, 0) / Math.max(1, sk.items.length);
          for (let d = 0; d < 4; d++) { g.beginPath(); g.arc((d - 1.5) * 34, c * 0.86, 11, 0, Math.PI * 2); g.lineWidth = 3; g.strokeStyle = on === "paper" ? B.INK.paper : B.INK.ink; g.stroke(); if (d < Math.round(avg)) { g.fillStyle = g.strokeStyle; g.fill(); } }
          g.restore();
        });
        g.strokeStyle = "rgba(23,22,26,.35)"; g.lineWidth = 3;
        for (let i = 0; i < n; i++) { const a = Math.PI / 2 + (i + 0.5) * step; g.beginPath(); g.moveTo(c, c); g.lineTo(c + Math.cos(a) * c, c + Math.sin(a) * c); g.stroke(); }
      });
      const disc = shadowed(new THREE.Mesh(new THREE.CircleGeometry(R, 72).rotateX(-Math.PI / 2), paperMat(discTex)));
      const spin = new THREE.Group(); spin.add(disc); group.add(spin);
      // cache : disque de papier un peu plus grand, percé d'une fenêtre en secteur (vers le lecteur)
      const W0 = Math.PI / 2 - step * 0.42, W1 = Math.PI / 2 + step * 0.42;
      const maskTex = canvasTex(S, S, (g) => {
        const c = S / 2;
        D().paper(g, S, S, "#efe6d6", 72);
        g.fillStyle = "#000"; // opaque : sinon la découpe hérite de l'alpha du dernier dégradé
        g.globalCompositeOperation = "destination-in";
        g.beginPath(); g.arc(c, c, c - 2, 0, Math.PI * 2); g.fill();
        g.globalCompositeOperation = "destination-out";
        g.beginPath(); g.moveTo(c + Math.cos(W0) * c * 0.2, c + Math.sin(W0) * c * 0.2); g.arc(c, c, c * 0.93, W0, W1); g.arc(c, c, c * 0.2, W1, W0, true); g.closePath(); g.fill();
        g.globalCompositeOperation = "source-over";
        D().mono(g, "Le nuancier · tournez la roue", c, c * 0.42, { size: 26, align: "center" });
        D().misprint(g, "Compétences", c, c * 0.64, 70, { under: "yellow", align: "center", maxW: S * 0.62 });
        g.strokeStyle = B.INK.ink; g.lineWidth = 4;
        g.beginPath(); g.arc(c, c, c * 0.58, -Math.PI * 0.85, -Math.PI * 0.15); g.stroke(); // flèche de rotation
        g.beginPath(); g.moveTo(c + Math.cos(-Math.PI * 0.15) * c * 0.58, c + Math.sin(-Math.PI * 0.15) * c * 0.58);
        g.lineTo(c + Math.cos(-Math.PI * 0.2) * c * 0.65, c + Math.sin(-Math.PI * 0.2) * c * 0.65); g.stroke();
      });
      const mask = shadowed(new THREE.Mesh(new THREE.CircleGeometry(R * 1.07, 72).rotateX(-Math.PI / 2), paperMat(maskTex, { alphaTest: 0.5, alphaToCoverage: true })));
      mask.position.y = 0.0025;
      const rivet = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.006, 20), new THREE.MeshStandardMaterial({ color: "#b89b5e", metalness: 0.7, roughness: 0.35 })));
      rivet.position.y = 0.004;
      group.add(mask, rivet);
      interactive(disc, mech, "disc", "Tourner la roue");

      const idxOf = (ang) => ((Math.round(ang / step) % n) + n) % n;
      mech.update = () => {
        const moving = Math.abs(spin.rotation.y - mech.angle) > 1e-5;
        spin.rotation.y = mech.angle;
        return moving;
      };
      mech.setIndex = (i, quiet) => {
        // le plus court chemin vers le secteur i
        const cur = mech.angle, k = Math.round(cur / step), curIdx = ((k % n) + n) % n;
        let d = i - curIdx; if (d > n / 2) d -= n; if (d < -n / 2) d += n;
        const target = (k + d) * step;
        for (let c = 0; c < Math.max(1, Math.abs(d)); c++) B.sound?.tick(c * 0.06);
        mech.index = i;
        if (reduced) mech.angle = target;
        else tw.to(mech, { angle: target }, { dur: 0.7, ease: "back" });
        if (!quiet) cb.onSkill && cb.onSkill(i);
      };
      mech.dragStart = (ray) => { const p = localHit(group, ray); mech.last = p ? Math.atan2(p.z, p.x) : null; tw.kill(mech); };
      mech.dragMove = (ray) => {
        const p = localHit(group, ray); if (!p || mech.last == null) return;
        const a = Math.atan2(p.z, p.x); let d = a - mech.last;
        if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2;
        mech.angle -= d; mech.last = a;
      };
      mech.dragEnd = () => mech.setIndex(idxOf(mech.angle));
      mech.click = () => mech.setIndex((mech.index + 1) % n);
      return mech;
    })();

    /* =================================================================
       3. TIRETTE — Méthode, page de droite. On tire la languette vers soi,
          les marches se lèvent une à une.
       ================================================================= */
    const tirette = (() => {
      const steps = book.flats.filter((f) => f.group === "steps");
      const n = Math.max(1, steps.length), RANGE = 0.24;
      const mech = { id: "tirette", q: 1 / n, qT: 1 / n };
      const group = attach(mech, 4, "right", 0.5, 0.2, 0.0035);
      const stripTex = canvasTex(140, 400, (g, w, h) => {
        D().paper(g, w, h, "#f2ead9", 81);
        for (let i = 1; i <= n; i++) { const y = h - (i / n) * h * 0.9; g.fillStyle = B.INK.ink; g.fillRect(w * 0.2, y, w * 0.6, 3); D().mono(g, String(i).padStart(2, "0"), w / 2, y - 10, { size: 18, align: "center" }); }
      });
      const strip = shadowed(new THREE.Mesh(flatPlane(-0.06, 0.06, 0, 1), paperMat(stripTex)));
      const tabTex = canvasTex(300, 180, (g, w, h) => {
        g.fillStyle = B.INK.green; g.beginPath(); g.roundRect ? g.roundRect(0, 0, w, h, 26) : g.rect(0, 0, w, h); g.fill();
        D().text(g, "TIREZ", w / 2, h * 0.52, { size: 54, weight: 800, align: "center", stretch: "condensed" });
        g.strokeStyle = B.INK.ink; g.lineWidth = 5; g.beginPath(); g.moveTo(w / 2, h * 0.64); g.lineTo(w / 2, h * 0.88); g.lineTo(w / 2 - 16, h * 0.75); g.moveTo(w / 2, h * 0.88); g.lineTo(w / 2 + 16, h * 0.75); g.stroke();
      });
      const tab = shadowed(new THREE.Mesh(flatPlane(-0.1, 0.1, 0, 0.12), paperMat(tabTex, { transparent: true })));
      tab.position.y = 0.0008;
      // fourreau : bande collée sous laquelle la languette coulisse
      const sleeveTex = canvasTex(360, 90, (g, w, h) => {
        D().paper(g, w, h, "#e9dfcb", 82);
        D().mono(g, "La méthode", w / 2, h * 0.62, { size: 24, align: "center" });
      });
      const sleeve = shadowed(new THREE.Mesh(flatPlane(-0.13, 0.13, -0.065, 0), paperMat(sleeveTex)));
      sleeve.position.y = 0.0016;
      group.add(strip, tab, sleeve);
      interactive(tab, mech, "tab", "Tirer la languette");
      interactive(strip, mech, "tab", "Tirer la languette");

      function apply() {
        const d = mech.q * RANGE, L = 0.06 + d;     // longueur visible hors du fourreau
        strip.scale.z = L; tab.position.z = L;
        const shown = Math.round(mech.q * n);
        steps.forEach((f, i) => (f.showT = i < shown ? 1 : 0));
      }
      apply();
      mech.update = () => { const moving = Math.abs(mech.q - mech.last) > 1e-5; mech.last = mech.q; apply(); return moving; };
      mech.setStep = (i, quiet) => {
        const q = Math.min(1, (i + 1) / n);
        if (reduced) mech.q = q; else tw.to(mech, { q }, { dur: 0.6, ease: "out" });
        if (!quiet) cb.onStep && cb.onStep(i);
      };
      mech.dragStart = (ray) => { const p = localHit(group, ray); mech.grab = p ? p.z - (0.06 + mech.q * RANGE) : 0; tw.kill(mech); B.sound?.slide(); };
      mech.dragMove = (ray) => {
        const p = localHit(group, ray); if (!p) return;
        const before = Math.round(mech.q * n);
        mech.q = Math.min(1, Math.max(1 / n, (p.z - mech.grab - 0.06) / RANGE));
        if (Math.round(mech.q * n) !== before) B.sound?.pop();
      };
      mech.dragEnd = () => mech.setStep(Math.max(0, Math.round(mech.q * n) - 1));
      mech.click = () => mech.setStep(Math.round(mech.q * n) % n);
      return mech;
    })();

    /* =================================================================
       4. POCHETTE — Contact, page de droite. On en sort la carte.
       ================================================================= */
    const pocket = (() => {
      const mech = { id: "pocket", out: 0, outT: 0 };
      const group = attach(mech, 5, "right", 0.5, 0.06, 0.0035);
      const cardTex = canvasTex(500, 360, (g, w, h) => {
        D().paper(g, w, h, "#fbf6ec", 91);
        g.fillStyle = B.INK.orange; g.fillRect(0, 0, w, 14);
        D().mono(g, "Bon à tirer · N° 001", 28, 60, { size: 16 });
        D().misprint(g, "Votre message", 28, 150, 64, { under: "orange", maxW: w - 56 });
        ["Nom", "E-mail", "Message"].forEach((l, i) => { D().mono(g, l, 28, 205 + i * 46, { size: 13, color: "soft" }); g.fillStyle = "rgba(23,22,26,.4)"; g.fillRect(140, 210 + i * 46, w - 170, 2); });
      });
      const card = new THREE.Group(); group.add(card);
      // origine de la carte en son centre : elle pivote sur elle-même une fois sortie (jamais dans la poche)
      const CH = 0.34;
      const cardMesh = shadowed(new THREE.Mesh(flatPlane(-0.25, 0.25, -CH / 2, CH / 2), paperMat(cardTex)));
      card.add(cardMesh);
      const pocketTex = canvasTex(620, 360, (g, w, h) => {
        // forme de pochette : rectangle avec une encoche en V en haut (pour saisir la carte)
        g.beginPath(); g.moveTo(0, 0); g.lineTo(w * 0.38, 0); g.lineTo(w * 0.5, h * 0.16); g.lineTo(w * 0.62, 0); g.lineTo(w, 0); g.lineTo(w, h); g.lineTo(0, h); g.closePath(); g.save(); g.clip();
        D().paper(g, w, h, "#e7dcc6", 92);
        D().halftone(g, (k) => k.rect(0, h * 0.55, w, h * 0.45), "orange", 10, 3.6, 0.5, w, h, (u, v) => v);
        g.restore();
        g.setLineDash([10, 8]); g.strokeStyle = "rgba(23,22,26,.45)"; g.lineWidth = 2; g.strokeRect(12, 30, w - 24, h - 42); g.setLineDash([]);
        D().text(g, "Écrivez-moi", w / 2, h * 0.5, { size: 64, weight: 800, align: "center", stretch: "condensed" });
        D().mono(g, "tirez la carte", w / 2, h * 0.66, { size: 18, align: "center" });
      });
      const pocketMesh = shadowed(new THREE.Mesh(flatPlane(-0.31, 0.31, 0.1, 0.46), paperMat(pocketTex, { alphaTest: 0.5, alphaToCoverage: true })));
      pocketMesh.position.y = 0.004;
      group.add(pocketMesh);
      interactive(cardMesh, mech, "card", "Sortir la carte");
      interactive(pocketMesh, mech, "card", "Sortir la carte");
      /* La sortie, en trois temps (o : 0 rangée → 1 présentée).
         La poche est une feuille collée sur trois côtés, ouverte en haut (encoche
         en V, côté dos du livre, z = 0,1). La carte est glissée DESSOUS (y = 0,0026,
         la face de la poche est à 0,004).
         1. Glissement (0 → 0,55) : à plat, entre la page et la poche, la carte sort
            par l'ouverture (−z) jusqu'à se dégager entièrement (bord bas < 0,1).
         2. Dégagement (0,55 → 1) : libre, elle monte AVANT de pivoter (le point le plus
            bas reste toujours au-dessus de la poche : voir lowest()), revient
            au-dessus de la poche et se dresse face au lecteur.
         3. Présentation : un léger balancement qui s'éteint en quelques secondes. */
      const Z0 = 0.285, DIST = 0.375, ZP = 0.27, YP = 0.215, TH = 1.2, Y0 = 0.0026;
      const E = B.tween.ease;
      const smooth = (u) => u * u * (3 - 2 * u);
      function pose(o) {
        const a = Math.min(1, o / 0.55);
        let z = Z0 - DIST * E.inOut(a), y = Y0, th = 0;
        if (o > 0.55) {
          const u = (o - 0.55) / 0.45;
          y = Y0 + (YP - Y0) * (1 - Math.pow(1 - u, 3));   // monter d'abord…
          th = TH * smooth(u);                             // …pivoter ensuite
          z = (Z0 - DIST) + (ZP - (Z0 - DIST)) * E.inOut(u);
        }
        return { y, z, th };
      }
      mech.lowest = (o) => { const p = pose(o); return p.y - (CH / 2) * Math.sin(p.th); }; // (recette)
      mech.pose = pose;
      let present = 0;
      mech.update = (dt) => {
        const moving = !!mech.tweening;
        const p = pose(mech.out);
        let bob = 0, sway = 0;
        if (mech.out > 0.999 && !reduced && present < 5) {
          present += dt;
          const k = Math.max(0, 1 - present / 5);
          bob = Math.sin(present * 2.2) * 0.006 * k; sway = Math.sin(present * 1.4) * 0.035 * k;
        }
        card.position.set(0, p.y + bob, p.z);
        card.rotation.set(p.th, 0, sway);
        return moving || (mech.out > 0.999 && present < 5 && !reduced);
      };
      mech.update(0);
      mech.click = () => {
        const out = mech.outT < 0.5;
        mech.outT = out ? 1 : 0; present = 0;
        B.sound?.slide();
        if (reduced) mech.out = mech.outT;
        else {
          mech.tweening = true;
          tw.to(mech, { out: mech.outT }, { dur: out ? 1.7 : 1.3, ease: "inOut", onComplete: () => { mech.tweening = false; if (out) B.sound?.pop?.(); } });
        }
        if (out) cb.onPocket && cb.onPocket();
      };
      return mech;
    })();

    return {
      flap, wheel, tirette, pocket,
      update(dt) { let moved = false; mechs.forEach((m) => { if (m.update && m.update(dt)) moved = true; }); return moved; },
      hover(m, on) { if (m && "hover" in m) m.hover = on ? 1 : 0; }
    };
  }

  B.mechanisms = { create };
})();
