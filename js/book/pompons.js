/* =====================================================================
   LES POMPONS — six boules de fibres d'encre qui habitent le pays plié.
   (voir docs/MONDE.md)
   • Fourrure : « shells » — la même boule redessinée N fois, chaque couche
     un peu plus loin le long des normales ; un shader ne garde que les
     fibres (cellules 3D aléatoires qui s'affinent vers la pointe). UN seul
     appel de dessin par pompon (InstancedMesh, une instance = une couche).
     Racines sombres (ombre interne), pointes plus claires (reflet doux),
     inertie (la fourrure traîne derrière le mouvement), vent (souffle).
   • Yeux en volume : globe, iris qui glisse sur le globe (rotation, bornée :
     il ne peut jamais passer derrière), reflets toujours tournés vers la
     caméra, paupières haute et basse (clignements, sommeil, joie, timidité).
     La fourrure s'écarte autour des orbites.
   • Mise en scène : trois places autour du livre (titre, coin gauche, coin
     droit) et une maison par pompon dans le paysage. La relève : le pompon
     de droite saute sur le coin de la page, la page l'emporte, il bondit sur
     le nouveau titre pendant que l'ancien hôte redescend.
   ===================================================================== */
(function () {
  const C = window.CALAGE;
  const B = (C.book = C.book || {});

  const INKS = ["#17161a", "#ff48b0", "#3255a4", "#ffe14d", "#00a95c", "#ff6c2f"];
  const SIZE = 0.24;
  const SLEEP_AFTER = 14;

  /* Les six caractères. len = longueur du poil (rayon du corps = 0,5),
     shape = proportions, lid = paupière haute au repos (0 ouvert → 1 fermé). */
  const CAST = [
    { name: "Plomb", trait: "Le doyen. Calme, il lit par-dessus la page et bâille souvent.", shape: [1.08, 0.9, 1.04], len: 0.2, dens: 30, droop: 0.55, curl: 0.15, eye: 0.135, lid: 0.3, gap: 0.34, speed: 0.8, base: "#3b3843", dark: "#0e0d11", tip: "#8f8b99" },
    { name: "Bulle", trait: "Énergique. Elle saute dès qu'une page tourne.", shape: [0.92, 0.96, 0.92], len: 0.085, dens: 46, droop: 0.1, curl: 0.05, eye: 0.165, lid: 0.0, gap: 0.36, speed: 1.25 },
    { name: "Brume", trait: "Timide. Elle se cache quand le curseur approche.", shape: [1.02, 0.92, 1.0], len: 0.17, dens: 34, droop: 0.25, curl: 0.4, eye: 0.125, lid: 0.24, gap: 0.3, speed: 0.95 },
    { name: "Zeste", trait: "Curieux. Il penche la tête et suit tout ce qui bouge.", shape: [0.86, 1.2, 0.88], len: 0.1, dens: 40, droop: 0.05, curl: 0.1, eye: 0.15, lid: 0.04, gap: 0.33, speed: 1.1, tuft: 2.6 },
    { name: "Mousse", trait: "Maladroit et dormeur. Il s'endort avant tout le monde.", shape: [1.16, 0.8, 1.1], len: 0.21, dens: 28, droop: 0.95, curl: 0.2, eye: 0.13, lid: 0.32, gap: 0.33, speed: 0.85 },
    { name: "Braise", trait: "Musicienne. Elle se balance au rythme de l'ambiance.", shape: [0.98, 1.0, 0.98], len: 0.13, dens: 36, droop: 0.2, curl: 0.75, eye: 0.145, lid: 0.12, gap: 0.34, speed: 1.0 }
  ];

  /* Les maisons, dans le paysage (x, z) : en U autour du livre, dans l'ordre de lecture. */
  const HOMES = [[-1.33, -0.42], [-1.82, -1.42], [-1.38, -2.3], [1.3, -2.3], [1.52, -1.42], [1.3, -0.42]];

  /* ---------- Fourrure ------------------------------------------------------ */
  const FUR_VERT = /* glsl */ `
    uniform float uLayers, uLen, uDroop, uTime, uCurl, uTuft, uTop, uGust;
    uniform vec3 uLag;
    varying float vH;
    varying vec3 vObj;
    varying vec3 vN;
    varying vec3 vView;
    #include <fog_pars_vertex>
    void main() {
      float h = (float(gl_InstanceID) + 1.0) / uLayers;
      vec3 n = normalize(normal);
      float boost = 1.0 + uTuft * smoothstep(0.8, 0.99, position.y / uTop) ;
      float L = uLen * boost;
      vec3 p = position + n * h * L;
      float h2 = h * h;
      p.y -= h2 * uDroop * L;
      p += uLag * h2 * (0.6 + boost * 0.4);
      // boucles et respiration de la fibre (minuscule, mais elle vit)
      float ph = position.y * 9.0 + position.z * 5.0 + position.x * 3.0;
      p.x += sin(uTime * 1.6 + ph) * uCurl * h2 * L * 0.28;
      p.z += cos(uTime * 1.3 + ph * 1.3) * (uCurl * 0.28 + uGust) * h2 * L * 0.5;
      vH = h; vObj = position;
      vN = normalize(normalMatrix * n);
      vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
      vView = -mvPosition.xyz;
      gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
    }`;
  const FUR_FRAG = /* glsl */ `
    uniform vec3 uCol, uDark, uTip, uPaper, uLight;
    uniform float uDensity, uInked;
    uniform vec4 uEyeL, uEyeR;
    varying float vH;
    varying vec3 vObj;
    varying vec3 vN;
    varying vec3 vView;
    #include <fog_pars_fragment>
    float hash3(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
    void main() {
      // la fourrure s'écarte autour des yeux (orbites)
      if (length(vObj - uEyeL.xyz) < uEyeL.w || length(vObj - uEyeR.xyz) < uEyeR.w) discard;
      vec3 q = vObj * uDensity;
      vec3 cell = floor(q), f = fract(q);
      float r = hash3(cell);
      vec3 c = vec3(hash3(cell + 1.7), hash3(cell + 3.1), hash3(cell + 5.3)) * 0.5 + 0.25;
      float hs = 0.55 + r * 0.45;                     // hauteur propre à chaque fibre
      float rad = 0.82 * (1.0 - pow(vH / hs, 1.7));    // fibre épaisse au pied, qui s'affine vers la pointe
      if (vH > hs || length(f - c) > rad) discard;
      vec3 N = normalize(vN), V = normalize(vView);
      float lam = dot(N, normalize(uLight)) * 0.5 + 0.5;
      // trois tons d'encre (comme une impression), adoucis
      float tone = smoothstep(0.28, 0.5, lam) * 0.55 + smoothstep(0.62, 0.86, lam) * 0.45;
      vec3 col = mix(uDark, uCol, tone);
      col *= mix(0.42, 1.0, vH);                       // ombre interne : les racines sont sombres
      float rim = pow(1.0 - max(dot(N, V), 0.0), 2.2);
      col = mix(col, uTip, rim * vH * 0.55 + step(0.86, r) * vH * 0.25); // reflets et fibres claires
      col = mix(uPaper * mix(0.75, 1.0, vH), col, uInked);  // pas encore encré : une épreuve pâle
      gl_FragColor = vec4(col, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      #include <fog_fragment>
    }`;

  function bodyGeometry(THREE, shape) {
    const g = new THREE.SphereGeometry(0.5, 34, 24);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      if (y < -0.36) y = -0.36 + (y + 0.36) * 0.35;    // assise aplatie : il est posé
      p.setXYZ(i, x * shape[0], (y + 0.5) * shape[1], z * shape[2]);
    }
    g.computeVertexNormals();
    return g;
  }

  function create(world, book) {
    const { THREE, scene, camera, state } = world;
    const reduced = state.reduced;
    const tw = B.tween;
    const LAYERS = state.tier === "high" ? 22 : 11;
    const grad = new THREE.DataTexture(new Uint8Array([70, 150, 255]), 3, 1, THREE.RedFormat);
    grad.minFilter = grad.magFilter = THREE.NearestFilter; grad.needsUpdate = true;
    const shared = { uTime: { value: 0 }, uLight: { value: new THREE.Vector3(-0.4, 0.8, 0.45) } };
    const paper = new THREE.Color("#efe6d6");

    /* Pièces des yeux (rayon 0,5 ; chaque orbite est mise à l'échelle). */
    const ballGeo = new THREE.SphereGeometry(0.5, 22, 16);
    const irisGeo = new THREE.SphereGeometry(0.5, 18, 12);
    const glintGeo = new THREE.SphereGeometry(0.5, 10, 8);
    const lidTopGeo = new THREE.SphereGeometry(0.55, 22, 9, 0, Math.PI * 2, 0, Math.PI / 2);
    const lidBotGeo = new THREE.SphereGeometry(0.55, 22, 9, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);
    const whiteMat = new THREE.MeshToonMaterial({ color: "#fbf7ef", gradientMap: grad });
    const irisMat = new THREE.MeshBasicMaterial({ color: "#121116" });
    const glintMat = new THREE.MeshBasicMaterial({ color: "#ffffff" });
    const blobTex = (() => { const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d"); const r = g.createRadialGradient(32, 32, 2, 32, 32, 31); r.addColorStop(0, "rgba(0,0,0,.55)"); r.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
    const blobMat = new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false });
    const blobGeo = new THREE.PlaneGeometry(1.5, 1.5).rotateX(-Math.PI / 2);
    const pickGeo = new THREE.SphereGeometry(0.5, 10, 8);
    const pickMat = new THREE.MeshBasicMaterial({ visible: false });

    function tones(i) {
      const cfg = CAST[i], base = new THREE.Color(cfg.base || INKS[i]);
      const hsl = {}; base.getHSL(hsl);
      const dark = cfg.dark ? new THREE.Color(cfg.dark) : new THREE.Color().setHSL(hsl.h + (i === 3 ? -0.05 : 0), Math.min(1, hsl.s * 1.05), hsl.l * 0.45);
      const tip = cfg.tip ? new THREE.Color(cfg.tip) : new THREE.Color().setHSL(hsl.h, hsl.s * 0.8, Math.min(0.92, hsl.l + (1 - hsl.l) * 0.55));
      return { base, dark, tip };
    }

    const pompons = CAST.map((cfg, i) => {
      const t = tones(i);
      const geo = bodyGeometry(THREE, cfg.shape);
      const root = new THREE.Group(), roll = new THREE.Group(), hop = new THREE.Group(), squash = new THREE.Group();
      root.add(roll); roll.add(hop); hop.add(squash);
      const core = new THREE.Mesh(geo, new THREE.MeshToonMaterial({ color: t.dark.clone().lerp(t.base, 0.25), gradientMap: grad }));
      core.castShadow = true;
      core.scale.setScalar(0.985);
      // yeux : sur le haut du visage, tournés vers le regard plongeant de la caméra
      const R = cfg.eye, el = 0.42, top = cfg.shape[1];
      const eyeAt = (sx) => {
        const az = sx * cfg.gap;
        const d = new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
        const surf = new THREE.Vector3(d.x * 0.5 * cfg.shape[0], 0.5 * top + d.y * 0.5 * top, d.z * 0.5 * cfg.shape[2]);
        const n = d.clone().normalize();
        return { surf, n, center: surf.clone().addScaledVector(n, cfg.len * 0.25 + R * 0.25) };
      };
      const eyes = [-1, 1].map((sx) => {
        const at = eyeAt(sx);
        const socket = new THREE.Group();
        socket.position.copy(at.center);
        socket.lookAt(at.center.clone().add(at.n)); // +z de l'orbite = vers l'extérieur
        socket.scale.setScalar(R * 2);
        const ball = new THREE.Mesh(ballGeo, whiteMat);
        const pivot = new THREE.Group();
        const iris = new THREE.Mesh(irisGeo, irisMat); iris.scale.set(0.6, 0.6, 0.32); iris.position.z = 0.36;
        pivot.add(iris);
        const g1 = new THREE.Mesh(glintGeo, glintMat); g1.scale.setScalar(0.17);
        const g2 = new THREE.Mesh(glintGeo, glintMat); g2.scale.setScalar(0.08);
        const lidMat = new THREE.MeshToonMaterial({ color: t.base.clone().lerp(t.tip, 0.3), gradientMap: grad, side: THREE.DoubleSide });
        const lidT = new THREE.Mesh(lidTopGeo, lidMat), lidB = new THREE.Mesh(lidBotGeo, lidMat);
        socket.add(ball, pivot, g1, g2, lidT, lidB);
        squash.add(socket);
        return { socket, pivot, iris, g1, g2, lidT, lidB, lidMat, at };
      });
      // la fourrure : une instance par couche, un seul appel de dessin
      const U = THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {
        uLayers: { value: LAYERS }, uLen: { value: cfg.len }, uDroop: { value: cfg.droop }, uCurl: { value: cfg.curl },
        uTuft: { value: cfg.tuft || 0 }, uTop: { value: cfg.shape[1] }, uGust: { value: 0 }, uLag: { value: new THREE.Vector3() },
        uCol: { value: t.base }, uDark: { value: t.dark }, uTip: { value: t.tip }, uPaper: { value: paper },
        uDensity: { value: cfg.dens }, uInked: { value: 1 },
        uEyeL: { value: new THREE.Vector4().copy(eyes[0].at.surf).setW(R * 1.05) },
        uEyeR: { value: new THREE.Vector4().copy(eyes[1].at.surf).setW(R * 1.05) }
      }]);
      U.uTime = shared.uTime; U.uLight = shared.uLight;
      const furMat = new THREE.ShaderMaterial({ uniforms: U, vertexShader: FUR_VERT, fragmentShader: FUR_FRAG, fog: true });
      const fur = new THREE.InstancedMesh(geo, furMat, LAYERS);
      fur.frustumCulled = false;
      const pick = new THREE.Mesh(pickGeo, pickMat);
      pick.scale.set(cfg.shape[0] * (1 + cfg.len * 1.6), cfg.shape[1] * (1 + cfg.len), cfg.shape[2] * (1 + cfg.len * 1.6));
      pick.position.y = cfg.shape[1] * 0.5;
      pick.userData.pompon = i;
      squash.add(core, fur, pick);
      root.scale.setScalar(SIZE);
      scene.add(root);
      const blob = new THREE.Mesh(blobGeo, blobMat);
      blob.scale.setScalar(SIZE * cfg.shape[0]); blob.renderOrder = 1;
      scene.add(blob);
      return {
        i, cfg, root, roll, hop, squash, core, fur, furMat, U, eyes, pick, blob,
        slot: "home", inked: 1, groundY: 0,
        sq: 0, sqV: 0, lean: 0, leanV: 0, yaw: 0, rollZ: 0,
        lag: new THREE.Vector3(), lagV: new THREE.Vector3(), vel: new THREE.Vector3(), prev: new THREE.Vector3(),
        gx: 0, gy: 0, sx: 0, sy: 0, sacAt: 0, blink: 0, blinkAt: 1 + Math.random() * 3, wide: 0,
        lidU: cfg.lid, lidV: 0, mood: "calm", moodUntil: 0, shy: 0, face: null, focus: null, watch: null,
        breath: Math.random() * 6, nextAct: performance.now() + 4000 + Math.random() * 5000, napping: false,
        busy: false, token: 0, mov: null, ride: null, gustAt: 0, gustAmp: 0, gustDir: new THREE.Vector3()
      };
    });

    let host = -1, chapter = 0, cx = 0, lastInput = performance.now(), asleep = false, hovered = null, introLock = false;
    let topNow = null;
    const v = new THREE.Vector3(), v2 = new THREE.Vector3(), q = new THREE.Quaternion();

    /* ---------- Places ------------------------------------------------------ */
    function slotOf(i, k) {
      if (i === k) return "perch";
      if (i === k - 1) return "L";
      if (i === k + 1) return "R";
      return "home";
    }
    function posOf(i, slot, k = chapter) {
      const c0 = k === 0 ? 0.5 : 0;
      if (slot === "perch" && topNow) return new THREE.Vector3(topNow.x + topNow.w * 0.27, topNow.y, topNow.z);
      if (slot === "L") return new THREE.Vector3(c0 - (k === 0 ? 0.62 : 0.86), 0, 0.92);
      if (slot === "R") return new THREE.Vector3(k === 0 ? 1.16 : 0.86, 0, k === 0 ? 0.66 : 0.92);
      const h = HOMES[i];
      return new THREE.Vector3(h[0], 0, h[1]);
    }
    /* Obstacle : le livre (fermé ou ouvert). Un trajet au sol le contourne par l'avant. */
    function route(a, b) {
      const x0 = chapter === 0 ? -0.08 : -1.08, x1 = 1.08, z0 = -0.78, z1 = 0.8;
      const crosses = (() => {
        for (let s = 0.05; s < 1; s += 0.05) {
          const x = a.x + (b.x - a.x) * s, z = a.z + (b.z - a.z) * s;
          if (x > x0 && x < x1 && z > z0 && z < z1) return true;
          if (z < -0.78 && z > -1.25 && Math.abs(x - cx) < 1.62) return true; // le titre
        }
        return false;
      })();
      if (!crosses) return [a, b];
      const pts = [a];
      const side = (p) => (p.x < (x0 + x1) / 2 ? -1 : 1);
      const corner = (s) => new THREE.Vector3(s < 0 ? x0 - 0.3 : x1 + 0.3, 0, z1 + 0.28);
      const sa = side(a), sb = side(b);
      if (a.z < z1) pts.push(corner(sa));
      if (sa !== sb) pts.push(corner(sb));
      pts.push(b);
      return pts;
    }

    /* ---------- Mouvements ---------------------------------------------------- */
    function kick(c, a) { c.sqV += a; }
    function beginMove(c) {
      if (c.mov) tw.kill(c.mov);
      c.mov = { t: 0 }; c.token++; c.busy = false; c.ride = null; c.face = null;
      return c.token;
    }
    function place(c, p) { beginMove(c); c.root.position.copy(p); c.prev.copy(p); c.groundY = p.y; }
    function landed(c, loud = 0.7) {
      kick(c, c.i === 4 ? -13 : -9); c.busy = false;
      B.sound?.blop?.(c.i, loud);
      // les voisins le regardent atterrir
      pompons.forEach((o) => { if (o !== c && Math.random() < 0.65 && o.root.position.distanceTo(c.root.position) < 2.6) o.focus = { obj: c.root, until: performance.now() + 900 + Math.random() * 500 }; });
    }
    /* Saut en arc (anticipation → étirement → réception). */
    function leap(c, p, opt = {}) {
      const token = beginMove(c);
      if (reduced || opt.instant) { place(c, p); opt.done && opt.done(); return; }
      c.busy = true;
      const a = c.root.position.clone(), k = c.mov, h = opt.h ?? 0.3, d0 = opt.delay ?? 0.1;
      kick(c, -4);
      c.groundY = p.y;
      v2.subVectors(p, a); c.face = Math.abs(v2.x) + Math.abs(v2.z) > 0.05 ? Math.atan2(v2.x, v2.z) : null;
      tw.to(k, { t: 1 }, {
        dur: (opt.dur || 0.6) / c.cfg.speed, ease: opt.ease || "inOut", delay: d0,
        onUpdate: () => {
          c.root.position.lerpVectors(a, p, k.t);
          c.root.position.y += 4 * h * k.t * (1 - k.t);
          c.sq += (0.2 - c.sq) * 0.2;
          if (opt.look && k.t > 0.25 && k.t < 0.75) c.focus = { obj: opt.look.root, until: performance.now() + 200 };
        },
        onComplete: () => { if (token !== c.token) return; c.face = null; landed(c, opt.loud ?? 0.8); opt.done && opt.done(); }
      });
    }
    /* Marche en petits sauts le long d'un trajet (qui contourne le livre). */
    function walk(c, to, opt = {}) {
      const token = beginMove(c);
      if (reduced || opt.instant) { place(c, to); return; }
      const pts = route(c.root.position.clone().setY(0), to);
      const segs = []; let L = 0;
      for (let j = 1; j < pts.length; j++) { const l = pts[j].distanceTo(pts[j - 1]); segs.push(l); L += l; }
      if (L < 0.01) return;
      const n = Math.max(2, Math.round(L / 0.16)), k = c.mov;
      const y0 = c.root.position.y;
      c.busy = true; c.groundY = 0;
      let hopN = 0;
      tw.to(k, { t: 1 }, {
        dur: (n * 0.2) / c.cfg.speed, ease: "linear", delay: opt.delay || 0,
        onUpdate: () => {
          let s = k.t * L, j = 0;
          while (j < segs.length - 1 && s > segs[j]) { s -= segs[j]; j++; }
          const a = pts[j], b = pts[j + 1], u = Math.min(1, s / Math.max(1e-4, segs[j]));
          c.root.position.lerpVectors(a, b, u);
          c.root.position.y = y0 * (1 - Math.min(1, k.t * 4)) + 0.06 * Math.abs(Math.sin(Math.PI * n * k.t));
          c.face = Math.atan2(b.x - a.x, b.z - a.z);
          const hn = Math.floor(n * k.t);
          if (hn !== hopN) { hopN = hn; kick(c, -3.2); if (hn % 2 === 0) B.sound?.step?.(c.i); }
        },
        onComplete: () => { if (token !== c.token) return; c.root.position.copy(to); c.face = null; landed(c, 0.35); }
      });
    }
    /* Chute depuis le ciel (intro). */
    function fall(c, p, opt = {}) {
      const token = beginMove(c);
      if (reduced || opt.instant) { place(c, p); opt.done && opt.done(); return; }
      c.busy = true; c.groundY = p.y;
      const k = c.mov; k.y = 1.9;
      c.root.position.set(p.x, p.y + k.y, p.z);
      tw.to(k, { y: 0 }, {
        dur: opt.dur || 0.7, ease: "in", delay: opt.delay || 0,
        onUpdate: () => { c.root.position.set(p.x, p.y + k.y, p.z); c.sq += (0.35 - c.sq) * 0.25; },
        onComplete: () => { if (token !== c.token) return; kick(c, -16); c.busy = false; setMood(c, "oh", 0.6); B.sound?.blop?.(c.i, 1); opt.done && opt.done(); }
      });
    }
    /* Se laisser porter par une page qui tourne. */
    function ride(c, r) { c.ride = r; c.busy = true; c.face = null; }

    /* ---------- Changement de chapitre : la relève ---------------------------- */
    /* Le pompon passeur est-il prêt ? (sinon, pas d'attente pour la page) */
    function assist(k, from) {
      if (reduced || Math.abs(k - from) !== 1) return 0;
      const c = pompons[k];
      const ready = c && c.slot === (k > from ? "R" : "L") && !c.busy && c.root.position.y < 0.05;
      return ready ? 0.34 : 0;
    }
    function setChapter(k, { instant = false, top = null, from = chapter, helper = 0, leafIndex = -1, turnDelay = 0 } = {}) {
      const prev = host;
      host = k; chapter = k; cx = k === 0 ? 0.5 : 0; topNow = top;
      introLock = false;
      if (instant || reduced) {
        pompons.forEach((c) => { c.slot = slotOf(c.i, k); place(c, posOf(c.i, c.slot)); });
        wake(); return;
      }
      const dir = k >= from ? 1 : -1;
      const hc = pompons[k];
      // 1. le passeur : il saute sur le coin de la page, la page l'emporte, il bondit sur le titre
      if (helper && leafIndex >= 0) {
        const side = dir > 0 ? 1 : -1, s = 0.8, z = 0.46;
        const corner = book.surfacePoint(leafIndex, s, z, side, 0.004, new THREE.Vector3());
        hc.slot = "perch";
        leap(hc, corner, { h: 0.16, dur: 0.3 * hc.cfg.speed, delay: 0, loud: 0.5, done: () => {
          setMood(hc, "joy", 1.4);
          ride(hc, { leafIndex, s, z, side, dir, then: () => leap(hc, posOf(k, "perch"), { h: 0.32, dur: 0.6, delay: 0.08 }) });
        } });
      } else if (hc.slot !== "perch" || prev !== k) {
        hc.slot = "perch";
        leap(hc, posOf(k, "perch"), { h: 0.55, dur: 0.75, delay: 1.05 });
      }
      // 2. l'ancien hôte redescend vers le coin (il croise le passeur et le regarde)
      // 3. les autres rejoignent leur place (maison, coin) en sautillant
      pompons.forEach((c) => {
        if (c === hc) return;
        const slot = slotOf(c.i, k);
        if (c.slot === slot && !c.busy) return;
        const was = c.slot; c.slot = slot;
        const to = posOf(c.i, slot);
        if (was === "perch" || c.root.position.y > 0.08) {
          // loin : il saute au coin le plus proche de sa destination, puis rentre à pied
          if (slot === "home" && to.distanceTo(c.root.position) > 1.8) {
            const via = posOf(c.i, to.x < cx ? "L" : "R");
            leap(c, via, { h: 0.42, dur: 0.72, delay: 0.12, look: hc, done: () => walk(c, to, { delay: 0.15 }) });
          } else leap(c, to, { h: 0.42, dur: 0.72, delay: 0.12, look: hc });
        } else walk(c, to, { delay: 0.35 + Math.abs(c.i - k) * 0.12 });
      });
      wake();
    }

    /* ---------- Encrage (les gestes cachés trouvés) --------------------------- */
    function setCollected(set, justFound) {
      pompons.forEach((c, i) => {
        const on = set.has(i);
        const target = on ? 1 : 0;
        if (i === justFound && on && !reduced) {
          tw.to(c, { inked: 1 }, { dur: 0.9, ease: "out", onUpdate: () => (c.U.uInked.value = 0.86 + 0.14 * c.inked) });
          setTimeout(() => { B.sound?.clac?.(); poke(c, true); setMood(c, "joy", 2.6); }, 500);
        } else { c.inked = target; c.U.uInked.value = 0.86 + 0.14 * target; }
      });
      wake();
      if (justFound >= 0 && set.size === INKS.length && !reduced) {
        setTimeout(() => pompons.forEach((c, n) => setTimeout(() => { poke(c, true); setMood(c, "joy", 3); B.sound?.voice?.(c.i); }, n * 120)), 1200);
      }
    }

    /* ---------- Interaction ----------------------------------------------------- */
    const ray = new THREE.Raycaster();
    function pick(ndc) {
      ray.setFromCamera(ndc, camera);
      const hit = ray.intersectObjects(pompons.filter((c) => c.root.visible).map((c) => c.pick), false)[0];
      return hit ? pompons[hit.object.userData.pompon] : null;
    }
    function setMood(c, mood, secs) { c.mood = mood; c.moodUntil = performance.now() + secs * 1000; }
    function hover(c) {
      if (hovered === c) return;
      hovered = c;
      if (!c) return;
      wake();
      const p = c.i;
      if (p === 2) { c.shy = 1; setMood(c, "shy", 1.4); }
      else if (p === 4 && c.napping) { c.napping = false; setMood(c, "oh", 1); kick(c, 9); }
      else if (p === 0) setMood(c, "calm", 0.5);
      else { c.wide = 1; setMood(c, p === 1 ? "joy" : "oh", 0.9); kick(c, 5); }
      B.sound?.voice?.(c.i, 0.6);
    }
    function poke(c, quiet) {
      if (!c || c.busy) return;
      wake();
      c.napping = false;
      leap(c, c.root.position.clone(), { h: c.i === 1 ? 0.24 : 0.16, dur: 0.42, delay: 0.02, loud: 0.5 });
      setMood(c, "joy", 1.2);
      if (!quiet) B.sound?.voice?.(c.i, 1);
    }
    /* Une page tourne : tout le monde la suit des yeux ; Bulle saute de joie. */
    function pageTurn(dir = 1) {
      if (reduced) return;
      const until = performance.now() + 1300;
      pompons.forEach((c) => {
        c.watch = { until, from: performance.now(), dir };
        if (c.i === 1 && !c.busy) setTimeout(() => poke(c, true), 200);
        if (c.i === 4 && c.napping) { c.napping = false; setMood(c, "oh", 1); }
      });
      wake();
    }
    /* Le souffle : une vague d'air qui part d'un point (la page) — fourrure et corps. */
    function gust(origin, strength = 1) {
      if (reduced) return;
      const now = performance.now();
      pompons.forEach((c) => {
        const d = c.root.position.distanceTo(origin);
        c.gustAt = now + d * 140; c.gustAmp = strength / (1 + d * 0.6);
        c.gustDir.subVectors(c.root.position, origin).setY(0).normalize();
      });
      wake();
    }
    function wake() { lastInput = performance.now(); if (asleep) { asleep = false; pompons.forEach((c) => kick(c, 3)); } }

    /* Le papillon et le curseur, dans l'espace (pour les regards). */
    let ptr = null, butterfly = null;
    function setPointer(ndc) { ptr = ndc; }
    function setButterfly(obj) { butterfly = obj; }

    /* ---------- Image par image -------------------------------------------------- */
    function gazeTo(c, world3, out) {
      c.eyes[0].socket.getWorldPosition(v); v.project(camera);
      v2.copy(world3).project(camera);
      out.x = Math.max(-1, Math.min(1, (v2.x - v.x) * 2.2)); out.y = Math.max(-1, Math.min(1, (v2.y - v.y) * 2.2));
      return out;
    }
    const G = { x: 0, y: 0 }, lampDir = new THREE.Vector3(), camPos = new THREE.Vector3();
    function update(dt) {
      const now = performance.now();
      const dts = Math.min(dt, 1 / 30);
      if (!asleep && !introLock && (now - lastInput) / 1000 > SLEEP_AFTER) asleep = true;
      shared.uTime.value += dts;
      // la lumière de la fourrure suit la lampe (repère de la caméra)
      const lamp = world.atelier?.lamp;
      if (lamp) shared.uLight.value.copy(lampDir.subVectors(lamp.position, lamp.target.position).normalize()).transformDirection(camera.matrixWorldInverse);
      camera.getWorldPosition(camPos);
      let alive = false;
      pompons.forEach((c) => {
        const cfg = c.cfg;
        // porté par la page
        if (c.ride) {
          const r = c.ride, leaf = book.leaves[r.leafIndex];
          book.surfacePoint(r.leafIndex, r.s, r.z, r.side, 0.004, c.root.position);
          c.rollZ = (r.dir > 0 ? leaf.theta : Math.PI - leaf.theta) * 0.45 * r.dir;
          const past = r.dir > 0 ? leaf.theta > 1.38 : leaf.theta < Math.PI - 1.38;
          if (past) { c.ride = null; c.rollZ = 0; r.then(); }
        } else c.rollZ *= 0.85;
        // vitesse → inertie de la fourrure, penchée dans le mouvement
        v.subVectors(c.root.position, c.prev).divideScalar(Math.max(dts, 1e-3)); c.prev.copy(c.root.position);
        c.vel.lerp(v, Math.min(1, dts * 12));
        // le souffle arrive
        if (c.gustAmp > 0 && now >= c.gustAt) {
          c.lagV.addScaledVector(c.gustDir, c.gustAmp * 2.2); c.leanV -= c.gustAmp * 2.6; c.gustAmp = 0;
          if (Math.random() < 0.5) setMood(c, "oh", 0.6);
        }
        // regard de la tête : vers la caméra, ou dans le sens de la marche ; Brume se détourne
        let yawT;
        if (c.face != null) yawT = c.face;
        else {
          v.subVectors(camPos, c.root.position);
          yawT = Math.atan2(v.x, v.z) * 0.9 + c.gx * 0.35 + c.shy * 1.25 * (c.root.position.x < 0 ? -1 : 1);
        }
        let dy = yawT - c.yaw; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2;
        c.yaw += dy * Math.min(1, dts * (c.face != null ? 9 : 5));
        c.root.rotation.y = c.yaw;
        // fourrure : inertie (ressort, en repère local)
        v.copy(c.vel).multiplyScalar(-0.05 / SIZE); v.applyAxisAngle(THREE.Object3D.DEFAULT_UP, -c.yaw);
        if (v.length() > 0.5) v.setLength(0.5);
        c.lagV.x += ((v.x - c.lag.x) * 110 - c.lagV.x * 9) * dts;
        c.lagV.y += ((v.y - c.lag.y) * 110 - c.lagV.y * 9) * dts;
        c.lagV.z += ((v.z - c.lag.z) * 110 - c.lagV.z * 9) * dts;
        c.lag.addScaledVector(c.lagV, dts);
        c.U.uLag.value.copy(c.lag);
        // le regard (yeux) : la page qui tourne > un voisin / le papillon > le curseur > rêverie
        let tx = c.sx, ty = c.sy;
        if (c.sacAt < now) { c.sacAt = now + 1200 + Math.random() * 1600; c.sx = (Math.random() - 0.5) * 0.8; c.sy = (Math.random() - 0.4) * 0.5; }
        if (c.watch && now < c.watch.until && !asleep) {
          const k = Math.min(1, (now - c.watch.from) / 1100);
          tx = c.watch.dir * (0.9 - 1.8 * k); ty = 0.35 + Math.sin(k * Math.PI) * 0.5;
        } else if (c.focus && now < c.focus.until) {
          c.focus.obj.getWorldPosition(v2); gazeTo(c, v2, G); tx = G.x; ty = G.y;
        } else if (butterfly && butterfly.visible && (c.i === 3 || (c.i === 1 && Math.random() < 0.002)) && butterfly.userData.flying) {
          butterfly.getWorldPosition(v2); gazeTo(c, v2, G); tx = G.x; ty = G.y;
        } else if (ptr && !asleep) {
          c.eyes[0].socket.getWorldPosition(v); v.project(camera);
          const dx = ptr.x - v.x, dyy = ptr.y - v.y, near = Math.hypot(dx, dyy);
          if (c.i === 2 && near < 0.28 && !c.busy) { c.shy = Math.min(1, c.shy + dts * 4); setMood(c, "shy", 0.8); }
          if (c.i === 0 && near > 0.5) { tx = -0.2; ty = -0.6; } // Plomb lit la page
          else { tx = Math.max(-1, Math.min(1, dx * 2.2)); ty = Math.max(-1, Math.min(1, dyy * 2.2)); }
          if (c.i === 2 && c.shy > 0.3) { tx = -tx; ty = -0.6; }
        }
        c.shy = Math.max(0, c.shy - dts * (c.mood === "shy" ? 0.2 : 1.1));
        c.gx += (tx - c.gx) * Math.min(1, dts * 12); c.gy += (ty - c.gy) * Math.min(1, dts * 12);
        // gestes propres à chacun, quand rien ne se passe
        const idle = !c.busy && !asleep && !c.ride;
        if (idle && now > c.nextAct) {
          c.nextAct = now + (c.i === 1 ? 4500 : 8000) + Math.random() * 5000;
          if (c.i === 0) { setMood(c, "yawn", 1.6); kick(c, 7); B.sound?.voice?.(0, 0.4); }
          else if (c.i === 1) poke(c, true);
          else if (c.i === 2 && Math.random() < 0.5) { c.shy = 0.8; setMood(c, "shy", 1.2); }
          else if (c.i === 3) c.focus = { obj: pompons[Math.floor(Math.random() * 6)].root, until: now + 1400 };
          else if (c.i === 4 && now - lastInput > 6000) c.napping = true;
          else if (c.i === 5) { setMood(c, "joy", 1.2); B.sound?.voice?.(5, 0.35); }
        }
        // paupières et expressions
        let u = cfg.lid, lo = 0, wide = c.wide;
        const mood = now < c.moodUntil ? c.mood : "calm";
        if (mood === "oh") { u = 0; wide = Math.max(wide, 0.7); }
        if (mood === "joy") { u = 0.12; lo = 0.55; }
        if (mood === "shy") { u = 0.5; lo = 0.12; }
        if (mood === "yawn") { u = 0.88; lo = 0.2; }
        if (asleep || c.napping) { u = 1; lo = 0.18; }
        c.blinkAt -= dts;
        if (c.blinkAt < 0 && !asleep && !c.napping) { c.blink = 1; c.blinkAt = (c.i === 0 ? 3.5 : 2.2) + Math.random() * 3.5; if (c.i === 1 && Math.random() < 0.4) c.blinkAt = 0.25; }
        c.blink = Math.max(0, c.blink - dts * (c.i === 0 ? 5 : 8));
        u = Math.max(u, Math.sin(c.blink * Math.PI));
        if (c.gy < -0.3) u = Math.max(u, cfg.lid + (-c.gy - 0.3) * 0.35); // la paupière suit le regard qui baisse
        c.lidU += (u - c.lidU) * Math.min(1, dts * (asleep ? 2 : 14));
        c.lidV += (lo - c.lidV) * Math.min(1, dts * 10);
        c.wide = Math.max(0, c.wide - dts * 2.5);
        const irisS = mood === "oh" ? 0.5 : mood === "joy" ? 0.66 : 0.6;
        c.eyes.forEach((e) => {
          // bornes : l'iris ne passe jamais derrière. La caméra regarde d'en haut : un regard
          // vers le bas éloigne l'iris d'elle, d'où une course plus courte vers le bas.
          e.pivot.rotation.set(-c.gy * (c.gy < 0 ? 0.24 : 0.42), c.gx * 0.52, 0);
          e.iris.scale.x += (irisS - e.iris.scale.x) * Math.min(1, dts * 10); e.iris.scale.y = e.iris.scale.x;
          e.lidT.rotation.x = -0.95 + c.lidU * 2.55;
          e.lidB.rotation.x = 0.95 - c.lidV * 1.6;
          e.socket.scale.setScalar(cfg.eye * 2 * (1 + wide * 0.14));
          // reflets : toujours tournés vers la caméra (un peu en haut à gauche)
          e.socket.getWorldPosition(v); e.socket.getWorldQuaternion(q).invert();
          v2.subVectors(camPos, v).normalize(); v.set(-0.25, 0.4, 0).applyQuaternion(camera.quaternion);
          v2.add(v).normalize().applyQuaternion(q);
          e.g1.position.copy(v2).multiplyScalar(0.44);
          e.g2.position.copy(v2).applyAxisAngle(THREE.Object3D.DEFAULT_UP, 0.5).multiplyScalar(0.46); e.g2.position.y -= 0.12;
        });
        // corps : ressort d'écrasement (volume constant), respiration, balancement, souffle
        c.breath += dts * (asleep || c.napping ? 1.1 : 2.3);
        const breathe = reduced ? 0 : Math.sin(c.breath) * (asleep || c.napping ? 0.04 : 0.03);
        const stiff = c.i === 4 ? 120 : 180, damp = c.i === 4 ? 6 : 11;
        c.sqV += (-c.sq * stiff - c.sqV * damp) * dts; c.sq += c.sqV * dts;
        const shyDown = -c.shy * 0.12;
        const sy = 1 + c.sq + breathe + shyDown, sxz = 1 / Math.sqrt(Math.max(0.3, sy));
        c.squash.scale.set(sxz, sy, sxz);
        c.leanV += (-c.lean * 60 - c.leanV * 7) * dts; c.lean += c.leanV * dts;
        const fwd = c.face != null ? Math.min(0.35, c.vel.length() * 0.25) : 0;
        c.hop.rotation.x = -c.lean * 0.35 + fwd;
        let sway = 0;
        if (c.i === 5 && !asleep) sway = Math.sin(shared.uTime.value * Math.PI * 1.2) * (B.sound?.ambience ? 0.11 : 0.06);
        if (c.i === 3 && !asleep) sway = c.gx * 0.22;                                 // Zeste penche la tête
        c.roll.rotation.z += (c.rollZ + sway - c.roll.rotation.z) * Math.min(1, dts * 8);
        c.U.uGust.value = Math.min(1.5, c.lag.length() * 2);
        // ombre portée douce
        const lift = Math.max(0, c.root.position.y - c.groundY);
        c.blob.position.set(c.root.position.x, c.groundY + 0.004, c.root.position.z);
        c.blob.scale.setScalar(SIZE * cfg.shape[0] * (1 - Math.min(0.6, lift * 1.4)));
        c.blob.visible = !c.ride;
        const moving = c.busy || !!c.ride || Math.abs(c.sqV) > 0.02 || Math.abs(c.sq) > 0.003 || Math.abs(c.leanV) > 0.01 || c.lagV.lengthSq() > 1e-4 || c.blink > 0 || Math.abs(c.lidU - u) > 0.01;
        if (moving || !asleep) alive = true;
      });
      return alive;
    }

    /* ---------- Intro : Plomb tombe sur la couverture --------------------------- */
    function introDrop(p, done) {
      introLock = true;
      const c = pompons[0];
      c.slot = "drop"; // il n'est pas encore sur son titre : setChapter(0) l'y fera sauter
      fall(c, p, { dur: 0.95, done: () => { introLock = false; lastInput = performance.now(); done && done(); } });
    }
    function info(c) {
      const next = c.slot === "R", prev = c.slot === "L";
      return { name: c.cfg.name, trait: c.cfg.trait, action: next ? "next" : prev ? "prev" : "poke", slot: c.slot };
    }
    function nudgeCorner() {
      // le pompon de droite tire le coin de la page (invitation)
      const c = pompons.find((o) => o.slot === "R");
      if (!c || c.busy || reduced) return null;
      leap(c, c.root.position.clone().add(new THREE.Vector3(-0.08, 0, -0.18)), { h: 0.1, dur: 0.35, delay: 0, loud: 0.3, done: () => setTimeout(() => { if (c.slot === "R") leap(c, posOf(c.i, "R"), { h: 0.08, dur: 0.4, delay: 0.5, loud: 0.2 }); }, 900) });
      setMood(c, "joy", 1.8);
      return c;
    }

    return {
      pompons, cales: pompons, setChapter, setCollected, pick, hover, poke, wake, update, setPointer, setButterfly,
      introDrop, pageTurn, gust, assist, info, nudgeCorner,
      get host() { return host; }
    };
  }

  B.pompons = { create, INKS, CAST, HOMES };
  B.cales = B.pompons; // compatibilité
})();
