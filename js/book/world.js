/* =====================================================================
   WORLD — moteur de rendu (à la demande), caméra, poussière, post-
   traitement (shader GLSL « riso » + encre qui se répand) et gestion de
   la qualité (auto-déclassement si l'appareil peine).
   ===================================================================== */
(function () {
  const C = window.CALAGE;
  const B = (C.book = C.book || {});

  /* ---------- Shaders ---------------------------------------------------- */
  const POST_VERT = /* glsl */ `
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

  const POST_FRAG = /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform vec2 uRes;
    uniform float uTime;
    uniform float uGrain;
    uniform float uShift;
    uniform float uInk;
    uniform vec3 uInkColor;
    uniform vec2 uInkOrigin;
    varying vec2 vUv;

    float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    float noise(vec2 p) {
      vec2 i = floor(p), f = fract(p);
      vec2 u = f * f * (3.0 - 2.0 * f);
      return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
    }

    uniform float uBlur;      // profondeur de champ : 0 = net (à l'arrêt), monte pendant les mouvements
    uniform vec2 uFocus;      // centre net (milieu de la zone libre de l'écran)

    // Hors-repérage optique : les canaux se décalent vers les bords (comme deux passes riso).
    vec3 tap(vec2 uv, vec2 off) {
      return vec3(texture2D(tDiffuse, uv + off).r, texture2D(tDiffuse, uv).g, texture2D(tDiffuse, uv - off).b);
    }

    void main() {
      vec2 uv = vUv;
      vec2 c = uv - 0.5;
      float r2 = dot(c, c);
      vec2 off = c * r2 * uShift;
      vec3 col = tap(uv, off);
      // flou de mise au point : nul au centre de la zone libre, croissant vers les bords
      if (uBlur > 0.0005) {
        vec2 asp = vec2(uRes.y / uRes.x, 1.0);
        float rad = uBlur * smoothstep(0.1, 0.55, length((uv - uFocus) / asp));
        if (rad > 0.0003) {
          vec3 acc = col;
          for (int i = 0; i < 8; i++) {
            float a = float(i) * 0.785398 + 0.39;
            acc += tap(uv + vec2(cos(a), sin(a)) * asp * rad, off);
          }
          col = acc / 9.0;
        }
      }
      // Vignettage doux.
      col *= mix(1.0, 0.62, smoothstep(0.06, 0.6, r2));
      gl_FragColor = vec4(col, 1.0);
      #include <tonemapping_fragment>
      // Grain de papier, animé très lentement (12 i/s) pour éviter le scintillement.
      float t = floor(uTime * 12.0);
      gl_FragColor.rgb += (hash(uv * uRes + t) - 0.5) * uGrain;
      // Encre qui se répand depuis un point (transition vers une fiche projet).
      if (uInk > 0.0) {
        vec2 p = (uv - uInkOrigin) * vec2(uRes.x / uRes.y, 1.0);
        float d = length(p);
        float n = noise(uv * 5.0 + uTime * 0.15) * 0.22 + noise(uv * 22.0) * 0.06;
        float edge = uInk * 2.2 - d + n - 0.12;
        float m = smoothstep(0.0, 0.012, edge);
        gl_FragColor.rgb = mix(gl_FragColor.rgb, uInkColor, m);
      }
      #include <colorspace_fragment>
    }`;

  const DUST_VERT = /* glsl */ `
    uniform float uTime;
    uniform float uSize;
    attribute float aSeed;
    varying float vAlpha;
    void main() {
      vec3 p = position;
      // dérive lente et indépendante pour chaque grain (le décor « respire »)
      p.x += sin(uTime * 0.11 + aSeed * 6.28) * 0.25;
      p.y = mod(p.y + uTime * (0.015 + aSeed * 0.02), 2.4);
      p.z += cos(uTime * 0.09 + aSeed * 12.0) * 0.25;
      vec4 mv = modelViewMatrix * vec4(p, 1.0);
      gl_Position = projectionMatrix * mv;
      gl_PointSize = uSize * (0.5 + aSeed) / -mv.z;
      // visible surtout dans le faisceau de la lampe, au-dessus du livre
      float beam = 1.0 - smoothstep(0.5, 1.4, length(p.xz - vec2(-0.6 + p.y * 0.45, 0.4 - p.y * 0.2)));
      vAlpha = smoothstep(0.0, 0.4, p.y) * (1.0 - smoothstep(1.8, 2.4, p.y)) * (0.14 + aSeed * 0.3) * beam;
    }`;
  const DUST_FRAG = /* glsl */ `
    varying float vAlpha;
    void main() {
      float d = length(gl_PointCoord - 0.5);
      if (d > 0.5) discard;
      gl_FragColor = vec4(1.0, 0.97, 0.9, vAlpha * smoothstep(0.5, 0.1, d));
    }`;

  /* ---------- Qualité ----------------------------------------------------- */
  function pickQuality() {
    let saved = null; try { saved = localStorage.getItem("calage-quality"); } catch (e) {}
    if (saved === "high" || saved === "low") return { tier: saved, auto: false };
    const coarse = matchMedia("(pointer: coarse)").matches;
    const weak = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4;
    return { tier: coarse || weak ? "low" : "high", auto: true };
  }

  function create(THREE, canvas) {
    const q = pickQuality();
    const reduced = C.utils.reducedMotion;
    const state = {
      tier: q.tier, autoQuality: q.auto, reduced,
      view: { x: 0, y: 0, w: 1, h: 1 },            // zone utile de l'écran (hors panneau)
      rig: { tx: 0.5, ty: 0, tz: 0.05, dist: 4.2, polar: 0.92, azim: 0 }, // caméra (sphérique)
      parallax: { x: 0, y: 0, tx: 0, ty: 0 }
    };

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: state.tier === "low", powerPreference: "high-performance" });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.toneMappingExposure = 1.0;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.autoUpdate = false; // ombres recalculées seulement quand quelque chose bouge
    renderer.shadowMap.type = state.tier === "high" ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 40);

    /* Lumières, bureau et feuille encrée : voir atelier.js (créé par boot.js). */

    /* Poussière dans le faisceau de la lampe (shader, animée sur le GPU). */
    let dust = null;
    const dustCount = 0; // la poussière dans le faisceau appartenait à l'atelier de nuit (abandonné)
    if (dustCount) {
      const pos = new Float32Array(dustCount * 3), seed = new Float32Array(dustCount), rr = C.utils.rng(11);
      for (let i = 0; i < dustCount; i++) { pos[i * 3] = (rr() - 0.5) * 5; pos[i * 3 + 1] = rr() * 2.4; pos[i * 3 + 2] = (rr() - 0.5) * 4; seed[i] = rr(); }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      geo.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
      dust = new THREE.Points(geo, new THREE.ShaderMaterial({
        uniforms: { uTime: { value: 0 }, uSize: { value: 34 * Math.min(devicePixelRatio, 2) } },
        vertexShader: DUST_VERT, fragmentShader: DUST_FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
      }));
      dust.frustumCulled = false;
      scene.add(dust);
    }

    /* Post-traitement : rendu dans une cible, puis shader plein écran. */
    let post = null;
    function buildPost() {
      const rt = new THREE.WebGLRenderTarget(2, 2, { samples: 4, type: THREE.HalfFloatType });
      const mat = new THREE.ShaderMaterial({
        uniforms: {
          tDiffuse: { value: rt.texture }, uRes: { value: new THREE.Vector2(1, 1) }, uTime: { value: 0 },
          uGrain: { value: 0.035 }, uShift: { value: 0.012 }, uBlur: { value: 0 }, uFocus: { value: new THREE.Vector2(0.5, 0.5) },
          uInk: { value: 0 }, uInkColor: { value: new THREE.Color("#3255a4") }, uInkOrigin: { value: new THREE.Vector2(0.5, 0.5) }
        },
        vertexShader: POST_VERT, fragmentShader: POST_FRAG, depthTest: false, depthWrite: false
      });
      const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
      quad.frustumCulled = false;
      const s = new THREE.Scene(); s.add(quad);
      return { rt, mat, scene: s, cam: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1) };
    }
    function setTier(tier) {
      state.tier = tier;
      const dpr = Math.min(devicePixelRatio || 1, tier === "high" ? 2 : 1.25);
      renderer.setPixelRatio(dpr);
      if (tier === "high" && !post) post = buildPost();
      if (tier === "low" && post) { post.rt.dispose(); post.mat.dispose(); post = null; }
      if (dust) dust.visible = tier === "high";
      resize();
    }

    /* ---------- Cadrage -------------------------------------------------- */
    const tmp = new THREE.Vector3();
    function applyCamera() {
      const g = state.rig, p = state.parallax;
      const polar = g.polar + p.y * 0.05, azim = g.azim + p.x * 0.07;
      camera.position.set(
        g.tx + g.dist * Math.sin(polar) * Math.sin(azim),
        g.ty + g.dist * Math.cos(polar),
        g.tz + g.dist * Math.sin(polar) * Math.cos(azim)
      );
      camera.lookAt(tmp.set(g.tx, g.ty, g.tz));
    }

    function resize() {
      if (typeof wake === "function") wake();
      const w = innerWidth, h = innerHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      // décale la projection pour centrer le livre dans la zone visible (hors panneau)
      const v = state.view;
      const cx = v.x + v.w / 2, cy = v.y + v.h / 2;
      camera.setViewOffset(w, h, w / 2 - cx, h / 2 - cy, w, h);
      camera.updateProjectionMatrix();
      if (post) {
        const pr = renderer.getPixelRatio();
        post.rt.setSize(Math.round(w * pr), Math.round(h * pr));
        post.mat.uniforms.uRes.value.set(w * pr, h * pr);
      }
    }

    /* Distance de caméra pour qu'une largeur donnée tienne dans la zone utile. */
    function fitDistance(width, depth) {
      // la projection couvre tout l'écran : on ramène le champ de vision à la seule zone libre
      const v = state.view, H = Math.max(1, innerHeight), t = Math.tan((camera.fov * Math.PI) / 360);
      const dW = (width / 2) / (t * (v.w / H));
      const dH = (depth / 2) / (t * (v.h / H));
      return Math.max(dW, dH) * 1.02;
    }

    /* ---------- Boucle ---------------------------------------------------- */
    /* Rendu à la demande : quand plus rien ne bouge depuis IDLE ms, on cesse
       de dessiner (batterie, ventilateur). Tout geste ou mouvement réveille. */
    const IDLE = 2500;
    const clock = new THREE.Clock();
    let elapsed = 0, onFrame = null, perf = { acc: 0, n: 0, checked: false };
    let lastActive = performance.now(), shadowFrames = 3, dof = 0;
    const lastCam = new THREE.Vector3();
    const wake = () => { lastActive = performance.now(); };
    ["pointermove", "pointerdown", "wheel", "keydown", "touchstart", "resize", "focusin"].forEach((ev) => addEventListener(ev, wake, { passive: true }));
    function frame(forced) {
      const raw = forced ?? clock.getDelta();
      const dt = Math.min(raw, 0.05);
      const tweening = B.tween.update(dt);
      // parallaxe douce suivant le pointeur
      const p = state.parallax;
      const pMoving = Math.abs(p.tx - p.x) + Math.abs(p.ty - p.y) > 0.0005;
      p.x += (p.tx - p.x) * Math.min(1, dt * 3); p.y += (p.ty - p.y) * Math.min(1, dt * 3);
      const moved = onFrame ? onFrame(dt, elapsed) : false;
      if (tweening || moved || pMoving) wake();
      if (moved) shadowFrames = 2; // la géométrie a bougé : les ombres doivent suivre
      if (forced === undefined && performance.now() - lastActive > IDLE) { clock.getDelta(); return; }
      elapsed += dt;
      if (shadowFrames > 0) { renderer.shadowMap.needsUpdate = true; shadowFrames--; }
      applyCamera();
      // vitesse de la caméra → profondeur de champ (seulement pendant les vrais déplacements)
      const speed = lastCam.distanceTo(camera.position) / Math.max(dt, 1e-3);
      lastCam.copy(camera.position);
      dof += (Math.min(1, Math.max(0, (speed - 0.25) * 0.5)) - dof) * Math.min(1, dt * 6);
      if (post) {
        post.mat.uniforms.uBlur.value = state.reduced ? 0 : dof * 0.0045;
        const v = state.view;
        post.mat.uniforms.uFocus.value.set((v.x + v.w / 2) / innerWidth, 1 - (v.y + v.h / 2) / innerHeight);
      }
      if (dust) dust.material.uniforms.uTime.value = elapsed;
      if (post) {
        post.mat.uniforms.uTime.value = elapsed;
        renderer.setRenderTarget(post.rt); renderer.render(scene, camera);
        renderer.setRenderTarget(null); renderer.render(post.scene, post.cam);
      } else {
        renderer.render(scene, camera);
      }
      // auto-déclassement : si la moyenne dépasse ~32 ms après la mise en route
      // (les images > 100 ms sont ignorées : onglet bridé ou en arrière-plan, pas un appareil lent)
      if (state.autoQuality && state.tier === "high" && elapsed > 3 && !perf.checked && forced === undefined && raw < 0.1) {
        perf.acc += raw; perf.n++;
        if (perf.n === 120) {
          perf.checked = true;
          if (perf.acc / perf.n > 0.032) { setTier("low"); B.events?.emit("quality", "low"); }
        }
      }
    }
    function start(cb) {
      onFrame = cb;
      renderer.setAnimationLoop(() => { if (!document.hidden) frame(); });
    }

    setTier(state.tier);
    addEventListener("resize", resize);

    return {
      THREE, renderer, scene, camera, state, resize, start, setTier, fitDistance, wake,
      refreshShadows() { shadowFrames = 2; wake(); },
      /* débogage : avance la scène de n images (utile quand l'onglet est bridé) */
      step(n = 1, dt = 1 / 60) { for (let i = 0; i < n; i++) frame(dt); },
      get post() { return post; },
      get elapsed() { return elapsed; }
    };
  }

  B.world = { create };
})();
