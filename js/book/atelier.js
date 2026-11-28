/* =====================================================================
   LE MONDE — « les encres vivantes » (voir docs/CONCEPT-ENCRES-VIVANTES.md)
   • Le livre est posé sur un CHAMP D'ENCRE infini : le sol se fond dans un
     fond de la même encre (brouillard). À chaque chapitre, la nouvelle encre
     se répand DEPUIS LE LIVRE en cercle, avec une ligne d'encre fraîche.
   • Le TITRE du chapitre se dresse derrière le livre : des lettres épaisses
     faites de plaques empilées (fausse extrusion, une seule texture par mot).
     À chaque chapitre, les plaques de l'ancien titre s'enfoncent dans l'encre
     et celles du nouveau tombent une à une, puis la plaque de couleur se cale.
   • Une lumière de studio (projecteur doux + ciel) au lieu de la lampe de nuit.
   API conservée : ink(hex, { instant, dir, poster }) ; lamp, hemi pour l'intro.
   ===================================================================== */
(function () {
  const C = window.CALAGE;
  const B = (C.book = C.book || {});

  /* Grain mat et marbrures d'encre riso (r = grain fin, g = marbrure large). */
  function risoTexture(THREE) {
    const S = 256, c = document.createElement("canvas"); c.width = c.height = S;
    const g = c.getContext("2d"), img = g.createImageData(S, S), r = C.utils.rng(29);
    const blob = new Float32Array(S * S);
    for (let k = 0; k < 60; k++) {
      const cx = r() * S, cy = r() * S, rad = 10 + r() * 40, v = r();
      for (let y = -rad; y < rad; y++) for (let x = -rad; x < rad; x++) {
        const d = Math.hypot(x, y) / rad; if (d > 1) continue;
        const i = ((Math.floor(cy + y) + S) % S) * S + ((Math.floor(cx + x) + S) % S);
        blob[i] += (1 - d * d) * (v - 0.5) * 0.5;
      }
    }
    for (let i = 0; i < S * S; i++) {
      img.data[i * 4] = 170 + r() * 85;
      img.data[i * 4 + 1] = Math.max(0, Math.min(255, 128 + blob[i] * 255));
      img.data[i * 4 + 2] = 255; img.data[i * 4 + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  }

  /* Couleur du fond (horizon) : l'encre, assombrie, pour que le sol s'y fonde. */
  function horizonOf(THREE, hex, out) {
    out.set(hex);
    const hsl = {}; out.getHSL(hsl);
    return out.setHSL(hsl.h, hsl.s * 0.9, hsl.l * (hsl.l > 0.8 ? 0.82 : 0.62));
  }

  function create(world) {
    const { THREE, scene, state, renderer } = world;
    const high = state.tier === "high";
    const tw = B.tween;
    const reduced = state.reduced;

    /* ---- Lumière de studio ---------------------------------------------- */
    const hemi = new THREE.HemisphereLight(0xffffff, 0x8a8478, 1.05);
    const lamp = new THREE.SpotLight(0xfff6ea, 70, 22, 0.95, 1, 1.25);
    lamp.position.set(-2.2, 5.2, 2.4);
    lamp.target.position.set(0.15, 0, 0);
    lamp.castShadow = true;
    lamp.shadow.mapSize.set(high ? 2048 : 1024, high ? 2048 : 1024);
    lamp.shadow.camera.near = 2; lamp.shadow.camera.far = 12;
    lamp.shadow.bias = -0.0003; lamp.shadow.normalBias = 0.012;
    lamp.shadow.radius = 4;
    const moon = new THREE.DirectionalLight(0xffffff, 0.35); // contre-jour doux, sans ombre
    moon.position.set(2.6, 2.2, -3.2);
    scene.add(hemi, lamp, lamp.target, moon);

    /* ---- Le champ d'encre ------------------------------------------------ */
    const sky = new THREE.Color("#141216"), skyA = new THREE.Color("#141216"), skyB = new THREE.Color("#141216");
    scene.background = sky;
    scene.fog = new THREE.Fog(sky, 7, 19);
    const riso = risoTexture(THREE);
    const U = {
      uInkA: { value: new THREE.Color("#141216") }, uInkB: { value: new THREE.Color("#141216") },
      uSweep: { value: 1 }, uOrigin: { value: new THREE.Vector2(0.2, 0) }, uRise: { value: riso }
    };
    const floorMat = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.92 });
    floorMat.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, U);
      sh.vertexShader = sh.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec2 vFloor;")
        .replace("#include <worldpos_vertex>", "#include <worldpos_vertex>\nvFloor = (modelMatrix * vec4(position, 1.0)).xz;");
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <common>", `#include <common>
          varying vec2 vFloor; uniform vec3 uInkA; uniform vec3 uInkB; uniform float uSweep; uniform vec2 uOrigin; uniform sampler2D uRise;
          float gWet = 0.0;`)
        .replace("#include <map_fragment>", `#include <map_fragment>
          vec4 rz = texture2D(uRise, vFloor * 0.32);
          vec4 rz2 = texture2D(uRise, vFloor * 0.07 + 0.3);
          // l'encre se répand en cercle depuis le livre, avec un bord irrégulier
          float d = length(vFloor - uOrigin);
          float edge = uSweep * 7.0 - 0.3 + (rz2.g - 0.5) * 0.5 + (rz.g - 0.5) * 0.1;
          float k = smoothstep(edge + 0.05, edge - 0.05, d);
          vec3 ink = mix(uInkA, uInkB, k);
          gWet = smoothstep(0.35, 0.0, abs(d - edge)) * step(0.001, uSweep) * step(uSweep, 0.999);
          float grain = rz.r - 0.83;
          diffuseColor.rgb = ink * (0.92 + (rz.g - 0.5) * 0.16 + (rz2.g - 0.5) * 0.12 + grain * 0.35) * (1.0 - gWet * 0.22);`)
        .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.3, gWet);");
    };
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), floorMat);
    floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true;
    scene.add(floor);

    /* ---- Le pays plié : le monde autour du livre (monde.js) ---------------- */
    const monde = B.monde ? B.monde.create(world, U) : null;

    /* ---- Le titre dans l'espace ------------------------------------------- */
    const LAYERS = high ? 11 : 7, GAP = 0.017, TITLE_H = 0.66, MAX_W = 3.15, TITLE_Z = -0.98;
    let title = null;               // { group, layers, ghost, tex, geo, mats }
    const font = () => (B.FONT && B.FONT.display) || '"Bricolage Grotesque", sans-serif';
    function wordTexture(word) {
      const fs = 300, c = document.createElement("canvas"), g = c.getContext("2d");
      g.font = `800 ${fs}px ${font()}`; try { g.fontStretch = "condensed"; } catch (e) {}
      g.letterSpacing = `${-fs * 0.035}px`;
      const w = Math.ceil(g.measureText(word).width + fs * 0.12);
      c.width = Math.min(2048, w); c.height = Math.round(fs * 1.02);
      const k = c.width / w;
      g.font = `800 ${fs * k}px ${font()}`; try { g.fontStretch = "condensed"; } catch (e) {}
      g.letterSpacing = `${-fs * k * 0.035}px`;
      g.fillStyle = "#fff"; g.textBaseline = "alphabetic"; g.textAlign = "center";
      g.fillText(word, c.width / 2, c.height * 0.86);
      const t = new THREE.CanvasTexture(c);
      t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      return { t, aspect: c.width / c.height };
    }
    function buildTitle(word, inkHex, accentHex, scale = 1) {
      const { t, aspect } = wordTexture(word.toUpperCase());
      let h = TITLE_H * scale, w = h * aspect;
      if (w > MAX_W * scale) { w = MAX_W * scale; h = w / aspect; }
      const geo = new THREE.PlaneGeometry(w, h); geo.translate(0, h / 2 - h * 0.12, 0);
      const side = new THREE.Color(inkHex); { const hsl = {}; side.getHSL(hsl); side.setHSL(hsl.h, Math.min(1, hsl.s * 1.05), hsl.l * 0.5); }
      const mk = (color) => new THREE.MeshBasicMaterial({ map: t, color, alphaTest: 0.5, fog: true });
      const mSide = mk(side), mFront = mk(new THREE.Color("#17161a")), mGhost = mk(new THREE.Color(accentHex));
      const group = new THREE.Group();
      const layers = [];
      for (let i = LAYERS - 1; i >= 0; i--) {
        const m = new THREE.Mesh(geo, i === 0 ? mFront : mSide);
        m.position.z = -i * GAP; m.userData.base = -i * GAP;
        group.add(m); layers.push(m);
      }
      // la plaque de couleur, hors repérage, qui se cale sur la face avant
      const ghost = new THREE.Mesh(geo, mGhost);
      ghost.position.set(0.05, 0.03, -GAP * 0.5);
      group.add(ghost);
      group.position.z = TITLE_Z;
      group.rotation.x = -0.32; // les lettres se penchent un peu en arrière, vers le regard plongeant
      scene.add(group);
      return { group, layers, ghost, tex: t, geo, mats: [mSide, mFront, mGhost], h };
    }
    function disposeTitle(T) {
      scene.remove(T.group); T.geo.dispose(); T.tex.dispose(); T.mats.forEach((m) => m.dispose());
    }
    function setTitle(word, inkHex, accentHex, x, instant, scale) {
      const old = title;
      title = buildTitle(word, inkHex, accentHex, scale);
      title.group.position.x = x;
      const L = title.layers;
      if (instant || reduced) {
        if (old) disposeTitle(old);
        title.ghost.position.set(0.012, 0.008, -GAP * 0.5);
        world.refreshShadows();
        return;
      }
      // l'ancien titre s'enfonce dans l'encre, plaque par plaque
      if (old) old.layers.concat(old.ghost).forEach((m, i) => tw.to(m.position, { y: -old.h * 1.15 }, { dur: 0.55, ease: "in", delay: i * 0.018, onComplete: i === old.layers.length ? () => disposeTitle(old) : null }));
      // le nouveau tombe : les plaques du fond d'abord, la face noire en dernier
      L.forEach((m, i) => { m.position.y = 2.6; tw.to(m.position, { y: 0 }, { dur: 0.62, ease: "back", delay: 0.35 + i * 0.045 }); });
      const g = title.ghost; g.position.y = 2.6;
      tw.to(g.position, { y: 0.03 }, {
        dur: 0.62, ease: "back", delay: 0.35 + L.length * 0.045,
        // posée, la plaque de couleur glisse en repérage : « clac »
        onComplete: () => tw.to(g.position, { x: 0.012, y: 0.008 }, { dur: 0.7, ease: "expoOut", delay: 0.12, onComplete: () => B.sound?.clac?.() })
      });
    }
    /* Le haut des lettres (où se perche le Calé du chapitre), en tenant compte de l'inclinaison. */
    function titleTop() {
      if (!title) return null;
      const top = title.h * 0.72, a = title.group.rotation.x;
      return { x: title.group.position.x, y: top * Math.cos(a), z: TITLE_Z + top * Math.sin(a) + 0.03, w: title.geo.parameters.width };
    }

    /* ---- Passe d'encre -------------------------------------------------- */
    const pass = { v: 1 };
    function ink(hex, { instant = false, poster = null, origin = null, accent = "#ff48b0" } = {}) {
      U.uInkA.value.copy(U.uInkB.value);
      U.uInkB.value.set(hex);
      skyA.copy(sky); horizonOf(THREE, hex, skyB);
      if (origin) U.uOrigin.value.set(origin.x, origin.z);
      if (poster) setTitle(poster.word, hex, poster.accent || accent, poster.x ?? 0, instant, poster.scale || 1);
      if (monde) monde.ink(hex, { instant, origin: origin || { x: 0, z: 0 } });
      if (instant || reduced) {
        pass.v = 1; U.uSweep.value = 1; U.uInkA.value.copy(U.uInkB.value); sky.copy(skyB); scene.fog.color.copy(sky);
        return;
      }
      tw.kill(pass);
      pass.v = 0; U.uSweep.value = 0;
      tw.to(pass, { v: 1 }, {
        dur: 1.8, ease: "inOut",
        onUpdate: () => {
          U.uSweep.value = pass.v;
          sky.copy(skyA).lerp(skyB, Math.min(1, pass.v * 1.6)); scene.fog.color.copy(sky);
        }
      });
    }

    return { lamp, hemi, moon, floor, ink, titleTop, monde, get title() { return title; } };
  }

  B.atelier = { create };
})();
