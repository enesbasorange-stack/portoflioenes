/* =====================================================================
   LE PAYS PLIÉ — le monde qui entoure le livre (voir docs/MONDE.md).
   Le pop-up déborde du livre : collines, arbres et touffes d'herbe en
   carton prédécoupé se dressent sur la table, imprimés à l'encre du
   chapitre (+ noir) ; chaque pompon a sa maison (encrier, maisonnette,
   haie, télescope, champignon, boîte aux lettres) à sa propre encre.
   • Le monde se réimprime : quand l'encre d'un nouveau chapitre traverse
     la table, chaque carton se replie et se relève dans la nouvelle encre.
   • Le souffle de la page : une page qui tourne pousse de l'air ; l'herbe
     se couche en vague, les arbres oscillent (ressorts), le papillon dérive.
   • Le papillon de papier : il se pose sur le titre, une maison, un coin de
     page ; il s'envole quand le curseur approche.
   Tout est dessiné au canvas (aucune image chargée), en MeshBasic (pas
   d'éclairage à calculer) ; l'herbe est une seule instance.
   ===================================================================== */
(function () {
  const C = window.CALAGE;
  const B = (C.book = C.book || {});
  const PAPER = "#f3ecdf";

  /* ---------- Dessin des cartons (blanc = encre, gris = trame, noir = trait) */
  function cut(THREE, w, h, draw) {
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    const g = c.getContext("2d"); g.lineCap = g.lineJoin = "round";
    draw(g, w, h);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    return t;
  }
  /* Trame demi-ton dans le chemin courant (lumière venant de la gauche). */
  function halftone(g, w, h, step, power, color = "rgba(23,22,26,.55)") {
    g.save(); g.clip(); g.fillStyle = color;
    for (let y = step / 2; y < h; y += step) for (let x = ((y / step) % 2) * step / 2; x < w; x += step) {
      const r = step * 0.5 * Math.pow(Math.min(1, Math.max(0, x / w)), power);
      if (r > 0.6) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
    }
    g.restore();
  }
  const ink = "#17161a";
  const DRAW = {
    round(g, w, h) {
      g.fillStyle = ink; g.fillRect(w * 0.47, h * 0.45, w * 0.06, h * 0.55);
      g.beginPath(); g.arc(w / 2, h * 0.34, w * 0.42, 0, 7); g.fillStyle = "#fff"; g.fill();
      halftone(g, w, h, 14, 2.2); g.beginPath(); g.arc(w / 2, h * 0.34, w * 0.42, 0, 7); g.lineWidth = 5; g.strokeStyle = ink; g.stroke();
      g.lineWidth = 4; g.beginPath(); g.arc(w * 0.42, h * 0.3, w * 0.18, Math.PI * 1.1, Math.PI * 1.6); g.stroke();
    },
    cypress(g, w, h) {
      g.fillStyle = ink; g.fillRect(w * 0.47, h * 0.82, w * 0.06, h * 0.18);
      g.beginPath(); g.ellipse(w / 2, h * 0.44, w * 0.34, h * 0.42, 0, 0, 7); g.fillStyle = "#fff"; g.fill();
      halftone(g, w, h, 12, 1.8); g.beginPath(); g.ellipse(w / 2, h * 0.44, w * 0.34, h * 0.42, 0, 0, 7); g.lineWidth = 5; g.strokeStyle = ink; g.stroke();
      g.lineWidth = 3; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(w * 0.5, h * (0.22 + i * 0.16), w * 0.16, 0.3, Math.PI - 0.3); g.stroke(); }
    },
    fir(g, w, h) {
      g.fillStyle = ink; g.fillRect(w * 0.46, h * 0.84, w * 0.08, h * 0.16);
      const tri = (y0, y1, s) => { g.beginPath(); g.moveTo(w / 2, h * y0); g.lineTo(w * (0.5 + s), h * y1); g.lineTo(w * (0.5 - s), h * y1); g.closePath(); };
      [[0.02, 0.42, 0.28], [0.22, 0.64, 0.38], [0.42, 0.86, 0.47]].forEach(([a, b, s]) => {
        tri(a, b, s); g.fillStyle = "#fff"; g.fill(); halftone(g, w, h, 12, 2); tri(a, b, s); g.lineWidth = 5; g.strokeStyle = ink; g.stroke();
      });
    },
    hills(g, w, h) {
      g.beginPath(); g.moveTo(0, h);
      for (let x = 0; x <= w; x += 8) g.lineTo(x, h * (0.45 - 0.22 * Math.sin(x / w * 7.2) - 0.12 * Math.sin(x / w * 17 + 1.3)));
      g.lineTo(w, h); g.closePath(); g.fillStyle = "#fff"; g.fill();
      halftone(g, w, h, 16, 0.8, "rgba(23,22,26,.25)");
    },
    tuft(g, w, h) {
      g.lineWidth = 7; g.strokeStyle = ink; g.fillStyle = "#fff";
      [[0.5, 0.04, 0], [0.3, 0.2, -0.28], [0.7, 0.16, 0.3], [0.18, 0.45, -0.45], [0.82, 0.4, 0.45]].forEach(([x, y, k]) => {
        g.beginPath(); g.moveTo(w * (x - 0.08), h); g.quadraticCurveTo(w * (x + k * 0.2), h * 0.6, w * (x + k * 0.35), h * y);
        g.quadraticCurveTo(w * (x + k * 0.1), h * 0.62, w * (x + 0.08), h); g.closePath(); g.fill(); g.stroke();
      });
    },
    // maisonnette de Bulle (façade) et son pignon
    house(g, w, h) {
      g.beginPath(); g.moveTo(w * 0.08, h); g.lineTo(w * 0.08, h * 0.42); g.lineTo(w * 0.5, h * 0.06); g.lineTo(w * 0.92, h * 0.42); g.lineTo(w * 0.92, h); g.closePath();
      g.fillStyle = "#fff"; g.fill(); halftone(g, w, h, 12, 2.4); g.lineWidth = 6; g.strokeStyle = ink;
      g.beginPath(); g.moveTo(w * 0.08, h); g.lineTo(w * 0.08, h * 0.42); g.lineTo(w * 0.5, h * 0.06); g.lineTo(w * 0.92, h * 0.42); g.lineTo(w * 0.92, h); g.stroke();
      g.fillStyle = ink; g.beginPath(); g.roundRect ? g.roundRect(w * 0.4, h * 0.64, w * 0.2, h * 0.36, [w * 0.1, w * 0.1, 0, 0]) : g.rect(w * 0.4, h * 0.64, w * 0.2, h * 0.36); g.fill();
      g.fillStyle = "#ffe9a8"; g.beginPath(); g.arc(w * 0.5, h * 0.42, w * 0.1, 0, 7); g.fill(); g.lineWidth = 5; g.stroke();
      g.beginPath(); g.moveTo(w * 0.4, h * 0.42); g.lineTo(w * 0.6, h * 0.42); g.moveTo(w * 0.5, h * 0.32); g.lineTo(w * 0.5, h * 0.52); g.stroke();
    },
    hedge(g, w, h) {
      g.beginPath();
      [[0.24, 0.62, 0.22], [0.5, 0.46, 0.28], [0.76, 0.62, 0.22], [0.36, 0.78, 0.24], [0.64, 0.78, 0.24]].forEach(([x, y, r]) => { g.moveTo(w * (x + r), h * y); g.arc(w * x, h * y, w * r, 0, 7); });
      g.fillStyle = "#fff"; g.fill(); halftone(g, w, h, 11, 1.6);
      g.lineWidth = 5; g.strokeStyle = ink;
      [[0.24, 0.62, 0.22], [0.5, 0.46, 0.28], [0.76, 0.62, 0.22]].forEach(([x, y, r]) => { g.beginPath(); g.arc(w * x, h * y, w * r, Math.PI * 1.05, Math.PI * 1.95); g.stroke(); });
    },
    wing(g, w, h) {
      g.beginPath(); g.moveTo(0, h * 0.5); g.bezierCurveTo(w * 0.3, -h * 0.1, w * 1.05, h * 0.05, w * 0.85, h * 0.42); g.bezierCurveTo(w * 1.0, h * 0.7, w * 0.5, h * 1.05, 0, h * 0.55); g.closePath();
      g.fillStyle = "#fff"; g.fill(); g.lineWidth = 5; g.strokeStyle = ink; g.stroke();
      g.fillStyle = ink; g.beginPath(); g.arc(w * 0.62, h * 0.3, w * 0.07, 0, 7); g.fill(); g.beginPath(); g.arc(w * 0.45, h * 0.7, w * 0.05, 0, 7); g.fill();
    },
    quill(g, w, h) {
      g.beginPath(); g.moveTo(w * 0.5, h); g.bezierCurveTo(w * 0.1, h * 0.6, w * 0.2, h * 0.15, w * 0.62, 0); g.bezierCurveTo(w * 0.8, h * 0.3, w * 0.7, h * 0.7, w * 0.5, h); g.closePath();
      g.fillStyle = "#fff"; g.fill(); g.lineWidth = 5; g.strokeStyle = ink; g.stroke();
      g.beginPath(); g.moveTo(w * 0.5, h); g.lineTo(w * 0.56, h * 0.12); g.stroke();
    },
    flag(g, w, h) { g.fillStyle = "#fff"; g.fillRect(0, 0, w, h); g.lineWidth = 6; g.strokeStyle = ink; g.strokeRect(3, 3, w - 6, h - 6); }
  };

  function create(world, U) {
    const { THREE, scene, state } = world;
    const tw = B.tween, reduced = state.reduced, high = state.tier === "high";
    const tex = {};
    const T = (name, w, h) => tex[name] || (tex[name] = cut(THREE, w, h, DRAW[name]));
    const paper = new THREE.Color(PAPER);
    const tinted = [];   // cartons à l'encre du chapitre : { pivot, mat, tint, x, z }
    const springs = [];  // tout ce qui oscille au souffle : { pivot, a, v, base }
    const ease = B.tween.ease;

    function tintOf(hex, t, out = new THREE.Color()) {
      out.set(hex);
      if (t > 0) out.lerp(paper, t); else out.multiplyScalar(1 + t);
      return out;
    }
    const contactTex = (() => { const c = document.createElement("canvas"); c.width = 64; c.height = 32; const g = c.getContext("2d"); const r = g.createRadialGradient(32, 16, 1, 32, 16, 30); r.addColorStop(0, "rgba(0,0,0,.5)"); r.addColorStop(1, "rgba(0,0,0,0)"); g.setTransform(1, 0, 0, 0.5, 0, 8); g.fillStyle = r; g.fillRect(0, -16, 64, 64); return new THREE.CanvasTexture(c); })();
    const contactMat = new THREE.MeshBasicMaterial({ map: contactTex, transparent: true, depthWrite: false, opacity: 0.55 });
    const contactGeo = new THREE.PlaneGeometry(1, 0.5).rotateX(-Math.PI / 2);
    function contact(x, z, w) { const m = new THREE.Mesh(contactGeo, contactMat); m.position.set(x, 0.002, z); m.scale.setScalar(w); m.renderOrder = 1; scene.add(m); return m; }

    /* Un carton debout : pivot à sa base (il se replie vers l'arrière). */
    function flat(name, tw0, th0, { x, z, w, h, yaw = 0, tint = 0, fixed = null, shadow = true, sway = 1 }) {
      const geo = new THREE.PlaneGeometry(w, h); geo.translate(0, h / 2, 0);
      const mat = new THREE.MeshBasicMaterial({ map: T(name, tw0, th0), alphaTest: 0.5, side: THREE.DoubleSide, color: fixed ? new THREE.Color(fixed) : new THREE.Color(PAPER) });
      const mesh = new THREE.Mesh(geo, mat);
      const pivot = new THREE.Group(); pivot.position.set(x, 0, z); pivot.rotation.y = yaw; pivot.add(mesh);
      scene.add(pivot);
      if (shadow) contact(x, z + 0.02, w * 0.9);
      if (!fixed) tinted.push({ pivot, mat, tint, x, z });
      if (sway) springs.push({ pivot, a: 0, v: 0, k: sway * (0.7 + Math.random() * 0.6), x, z });
      return { pivot, mesh, mat };
    }

    /* ---- Lisière : deux rangs de collines au fond (le haut du cadre) ---------- */
    flat("hills", 1024, 256, { x: 0, z: -3.6, w: 9, h: 1.6, tint: 0.42, shadow: false, sway: 0 });
    flat("hills", 1024, 256, { x: 0.8, z: -2.95, w: 8, h: 1.05, tint: 0.2, shadow: false, sway: 0 }).mesh.scale.x = -1;

    /* ---- Arbres de carton (second plan, de part et d'autre du titre) ---------- */
    const TREES = [
      ["round", -1.25, -1.2, 0.6, 0.05], ["cypress", -2.15, -2.0, 0.86, 0.18], ["fir", -0.85, -2.45, 0.7, 0.26], ["round", -2.2, -0.75, 0.74, 0.12],
      ["fir", 1.08, -1.65, 0.6, 0.05], ["round", 2.0, -2.1, 0.82, 0.18], ["cypress", 0.55, -2.7, 0.8, 0.28], ["fir", 1.95, -0.8, 0.7, 0.12],
      ["round", -0.2, -2.95, 0.66, 0.34], ["cypress", -1.9, -2.8, 0.7, 0.3]
    ];
    TREES.forEach(([kind, x, z, h, t]) => flat(kind, 256, kind === "round" ? 384 : 512, { x, z, w: h * (kind === "round" ? 0.66 : 0.5), h, yaw: -x * 0.12, tint: t }));

    /* ---- Les maisons des pompons (chacune à l'encre de son pompon) ---------- */
    const HOMES = B.pompons.HOMES, INKS = B.pompons.INKS;
    const toon = (hex, t = 0) => new THREE.MeshToonMaterial({ color: tintOf(hex, t) });
    const homes = [];
    const PROP = [[-0.2, -0.04], [0.02, -0.26], [0, -0.24], [0.2, -0.1], [0.22, -0.06], [0.2, 0.04]];
    const at = (i) => { const h = HOMES[i], o = PROP[i], s = Math.sign(h[0]); return { x: h[0] + s * Math.abs(o[0]) + (o[0] === 0.02 ? 0 : 0), z: h[1] + o[1] }; };
    // 0 · Plomb : l'encrier, sa plume
    {
      const p = at(0), g = new THREE.Group();
      const prof = [[0, 0], [0.11, 0], [0.12, 0.02], [0.12, 0.09], [0.1, 0.12], [0.045, 0.13], [0.04, 0.17], [0.055, 0.18], [0.055, 0.2], [0, 0.2]].map(([a, b]) => new THREE.Vector2(a, b));
      const glass = new THREE.Mesh(new THREE.LatheGeometry(prof, 28), toon("#2a2836"));
      const label = new THREE.Mesh(new THREE.CylinderGeometry(0.121, 0.121, 0.04, 28, 1, true), toon("#f3ecdf"));
      label.position.y = 0.055;
      glass.castShadow = true; g.add(glass, label);
      g.position.set(p.x, 0, p.z); scene.add(g); contact(p.x, p.z, 0.4);
      const q = flat("quill", 128, 256, { x: p.x + 0.02, z: p.z - 0.01, w: 0.13, h: 0.3, fixed: "#f3ecdf", shadow: false, sway: 1.4 });
      q.pivot.position.y = 0.17; q.pivot.rotation.z = -0.35;
      homes.push(g);
    }
    // 1 · Bulle : la maisonnette (façade + pignon, pliés en équerre)
    {
      const p = at(1), hex = tintOf(INKS[1], 0.45).getStyle();
      const f = flat("house", 256, 300, { x: p.x, z: p.z, w: 0.36, h: 0.42, fixed: hex, yaw: 0.35, sway: 0.4 });
      const side = flat("hedge", 256, 200, { x: p.x - 0.22, z: p.z - 0.12, w: 0.3, h: 0.2, fixed: tintOf(INKS[4], 0.35).getStyle(), yaw: 1.2, sway: 0.8 });
      homes.push(f.pivot, side.pivot);
    }
    // 2 · Brume : la haie-nuage (deux cartons croisés)
    {
      const p = at(2), hex = tintOf(INKS[2], 0.5).getStyle();
      homes.push(flat("hedge", 256, 200, { x: p.x, z: p.z, w: 0.5, h: 0.34, fixed: hex, yaw: 0.2, sway: 0.7 }).pivot);
      homes.push(flat("hedge", 256, 200, { x: p.x + 0.04, z: p.z - 0.02, w: 0.42, h: 0.3, fixed: hex, yaw: 0.2 + Math.PI / 2, shadow: false, sway: 0.7 }).pivot);
    }
    // 3 · Zeste : le télescope sur son trépied
    {
      const p = at(3), g = new THREE.Group();
      const brass = toon("#c9a24a"), band = toon(INKS[3], 0.1);
      const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.36, 18), brass);
      tube.rotation.z = 1.05; tube.rotation.y = -0.6; tube.position.y = 0.3; tube.castShadow = true;
      const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.05, 18), band); ring.position.y = -0.08; tube.add(ring);
      g.add(tube);
      for (let k = 0; k < 3; k++) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.32, 6), toon("#2a2836"));
        const a = k * 2.09; leg.position.set(Math.cos(a) * 0.06, 0.15, Math.sin(a) * 0.06); leg.rotation.set(Math.sin(a) * 0.38, 0, -Math.cos(a) * 0.38);
        g.add(leg);
      }
      g.position.set(p.x, 0, p.z); scene.add(g); contact(p.x, p.z, 0.36);
      homes.push(g);
    }
    // 4 · Mousse : le champignon
    {
      const p = at(4), g = new THREE.Group();
      const dots = cut(THREE, 256, 128, (gg, w, h) => { gg.fillStyle = "#fff"; gg.fillRect(0, 0, w, h); gg.fillStyle = tintOf(INKS[4], -0.2).getStyle(); gg.fillRect(0, 0, w, h); gg.fillStyle = "#f3ecdf"; [[30, 40, 14], [90, 70, 18], [160, 35, 12], [210, 80, 16], [130, 100, 10]].forEach(([x, y, r]) => { gg.beginPath(); gg.arc(x, y, r, 0, 7); gg.fill(); }); });
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.2, 26, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshToonMaterial({ map: dots }));
      cap.scale.y = 0.62; cap.position.y = 0.2; cap.castShadow = true;
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.22, 16), toon("#f3ecdf"));
      stem.position.y = 0.11;
      g.add(cap, stem); g.position.set(p.x, 0, p.z); scene.add(g); contact(p.x, p.z, 0.5);
      homes.push(g);
    }
    // 5 · Braise : la boîte aux lettres (le contact)
    {
      const p = at(5), g = new THREE.Group();
      const body = toon(INKS[5], 0.15);
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.11, 0.2), body); box.position.y = 0.3; box.castShadow = true;
      const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.2, 18, 1, false, 0, Math.PI), body); roof.rotation.z = Math.PI / 2; roof.rotation.y = Math.PI / 2; roof.position.y = 0.355;
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.25, 0.035), toon("#2a2836")); post.position.y = 0.125;
      const slot = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.012, 0.005), toon("#17161a")); slot.position.set(0, 0.32, 0.101);
      g.add(box, roof, post, slot);
      g.position.set(p.x, 0, p.z); g.rotation.y = -0.25; g.scale.setScalar(0.85); scene.add(g); contact(p.x, p.z, 0.32);
      const fl = flat("flag", 64, 48, { x: p.x + 0.09, z: p.z, w: 0.07, h: 0.05, fixed: "#ff48b0", shadow: false, sway: 1.6 });
      fl.pivot.position.y = 0.33;
      homes.push(g);
    }

    /* ---- L'herbe : touffes de carton, une seule instance --------------------- */
    const GRASS = high ? 90 : 50;
    const grassU = {
      uTime: { value: 0 }, uMap: { value: T("tuft", 192, 128) }, uColA: { value: new THREE.Color("#141216") }, uColB: { value: new THREE.Color("#141216") },
      uSweep: U.uSweep, uOrigin: U.uOrigin, uGustT: { value: 99 }, uGustO: { value: new THREE.Vector2() }, uGustA: { value: 0 }
    };
    const grassMat = new THREE.ShaderMaterial({
      uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {}]),
      fog: true, side: THREE.DoubleSide,
      vertexShader: /* glsl */ `
        uniform float uTime, uGustT, uGustA; uniform vec2 uGustO;
        varying vec2 vUv; varying vec2 vW;
        #include <fog_pars_vertex>
        void main() {
          vUv = uv;
          vec4 base = modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
          vec3 p = position;
          float hgt = uv.y * uv.y;
          float d = length(base.xz - uGustO);
          // la vague d'air : elle part de la page et traverse la table à ~3 u/s
          float wave = exp(-pow(d - uGustT * 3.0, 2.0) * 3.0) * uGustA;
          float idle = sin(uTime * 1.3 + base.x * 3.0 + base.z * 2.0) * 0.06;
          p.x += (idle + wave * 0.9) * hgt * 0.4;
          p.y -= wave * hgt * 0.06;
          vec4 w = modelMatrix * instanceMatrix * vec4(p, 1.0);
          vW = w.xz;
          vec4 mvPosition = viewMatrix * w;
          gl_Position = projectionMatrix * mvPosition;
          #include <fog_vertex>
        }`,
      fragmentShader: /* glsl */ `
        uniform sampler2D uMap; uniform vec3 uColA, uColB; uniform float uSweep; uniform vec2 uOrigin;
        varying vec2 vUv; varying vec2 vW;
        #include <fog_pars_fragment>
        void main() {
          vec4 t = texture2D(uMap, vUv);
          if (t.a < 0.5) discard;
          float k = step(length(vW - uOrigin), uSweep * 7.0 - 0.3);   // la nouvelle encre est arrivée ?
          vec3 col = mix(uColA, uColB, k) * t.rgb;
          gl_FragColor = vec4(col, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          #include <fog_fragment>
        }`
    });
    Object.assign(grassMat.uniforms, grassU);
    const grassGeo = new THREE.PlaneGeometry(1, 0.66); grassGeo.translate(0, 0.33, 0);
    const grass = new THREE.InstancedMesh(grassGeo, grassMat, GRASS);
    {
      const r = C.utils.rng(77), m = new THREE.Matrix4(), qq = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3();
      let n = 0, guard = 0;
      while (n < GRASS && guard++ < 4000) {
        const x = (r() - 0.5) * 5.6, z = -2.9 + r() * 4.3;
        if (Math.abs(x) < 1.2 && z > -0.95 && z < 0.95) continue;        // le livre
        if (Math.abs(x) < 1.55 && z < -0.75 && z > -1.25) continue;        // le titre
        const sc = 0.09 + r() * 0.08;
        qq.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, (r() - 0.5) * 1.2);
        m.compose(p.set(x, 0, z), qq, s.set(sc, sc * (0.8 + r() * 0.5), sc));
        grass.setMatrixAt(n++, m);
      }
      grass.count = n;
    }
    grass.frustumCulled = false;
    scene.add(grass);

    /* ---- Premier plan : deux touffes floues (le regard passe à travers) ------- */
    const blurTuft = cut(THREE, 256, 192, (g, w, h) => { g.filter = "blur(9px)"; g.translate(w * 0.1, h * 0.1); g.scale(0.8, 0.8); DRAW.tuft(g, w, h); });
    const fgMat = new THREE.MeshBasicMaterial({ map: blurTuft, transparent: true, depthWrite: false, color: new THREE.Color("#141216"), opacity: 0.9 });
    const fg = [[-1.55, 1.38, 0.62, 0.3], [1.7, 1.5, 0.5, -0.4]].map(([x, z, s, yaw]) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.75).translate(0, 0.37, 0), fgMat);
      m.position.set(x, 0, z); m.scale.setScalar(s); m.rotation.y = yaw; m.renderOrder = 3; scene.add(m);
      return m;
    });
    tinted.push({ pivot: null, mat: fgMat, tint: -0.45, x: 0, z: 1.4 });

    /* ---- Le papillon de papier ------------------------------------------------ */
    const fly = (() => {
      const g = new THREE.Group();
      const wingTex = T("wing", 128, 128);
      const wingGeoR = new THREE.PlaneGeometry(0.08, 0.08).translate(0.04, 0, 0).rotateX(-Math.PI / 2);
      const wingGeoL = new THREE.PlaneGeometry(0.08, 0.08).translate(0.04, 0, 0).rotateX(-Math.PI / 2).scale(-1, 1, 1);
      const wmat = new THREE.MeshBasicMaterial({ map: wingTex, alphaTest: 0.5, side: THREE.DoubleSide, color: "#ff48b0" });
      const wR = new THREE.Mesh(wingGeoR, wmat), wL = new THREE.Mesh(wingGeoL, wmat);
      const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.006, 0.04, 3, 6).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#17161a" }));
      g.add(wR, wL, body);
      g.userData.flying = false;
      scene.add(g);
      return { g, wR, wL, mat: wmat, t: 0, from: new THREE.Vector3(), to: new THREE.Vector3(), mid: new THREE.Vector3(), k: 1, dur: 1, restUntil: 0, flap: 0 };
    })();
    let spots = [];
    function setSpots(titleTop) {
      spots = [
        ...HOMES.map(([x, z], i) => { const p = at(i); return new THREE.Vector3(p.x, i === 0 ? 0.205 : i === 3 ? 0.42 : i === 4 ? 0.33 : i === 5 ? 0.34 : 0.34, p.z); }),
        new THREE.Vector3(-0.72, 0.06, 0.5), new THREE.Vector3(0.66, 0.06, -0.42)
      ];
      if (titleTop) spots.push(new THREE.Vector3(titleTop.x - titleTop.w * 0.3, titleTop.y + 0.005, titleTop.z));
    }
    setSpots(null);
    fly.g.position.copy(spots[6] || new THREE.Vector3());
    function flyTo(p) {
      fly.from.copy(fly.g.position); fly.to.copy(p);
      fly.mid.lerpVectors(fly.from, fly.to, 0.5); fly.mid.y = Math.max(fly.from.y, fly.to.y) + 0.35 + Math.random() * 0.3;
      fly.k = 0; fly.dur = 1.6 + fly.from.distanceTo(fly.to) * 0.6; fly.g.userData.flying = true;
    }
    function flyAway() { if (reduced || !spots.length) return; let p; do { p = spots[Math.floor(Math.random() * spots.length)]; } while (p.distanceTo(fly.g.position) < 0.3); flyTo(p); }

    /* ---- Réimpression : chaque carton se replie et se relève à la nouvelle encre */
    const cur = new THREE.Color("#141216"), tmpC = new THREE.Color();
    function sweepTime(d) {
      // le front d'encre au sol : uSweep*7 - 0.3 = d ; uSweep suit un « inOut » sur 1,8 s
      const target = Math.min(1, (d + 0.3) / 7);
      let lo = 0, hi = 1; for (let i = 0; i < 18; i++) { const m = (lo + hi) / 2; if (ease.inOut(m) < target) lo = m; else hi = m; }
      return lo * 1.8;
    }
    function ink(hex, { instant = false, origin = { x: 0, z: 0 } } = {}) {
      cur.set(hex);
      grassU.uColA.value.copy(grassU.uColB.value);
      grassU.uColB.value.copy(tintOf(hex, 0.32));
      tinted.forEach((it) => {
        const col = tintOf(hex, it.tint, tmpC).clone();
        if (instant || reduced || !it.pivot) {
          if (!it.pivot && !instant && !reduced) tw.to(it.mat.color, { r: col.r, g: col.g, b: col.b }, { dur: 0.9, ease: "inOut", delay: 0.4 });
          else it.mat.color.copy(col);
          return;
        }
        const d = Math.hypot(it.x - origin.x, it.z - origin.z);
        const t0 = sweepTime(d), p = it.pivot;
        tw.kill(p.rotation);
        tw.to(p.rotation, { x: -1.45 }, {
          dur: 0.26, ease: "in", delay: Math.max(0, t0 - 0.2),
          onComplete: () => { it.mat.color.copy(col); tw.to(p.rotation, { x: 0 }, { dur: 0.62, ease: "back", delay: 0.04 }); }
        });
      });
      fly.mat.color.set(hex === "#ff48b0" ? "#ffe14d" : "#ff48b0");
    }

    /* ---- Le souffle de la page ------------------------------------------------ */
    const gustState = { t: 99 };
    function gust(origin, strength = 1) {
      if (reduced) return;
      grassU.uGustO.value.set(origin.x, origin.z); grassU.uGustA.value = strength;
      gustState.t = 0;
      springs.forEach((s) => { const d = Math.hypot(s.x - origin.x, s.z - origin.z); s.delay = d / 3; s.amp = strength * s.k * 1.6 / (1 + d * 0.35) * (s.x < origin.x ? -1 : 1); s.fired = false; });
      if (fly.g.userData.flying) fly.mid.y += 0.2; else if (Math.random() < 0.6) flyAway();
    }

    /* ---- Image par image ---------------------------------------------------- */
    let ptrNdc = null;
    function setPointer(ndc) { ptrNdc = ndc; }
    const v = new THREE.Vector3();
    function update(dt, awake, titleTop) {
      let moving = false;
      const dts = Math.min(dt, 1 / 30);
      if (awake) grassU.uTime.value += dts;
      if (gustState.t < 3) { gustState.t += dts; grassU.uGustT.value = gustState.t; moving = true; }
      springs.forEach((s) => {
        if (s.amp && !s.fired && gustState.t >= s.delay) { s.v += s.amp; s.fired = true; }
        s.v += (-s.a * 40 - s.v * 3.2) * dts; s.a += s.v * dts;
        if (Math.abs(s.v) > 1e-4 || Math.abs(s.a) > 1e-4) { s.pivot.rotation.z = s.a * 0.12; moving = true; }
      });
      // papillon
      if (!reduced) {
        if (titleTop && spots.length && (!spots._t || spots._t.x !== titleTop.x)) { setSpots(titleTop); spots._t = titleTop; }
        const f = fly;
        if (f.g.userData.flying) {
          f.k = Math.min(1, f.k + dts / f.dur);
          const e = ease.inOut(f.k), a = 1 - e;
          v.set(0, 0, 0).addScaledVector(f.from, a * a).addScaledVector(f.mid, 2 * a * e).addScaledVector(f.to, e * e);
          v.y += Math.sin(f.k * Math.PI * 6) * 0.03;
          const dx = v.x - f.g.position.x, dz = v.z - f.g.position.z;
          if (Math.abs(dx) + Math.abs(dz) > 1e-5) f.g.rotation.y = Math.atan2(dx, dz);
          f.g.position.copy(v);
          f.flap += dts * 26;
          if (f.k >= 1) { f.g.userData.flying = false; f.restUntil = performance.now() + 5000 + Math.random() * 7000; f.g.rotation.x = 0; }
          moving = true;
        } else if (awake) {
          f.flap += dts * 2.2;
          if (performance.now() > f.restUntil) flyAway();
          // il s'envole si le curseur approche
          if (ptrNdc) { v.copy(f.g.position).project(world.camera); if (Math.hypot(v.x - ptrNdc.x, v.y - ptrNdc.y) < 0.08) flyAway(); }
        }
        const open = f.g.userData.flying ? Math.sin(f.flap) * 1.1 : 0.25 + Math.sin(f.flap) * 0.35;
        f.wR.rotation.z = open; f.wL.rotation.z = -open;
      }
      return moving;
    }

    return { ink, gust, update, setPointer, butterfly: fly.g, homes, grass };
  }

  B.monde = { create };
})();
