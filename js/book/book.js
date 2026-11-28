/* =====================================================================
   BOOK — le livre pop-up.
   • Chaque feuille est une bande courbe recalculée quand elle tourne
     (la page « traîne » et se cambre comme du vrai papier).
   • Les éléments pop-up (« flats ») sont des cartons recto-verso articulés
     sur une charnière : leur angle dépend UNIQUEMENT de l'ouverture de la
     double page. Une ombre de contact s'assombrit à leur pied quand ils
     se lèvent.
   • Les pages ne sont imprimées qu'au moment où l'on s'en approche
     (printSpread) : chargement plus rapide, moins de mémoire graphique.
   • update() renvoie true si quelque chose a bougé : le moteur ne
     redessine (et ne recalcule les ombres) que dans ce cas.
   Repère : dos du livre sur l'axe Z (x = 0), table en y = 0,
   le lecteur est du côté +z.
   ===================================================================== */
(function () {
  const C = window.CALAGE;
  const B = (C.book = C.book || {});

  const W = 1, H = 1.42;          // format d'une page
  const SEG = 28;                 // segments de courbure d'une feuille (dos → bord)
  const ROWS = 10;                // rangées (haut → bas de page) : permet la courbure en diagonale
  const CURL_R = 0.3;             // rayon du cylindre autour duquel la feuille s'enroule
  const GAP = 0.0045;             // épaisseur visuelle entre feuilles
  const BOARD = 0.022;            // épaisseur de la couverture arrière
  const BLOCK = 0.03;             // épaisseur totale du bloc de pages
  const PAPER_VERSO = "#efe8dc";  // dos des cartons pop-up

  /* Relief du papier : carte de normales générée une fois (fibres + grain). */
  function paperNormalMap(THREE) {
    const S = 256, h = new Float32Array(S * S), r = C.utils.rng(17);
    for (let i = 0; i < S * S; i++) h[i] = r() * 0.6;
    for (let k = 0; k < 900; k++) { // fibres : traits courts un peu plus hauts
      let x = r() * S, y = r() * S; const a = r() * Math.PI, l = 4 + r() * 12;
      for (let s = 0; s < l; s++) { h[((Math.floor(y) + S) % S) * S + ((Math.floor(x) + S) % S)] += 0.5; x += Math.cos(a); y += Math.sin(a); }
    }
    const c = document.createElement("canvas"); c.width = c.height = S;
    const g = c.getContext("2d"), img = g.createImageData(S, S);
    const at = (x, y) => h[((y + S) % S) * S + ((x + S) % S)];
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const dx = at(x + 1, y) - at(x - 1, y), dy = at(x, y + 1) - at(x, y - 1);
      const nx = -dx, ny = -dy, nz = 2.2, l = Math.hypot(nx, ny, nz), o = (y * S + x) * 4;
      img.data[o] = (nx / l * 0.5 + 0.5) * 255; img.data[o + 1] = (ny / l * 0.5 + 0.5) * 255; img.data[o + 2] = (nz / l * 0.5 + 0.5) * 255; img.data[o + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(5, 7);
    return t;
  }

  /* Dégradé d'ombre de contact (noir, alpha maximal sur la ligne de charnière). */
  function contactTexture(THREE) {
    const c = document.createElement("canvas"); c.width = 128; c.height = 64;
    const g = c.getContext("2d");
    const v = g.createLinearGradient(0, 0, 0, 64);
    v.addColorStop(0, "rgba(255,255,255,0)"); v.addColorStop(0.5, "rgba(255,255,255,1)"); v.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = v; g.fillRect(0, 0, 128, 64);
    g.globalCompositeOperation = "destination-in";
    const hz = g.createLinearGradient(0, 0, 128, 0);
    hz.addColorStop(0, "rgba(0,0,0,0)"); hz.addColorStop(0.15, "rgba(0,0,0,1)"); hz.addColorStop(0.85, "rgba(0,0,0,1)"); hz.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = hz; g.fillRect(0, 0, 128, 64);
    return new THREE.CanvasTexture(c);
  }

  function create(world, spec) {
    const { THREE, scene, renderer } = world;
    const N = spec.faces.length;  // feuilles tournantes (la 1re = couverture)
    const root = new THREE.Group();
    scene.add(root);
    const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const texByCanvas = new Map();
    const normalMap = paperNormalMap(THREE);
    const nScale = new THREE.Vector2(0.28, 0.28);

    /* Une source de page est soit un canvas, soit { lazy, draw() } imprimé plus tard. */
    const placeholder = (() => { const c = B.draw.canvas(32, 46), g = c.getContext("2d"); g.fillStyle = B.INK.paper; g.fillRect(0, 0, 32, 46); return c; })();
    function tex(src, mirror) {
      const lazy = src && src.lazy;
      const t = new THREE.CanvasTexture(lazy ? (src.canvas || placeholder) : src);
      t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAniso;
      if (mirror) { t.wrapS = THREE.RepeatWrapping; t.repeat.x = -1; t.offset.x = 1; }
      if (lazy) (src.textures = src.textures || []).push(t);
      else { if (!texByCanvas.has(src)) texByCanvas.set(src, []); texByCanvas.get(src).push(t); }
      return t;
    }
    function printSource(src) {
      if (!src || !src.lazy || src.canvas) return false;
      src.canvas = src.draw();
      // la taille change (gabarit → page) : WebGL2 a alloué la texture à sa première taille,
      // il faut la libérer pour qu'elle soit recréée aux bonnes dimensions
      (src.textures || []).forEach((t) => { t.dispose(); t.image = src.canvas; t.needsUpdate = true; });
      return true;
    }
    const paperMat = (map, side) => new THREE.MeshStandardMaterial({ map, side, roughness: 0.9, metalness: 0, normalMap, normalScale: nScale });

    /* ---------- Volumes fixes : couverture arrière, blocs de pages, dos ---- */
    const cloth = new THREE.MeshStandardMaterial({ color: spec.clothColor, roughness: 0.78, normalMap, normalScale: new THREE.Vector2(0.6, 0.6) });
    const backBoard = new THREE.Mesh(new THREE.BoxGeometry(W + 0.04, BOARD, H + 0.05), cloth);
    backBoard.position.set(W / 2 + 0.01, BOARD / 2, 0);
    backBoard.castShadow = backBoard.receiveShadow = true;
    root.add(backBoard);

    // tranche de pages : fines lignes irrégulières
    const edgeC = B.draw.canvas(64, 128), eg = edgeC.getContext("2d"), er = C.utils.rng(9);
    eg.fillStyle = "#efe9de"; eg.fillRect(0, 0, 64, 128);
    for (let y = 0; y < 128; y += 2) { eg.fillStyle = `rgba(90,78,58,${0.08 + er() * 0.16})`; eg.fillRect(0, y, 64, 1); }
    const edgeTex = new THREE.CanvasTexture(edgeC); edgeTex.colorSpace = THREE.SRGBColorSpace;
    const blockMat = new THREE.MeshStandardMaterial({ map: edgeTex, roughness: 0.95 });
    const blockGeo = new THREE.BoxGeometry(W - 0.01, 1, H - 0.01);
    const blockR = new THREE.Mesh(blockGeo, blockMat), blockL = new THREE.Mesh(blockGeo, blockMat);
    blockR.castShadow = blockL.castShadow = blockR.receiveShadow = blockL.receiveShadow = true;
    root.add(blockR, blockL);

    const spine = new THREE.Mesh(new THREE.BoxGeometry(0.03, 1, H + 0.05), cloth);
    spine.castShadow = true;
    root.add(spine);

    /* ---------- Signet ----------------------------------------------------
       Un ruban de satin cousu au dos : il sort du pied du livre, dans la
       gouttière, glisse sur la tranche et se pose sur la table, extrémité
       coupée en queue d'aronde. Trois colonnes de sommets (bord, milieu,
       bord) pour pouvoir entailler la pointe. */
    const ribbon = (() => {
      const pts = [
        [0.012, 0.03, H / 2 - 0.12], [0.014, 0.03, H / 2 - 0.02], [0.018, 0.024, H / 2 + 0.02],
        [0.024, 0.01, H / 2 + 0.055], [0.034, 0.0055, H / 2 + 0.1], [0.065, 0.005, H / 2 + 0.18],
        [0.1, 0.005, H / 2 + 0.26], [0.12, 0.005, H / 2 + 0.33]
      ].map((p) => new THREE.Vector3(...p));
      const curve = new THREE.CatmullRomCurve3(pts, false, "centripetal");
      const NS = 48, half = 0.017, pos = [], uv = [], idx = [];
      const up = new THREE.Vector3(0, 1, 0), side = new THREE.Vector3(), tan = new THREE.Vector3();
      for (let i = 0; i <= NS; i++) {
        const t = i / NS, p = curve.getPoint(t);
        curve.getTangent(t, tan);
        side.crossVectors(tan, up).normalize();
        if (side.lengthSq() < 0.5) side.set(1, 0, 0);
        const notch = i === NS ? 0.045 : 0; // queue d'aronde : le milieu de la pointe recule
        const mid = p.clone().addScaledVector(tan, -notch);
        [p.clone().addScaledVector(side, half), mid, p.clone().addScaledVector(side, -half)].forEach((q, c) => { pos.push(q.x, q.y, q.z); uv.push(c / 2, t); });
        if (i < NS) { const o = i * 3; idx.push(o, o + 3, o + 1, o + 1, o + 3, o + 4, o + 1, o + 4, o + 2, o + 2, o + 4, o + 5); }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(idx); g.computeVertexNormals();
      // satin : un rouge garance profond, reflet doux, visible sur toutes les encres
      const m = new THREE.MeshStandardMaterial({ color: "#7d1426", roughness: 0.38, metalness: 0.05, side: THREE.DoubleSide });
      const mesh = new THREE.Mesh(g, m);
      mesh.castShadow = true; mesh.receiveShadow = true;
      root.add(mesh);
      return mesh;
    })();

    /* ---------- Feuilles ------------------------------------------------ */
    /* Grille (SEG+1) × (ROWS+1). Rangée 0 = haut de page (z = -H/2). */
    function makeGrid() {
      const g = new THREE.BufferGeometry();
      const n = (SEG + 1) * (ROWS + 1);
      g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
      g.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
      const uv = new Float32Array(n * 2), idx = [];
      for (let j = 0; j <= ROWS; j++) for (let k = 0; k <= SEG; k++) {
        const o = j * (SEG + 1) + k;
        uv[o * 2] = k / SEG; uv[o * 2 + 1] = 1 - j / ROWS;
        if (j < ROWS && k < SEG) { const a = o, b = o + SEG + 1, c = o + 1, d = b + 1; idx.push(a, b, c, c, b, d); }
      }
      g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
      g.setIndex(idx);
      return g;
    }

    /* Papier d'une feuille : l'autre face transparaît légèrement, et beaucoup
       plus quand la lampe éclaire la feuille par derrière (page soulevée). */
    function leafMaterial(map, side, show) {
      const m = paperMat(map, side);
      m.onBeforeCompile = (sh) => {
        sh.uniforms.uShow = { value: show };
        sh.fragmentShader = sh.fragmentShader
          .replace("#include <common>", "#include <common>\nuniform sampler2D uShow;\nvec3 gShow = vec3(1.0);")
          .replace("#include <map_fragment>", `#include <map_fragment>
            gShow = texture2D(uShow, vec2(1.0 - vMapUv.x, vMapUv.y)).rgb; // verso vu par transparence (inversé)
            diffuseColor.rgb *= mix(vec3(1.0), gShow, 0.06);`)
          .replace("#include <lights_fragment_end>", `#include <lights_fragment_end>
            #if NUM_SPOT_LIGHTS > 0
              vec3 Lb = normalize(spotLights[0].position + vViewPosition);
              float back = max(dot(-normal, Lb), 0.0);
              reflectedLight.directDiffuse += diffuseColor.rgb * mix(vec3(1.0), gShow, 0.6) * spotLights[0].color * back * 0.2;
            #endif`);
      };
      return m;
    }

    const leaves = [];
    function makeLeaf(i, face, opts = {}) {
      const width = opts.width || W, height = opts.height || H, thick = opts.thick || 0.0016;
      const gF = makeGrid(), gB = makeGrid();
      const tFront = tex(face.front), tBack = tex(face.back, true);
      const rigid = (opts.bend ?? 1) === 0;
      const front = new THREE.Mesh(gF, rigid ? paperMat(tFront, THREE.FrontSide) : leafMaterial(tFront, THREE.FrontSide, tBack));
      const back = new THREE.Mesh(gB, rigid ? paperMat(tBack, THREE.BackSide) : leafMaterial(tBack, THREE.BackSide, tFront));
      front.castShadow = back.castShadow = front.receiveShadow = back.receiveShadow = true;
      front.frustumCulled = back.frustumCulled = false;
      const group = new THREE.Group(); group.add(front, back); root.add(group);
      const rows = Array.from({ length: ROWS + 1 }, () => ({ px: new Float32Array(SEG + 1), py: new Float32Array(SEG + 1), ang: new Float32Array(SEG + 1) }));
      const leaf = {
        i, theta: 0, dir: 1, width, height, thick, bend: opts.bend ?? 1, fixed: !!opts.fixed, rigid,
        curl: 0, curlT: 0, grab: 0.55, dragging: false,   // coin soulevé (0..1), côté saisi (-1 haut … +1 bas)
        front, back, group, flats: [], extras: [], rows,
        mid: new Float32Array((SEG + 1) * (ROWS + 1) * 3), lastKey: NaN
      };
      front.userData.leaf = back.userData.leaf = leaf;
      if (opts.board) { // couverture rigide : tranche visible
        const edge = new THREE.Mesh(new THREE.BoxGeometry(width - 0.004, thick * 0.92, height - 0.004), cloth);
        edge.castShadow = true;
        leaf.extras.push({ obj: edge, s: 0.5, offN: 0, z: 0, kind: "center" });
        group.add(edge);
      }
      leaves.push(leaf);
      return leaf;
    }

    // Feuilles tournantes (0 = couverture), puis la page de fond fixe.
    spec.faces.forEach((face, i) => makeLeaf(i, face, i === 0 ? { width: W + 0.03, height: H + 0.05, thick: 0.02, bend: 0, board: true } : {}));
    const base = makeLeaf(N, { front: spec.base, back: spec.base }, { fixed: true, bend: 0 });

    /* Pages d'une double page k (0 = couverture). */
    function spreadSources(k) {
      if (k <= 0) return [spec.faces[0].front];
      return [spec.faces[k - 1].back, k < N ? spec.faces[k].front : spec.base];
    }
    /* Imprime les pages de la double page k si ce n'est pas déjà fait. */
    function printSpread(k) {
      let printed = false;
      spreadSources(Math.max(0, Math.min(N, k))).forEach((s) => { printed = printSource(s) || printed; });
      return printed;
    }

    /* ---------- Hauteurs de repos (le bloc se répartit gauche/droite) --- */
    const heights = { left: 0, right: 0 };
    function turnedFraction() { let f = 0; for (let i = 0; i < N; i++) f += leaves[i].theta / Math.PI; return f / N; }
    function restY(i, side) {
      if (i === N) return BOARD + heights.right;
      const cover = leaves[0].thick / 2;
      return side === "right"
        ? BOARD + heights.right + (N - i) * GAP + (i === 0 ? cover : 0)
        : BOARD + heights.left + (i + 1) * GAP + (i === 0 ? cover : cover * 2);
    }

    /* ---------- Courbure d'une feuille ------------------------------------ */
    /* Chaque rangée est intégrée le long de la feuille. Trois effets s'additionnent :
       θ       : rotation autour du dos ;
       bend    : la feuille traîne derrière son mouvement ;
       curl    : au-delà d'une ligne de pli en DIAGONALE (plus près du coin saisi),
                 la feuille s'enroule autour d'un cylindre de rayon CURL_R. */
    function layout(leaf) {
      const th = leaf.theta, t = th / Math.PI;
      const hy = restY(leaf.i, "right") * (1 - t) + restY(leaf.i, "left") * t;
      const c = leaf.rigid ? 0 : Math.min(1, Math.max(leaf.curl, 0.42 * Math.sin(th)));
      const g = leaf.grab, dir = leaf.dir;
      const key = th * 1.7 + hy * 7.3 + c * 13.1 + g * 17.9 + dir * 19.3;
      if (key === leaf.lastKey) return false;
      leaf.lastKey = key;
      const bend = -0.55 * Math.sin(th) * dir * leaf.bend * (1 - c * 0.7);
      const ds = leaf.width / SEG, maxCurl = Math.PI * 0.5 * c; // un quart de tour au plus : une page, pas un rouleau
      for (let j = 0; j <= ROWS; j++) {
        const vn = -1 + (2 * j) / ROWS, row = leaf.rows[j];
        const fold = 1 - c * (0.42 + 0.42 * vn * g); // pli en diagonale, concentré vers le coin saisi
        let x = 0, y = hy;
        row.px[0] = 0; row.py[0] = hy; row.ang[0] = th;
        for (let k = 1; k <= SEG; k++) {
          const s = k / SEG;
          const extra = c > 0 ? Math.min(Math.max(0, s - fold) * leaf.width / CURL_R, maxCurl) : 0;
          const a = th + bend * s * s + extra * dir;
          x += Math.cos(a) * ds; y += Math.sin(a) * ds;
          row.px[k] = x; row.py[k] = Math.max(y, 0.001); row.ang[k] = a;
        }
      }
      writeGrid(leaf);
      return true;
    }
    /* Positions de la surface médiane, normales par différences finies,
       puis recto et verso décalés de ± l'épaisseur. */
    function writeGrid(leaf) {
      const M = leaf.mid, h2 = leaf.height / 2, S1 = SEG + 1;
      for (let j = 0; j <= ROWS; j++) {
        const z = -h2 + (2 * h2 * j) / ROWS, row = leaf.rows[j];
        for (let k = 0; k <= SEG; k++) { const o = (j * S1 + k) * 3; M[o] = row.px[k]; M[o + 1] = row.py[k]; M[o + 2] = z; }
      }
      const pf = leaf.front.geometry.attributes.position.array, nf = leaf.front.geometry.attributes.normal.array;
      const pb = leaf.back.geometry.attributes.position.array, nb = leaf.back.geometry.attributes.normal.array;
      const off = leaf.thick / 2;
      for (let j = 0; j <= ROWS; j++) for (let k = 0; k <= SEG; k++) {
        const o = (j * S1 + k) * 3;
        const k0 = (j * S1 + Math.max(0, k - 1)) * 3, k1 = (j * S1 + Math.min(SEG, k + 1)) * 3;
        const j0 = (Math.max(0, j - 1) * S1 + k) * 3, j1 = (Math.min(ROWS, j + 1) * S1 + k) * 3;
        const tx = M[k1] - M[k0], ty = M[k1 + 1] - M[k0 + 1], tz = M[k1 + 2] - M[k0 + 2];
        const zx = M[j1] - M[j0], zy = M[j1 + 1] - M[j0 + 1], zz = M[j1 + 2] - M[j0 + 2];
        let nx = zy * tz - zz * ty, ny = zz * tx - zx * tz, nz = zx * ty - zy * tx; // (Z × T) : +y à plat
        const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
        pf[o] = M[o] + nx * off; pf[o + 1] = M[o + 1] + ny * off; pf[o + 2] = M[o + 2] + nz * off;
        pb[o] = M[o] - nx * off; pb[o + 1] = M[o + 1] - ny * off; pb[o + 2] = M[o + 2] - nz * off;
        nf[o] = nb[o] = nx; nf[o + 1] = nb[o + 1] = ny; nf[o + 2] = nb[o + 2] = nz;
      }
      [leaf.front.geometry, leaf.back.geometry].forEach((g) => {
        g.attributes.position.needsUpdate = true; g.attributes.normal.needsUpdate = true; g.computeBoundingSphere();
      });
    }
    /* Repère de la feuille au point (s, z) : s = 0 dos → 1 bord (au-delà : intercalaires). */
    function frameAt(leaf, s, z = 0) {
      const jf = Math.min(ROWS, Math.max(0, (z / leaf.height + 0.5) * ROWS));
      const j0 = Math.min(ROWS - 1, Math.floor(jf)), w = jf - j0;
      const f = Math.min(1, Math.max(0, s)) * SEG, k = Math.min(SEG - 1, Math.floor(f)), u = f - k;
      const at = (row) => ({
        x: row.px[k] + (row.px[k + 1] - row.px[k]) * u,
        y: row.py[k] + (row.py[k + 1] - row.py[k]) * u,
        a: row.ang[k] + (row.ang[k + 1] - row.ang[k]) * u
      });
      const A = at(leaf.rows[j0]), Bq = at(leaf.rows[j0 + 1]);
      const x = A.x + (Bq.x - A.x) * w, y = A.y + (Bq.y - A.y) * w, a = A.a + (Bq.a - A.a) * w;
      const ex = Math.max(0, s - 1) * leaf.width;
      return { x: x + Math.cos(a) * ex, y: y + Math.sin(a) * ex, a };
    }

    /* ---------- Éléments pop-up ------------------------------------------ */
    const flats = [], interactive = [];
    const vX = new THREE.Vector3(), vY = new THREE.Vector3(), vZ = new THREE.Vector3(), vN = new THREE.Vector3(), vT = new THREE.Vector3();
    const ZUP = new THREE.Vector3(0, 0, -1);
    const contactMap = contactTexture(THREE);
    const contactGeo = new THREE.PlaneGeometry(1, 1);
    const versoColor = new THREE.Color(PAPER_VERSO);

    function addFlat(f) {
      // f : { spread, page:'left'|'right', s, v, w, h, canvas, lean, delay, action, group, order, fold }
      const leaf = f.page === "left" ? leaves[f.spread - 1] : leaves[f.spread] || base;
      const side = f.page === "left" ? -1 : 1;
      const geo = new THREE.PlaneGeometry(f.w, f.h); geo.translate(0, f.h / 2, 0);
      const map = tex(f.canvas);
      // recto : l'impression, bords lissés (alpha-to-coverage avec l'anticrénelage)
      const mat = new THREE.MeshStandardMaterial({ map, roughness: 0.88, alphaTest: 0.5, alphaToCoverage: true, side: THREE.FrontSide, normalMap, normalScale: nScale });
      /* Le calage au survol (affiches de projets) : au repos, l'affiche n'est
         imprimée que sur UNE plaque, à l'encre de sa discipline, un peu hors
         repérage ; quand on s'en approche, les autres plaques tombent en place
         et la pleine couleur apparaît. uReg : 0 = une plaque, 1 = calée. */
      const uReg = { value: 1 };
      if (f.plate) {
        const uPlate = { value: new THREE.Color(f.plate) };
        mat.onBeforeCompile = (sh) => {
          sh.uniforms.uReg = uReg; sh.uniforms.uPlate = uPlate;
          sh.fragmentShader = sh.fragmentShader
            .replace("#include <common>", "#include <common>\nuniform float uReg; uniform vec3 uPlate;")
            .replace("#include <map_fragment>", `#include <map_fragment>
              vec4 offT = texture2D(map, vMapUv + vec2(0.014, -0.01) * (1.0 - uReg));
              float lum = dot(offT.rgb, vec3(0.299, 0.587, 0.114));
              vec3 onePlate = mix(uPlate, vec3(0.93, 0.91, 0.87), smoothstep(0.18, 0.92, lum));
              diffuseColor.rgb = mix(onePlate, diffuseColor.rgb, uReg);`);
        };
      }
      const mesh = new THREE.Mesh(geo, mat);
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.matrixAutoUpdate = false;
      // verso : même découpe, papier uni (plus d'impression en miroir), légèrement en retrait = épaisseur
      const vmat = new THREE.MeshStandardMaterial({ map, roughness: 0.92, alphaTest: 0.5, alphaToCoverage: true, side: THREE.BackSide, normalMap, normalScale: nScale });
      vmat.onBeforeCompile = (sh) => {
        sh.uniforms.uVerso = { value: versoColor };
        sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nuniform vec3 uVerso;")
          .replace("#include <map_fragment>", "#include <map_fragment>\ndiffuseColor.rgb = uVerso;");
      };
      const verso = new THREE.Mesh(geo, vmat);
      verso.position.z = -0.0022;
      verso.castShadow = verso.receiveShadow = true;
      mesh.add(verso);
      root.add(mesh);
      // ombre de contact au pied du carton
      const contact = new THREE.Mesh(contactGeo, new THREE.MeshBasicMaterial({
        color: 0x000000, map: contactMap, transparent: true, depthWrite: false, opacity: 0,
        polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2
      }));
      contact.matrixAutoUpdate = false;
      contact.renderOrder = 1;
      root.add(contact);
      const flat = Object.assign({ lean: 1, delay: 0, order: flats.length % 7, fold: -1 }, f, {
        leaf, side, mesh, contact, hover: 0, hoverT: 0, show: 1, showT: 1, phi: 0,
        uReg, reg: f.plate ? 0 : 1, regT: f.plate ? 0 : 1,   // calage au survol
        sway: 0, swayV: 0, swayT: 0, kick: 0                   // ressort : le carton réagit au curseur
      });
      uReg.value = flat.reg;
      mesh.userData.flat = flat;
      flats.push(flat);
      if (f.action) interactive.push(mesh);
      return flat;
    }

    function openingOf(k) {
      if (k < 1 || k > N) return 0;
      const left = leaves[k - 1].theta, right = k < N ? leaves[k].theta : 0;
      return Math.max(0, left - right);
    }
    const ease = B.tween.ease;
    const settled = (a, b) => Math.abs(a - b) < 0.0005;
    function placeFlat(fl, dt) {
      let moving = !settled(fl.hover, fl.hoverT) || !settled(fl.show, fl.showT);
      fl.hover += (fl.hoverT - fl.hover) * Math.min(1, dt * 10);
      fl.show += (fl.showT - fl.show) * Math.min(1, dt * 5);
      // calage : les plaques tombent vite en repérage (0,25 s), l'encre « sèche » plus lentement en repartant
      if (!settled(fl.reg, fl.regT)) {
        fl.reg += (fl.regT - fl.reg) * Math.min(1, dt * (fl.regT > fl.reg ? 9 : 2.6));
        fl.uReg.value = fl.reg; moving = true;
      }
      // ressort amorti (léger dépassement, puis il se pose) : le carton se penche quand le
      // curseur passe près de lui, et vacille si le curseur passe vite
      const dts = Math.min(dt, 1 / 30);
      fl.swayV += ((fl.swayT - fl.sway) * 70 - fl.swayV * 9) * dts + fl.kick; fl.kick = 0;
      fl.sway += fl.swayV * dts;
      if (Math.abs(fl.swayV) > 1e-4 || Math.abs(fl.swayT - fl.sway) > 1e-4) moving = true;
      const rise = openingOf(fl.spread) / Math.PI;
      const local = Math.min(1, Math.max(0, (rise - fl.delay) / (1 - fl.delay)));
      const phi = (Math.PI / 2) * fl.lean * ease.back(local) * fl.show - fl.hover * 0.16 * fl.show - fl.sway * fl.show;
      if (Math.abs(phi - fl.phi) > 1e-5) moving = true;
      fl.phi = phi;
      const vis = rise > 0.002;
      fl.mesh.visible = fl.contact.visible = vis && !fl.hidden; // hidden : l'affiche est en vol vers la caméra
      if (!vis) return moving;
      const fr = frameAt(fl.leaf, fl.s, fl.v);
      vT.set(Math.cos(fr.a), Math.sin(fr.a), 0);
      vN.set(-Math.sin(fr.a), Math.cos(fr.a), 0);
      if (fl.side < 0) { vT.negate(); vN.negate(); }
      vY.set(0, 0, fl.fold > 0 ? 1 : -1).multiplyScalar(Math.cos(phi)).addScaledVector(vN, Math.sin(phi));
      vX.copy(vT);
      vZ.crossVectors(vX, vY).normalize();
      vY.crossVectors(vZ, vX).normalize();
      const lift = fl.leaf.thick / 2 + 0.0012 + fl.order * 0.0007 + fl.hover * 0.02;
      fl.mesh.matrix.makeBasis(vX, vY, vZ).setPosition(fr.x + vN.x * lift, fr.y + vN.y * lift, fl.v);
      fl.mesh.matrixWorldNeedsUpdate = true;
      // ombre de contact : couchée sur la page, centrée sur la charnière
      const stand = Math.sin(Math.max(0, phi)) * fl.show;
      fl.contact.material.opacity = 0.42 * stand;
      vY.set(0, 0, -1); // axe local Y du dégradé = hauteur de page
      fl.contact.matrix.makeBasis(vX, vY, vZ.crossVectors(vX, vY))
        .scale(vT.set(fl.w * 1.12, 0.16, 1))
        .setPosition(fr.x + vN.x * (fl.leaf.thick / 2 + 0.0008), fr.y + vN.y * (fl.leaf.thick / 2 + 0.0008), fl.v);
      fl.contact.matrixWorldNeedsUpdate = true;
      return moving;
    }

    /* ---------- Intercalaires --------------------------------------------- */
    const tabs = [];
    function addTab(t) {
      const leaf = leaves[t.leafIndex];
      const geo = new THREE.PlaneGeometry(0.075, 0.17);
      const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex(t.canvas), roughness: 0.85, side: THREE.DoubleSide }));
      mesh.castShadow = true; mesh.matrixAutoUpdate = false;
      root.add(mesh);
      const tab = { ...t, leaf, mesh, action: { type: "chapter", chapter: t.chapter } };
      mesh.userData.flat = tab;
      tabs.push(tab); interactive.push(mesh);
      return tab;
    }
    function placeTab(tb) {
      const fr = frameAt(tb.leaf, 1 + 0.035 / tb.leaf.width, tb.z);
      vT.set(Math.cos(fr.a), Math.sin(fr.a), 0); vN.set(-Math.sin(fr.a), Math.cos(fr.a), 0);
      vZ.copy(vN); vX.copy(vT);
      if (fr.a > Math.PI / 2) { vX.negate(); vZ.negate(); }
      tb.mesh.matrix.makeBasis(vX, ZUP, vZ).setPosition(fr.x + vN.x * 0.002, fr.y + vN.y * 0.002, tb.z);
      tb.mesh.matrixWorldNeedsUpdate = true;
    }

    /* Objets libres posés sur une page (ex. avion en papier). */
    const riders = [];
    function addRider(r) {
      r.leaf = r.page === "left" ? leaves[r.spread - 1] : leaves[r.spread] || base;
      r.side = r.page === "left" ? -1 : 1;
      root.add(r.obj); riders.push(r); return r;
    }
    function placeRider(r) {
      if (r.free) return true;
      r.obj.visible = openingOf(r.spread) > (r.minOpen ?? 0.15);
      if (!r.obj.visible) return false;
      const fr = frameAt(r.leaf, r.s, r.v);
      const a = r.side < 0 ? fr.a + Math.PI : fr.a;
      const lift = r.lift ?? 0.004;
      r.obj.position.set(fr.x - Math.sin(fr.a) * r.side * lift, fr.y + Math.cos(fr.a) * r.side * lift, r.v);
      r.obj.rotation.set(0, 0, a); r.obj.rotateY(r.yaw || 0);
      return false;
    }

    /* Point de la surface d'une feuille (même quand elle tourne), en coordonnées du monde.
       side : +1 recto (page de droite), -1 verso (page de gauche). Sert au pompon passeur. */
    function surfacePoint(leafIndex, s, z, side, lift, out) {
      const leaf = leaves[leafIndex] || base;
      const fr = frameAt(leaf, s, z);
      out.set(fr.x - Math.sin(fr.a) * side * lift, fr.y + Math.cos(fr.a) * side * lift, z);
      root.updateMatrixWorld();
      return root.localToWorld(out);
    }

    /* ---------- Mise à jour par image ------------------------------------- */
    function update(dt) {
      const f = turnedFraction();
      heights.left = BLOCK * f; heights.right = BLOCK * (1 - f);
      blockR.scale.y = Math.max(0.0005, heights.right); blockR.position.set(W / 2, BOARD + heights.right / 2, 0); blockR.visible = heights.right > 0.0006;
      blockL.scale.y = Math.max(0.0005, heights.left); blockL.position.set(-W / 2, BOARD + heights.left / 2, 0); blockL.visible = heights.left > 0.0006;
      const sh = BOARD + Math.max(heights.left, heights.right) + N * GAP;
      spine.scale.y = sh; spine.position.set(-0.004, sh / 2, 0);
      let moved = false;
      leaves.forEach((l) => {
        // coin qui se soulève au survol (hors glisser, où le directeur pilote curl directement)
        if (!l.dragging && Math.abs(l.curlT - l.curl) > 0.0005) l.curl += (l.curlT - l.curl) * Math.min(1, dt * 7);
        if (layout(l)) {
          moved = true;
          l.extras.forEach((e) => { const fr = frameAt(l, e.s); e.obj.position.set(fr.x, fr.y, e.z); e.obj.rotation.set(0, 0, fr.a); });
        }
      });
      flats.forEach((fl) => { if (placeFlat(fl, dt)) moved = true; });
      tabs.forEach(placeTab);
      riders.forEach((r) => { if (placeRider(r)) moved = true; });
      return moved;
    }

    /* ---------- Interaction ------------------------------------------------ */
    const ray = new THREE.Raycaster();
    const pickables = () => interactive.filter((m) => m.visible && (m.userData.flat.show ?? 1) > 0.6 && (m.userData.flat.phi ?? 1) > 0.5);
    function pick(ndc, camera) {
      ray.setFromCamera(ndc, camera);
      const hit = ray.intersectObjects(pickables(), false)[0];
      return hit ? hit.object.userData.flat : null;
    }
    function hitsBook(ndc, camera) {
      ray.setFromCamera(ndc, camera);
      return ray.intersectObjects([...leaves.flatMap((l) => [l.front, l.back]), blockL, blockR, backBoard], false).length > 0;
    }
    /* Point de page sous le pointeur : { side: "left"|"right", s (0 dos → 1 bord), vn (-1 haut → +1 bas) } */
    function pageAt(ndc, camera) {
      ray.setFromCamera(ndc, camera);
      const hit = ray.intersectObjects([...leaves.flatMap((l) => [l.front, l.back]), blockL, blockR], false)[0];
      if (!hit) return null;
      const p = hit.point;
      return { side: p.x >= 0 ? "right" : "left", s: Math.min(1, Math.abs(p.x) / W), vn: Math.max(-1, Math.min(1, p.z / (H / 2))) };
    }
    const pv = new THREE.Vector3();
    function screenOf(obj, camera) {
      obj.updateMatrixWorld();
      pv.setFromMatrixPosition(obj.matrixWorld);
      if (obj.geometry?.parameters?.height) pv.y += 0.12;
      pv.project(camera);
      return { x: (pv.x + 1) / 2, y: (pv.y + 1) / 2 };
    }

    /* Rend un objet cliquable (mécanismes) : mesh.userData.flat = { action: { … } }. */
    function addInteractive(mesh) { interactive.push(mesh); }

    function markDirty(canvas) { (texByCanvas.get(canvas) || []).forEach((t) => (t.needsUpdate = true)); }

    printSpread(0);
    update(0);
    return { W, H, N, leaves, base, flats, tabs, riders, addFlat, addTab, addRider, addInteractive, update, pick, hitsBook, pageAt, screenOf, openingOf, markDirty, printSpread, surfacePoint, root };
  }

  B.createBook = create;
})();
