/* =====================================================================
   DIRECTOR — la mise en scène.
   Une seule source de vérité : l'adresse (#/profil, #/projet/mon-slug…).
   Boutons, intercalaires, molette, clavier, glisser : tout change
   l'adresse ; le directeur l'applique (pages, caméra, couleur, fiches).
   → retour arrière du navigateur, liens partageables, aucun double
     déclenchement possible.
   ===================================================================== */
(function () {
  const C = window.CALAGE;
  const B = (C.book = C.book || {});

  function start(world, book) {
    const { THREE, state, camera } = world;
    const ui = B.ui, tw = B.tween, chapters = B.chapters;
    const N = book.N, LAST = chapters.length - 1;
    const reduced = state.reduced;
    const canvas = document.querySelector("[data-canvas]");
    const projects = C.projects || [];

    const S = { chapter: 0, sheet: -1, filter: "all", skill: 0, step: -1, hovered: null, origin: null, seen: {} };
    let introEnd = null; // sortie de l'intro (voir intro()) ; déclarée ici car goTo s'en sert

    /* ---------- Routes ---------------------------------------------------- */
    function parse() {
      const h = decodeURIComponent(location.hash.replace(/^#\/?/, ""));
      const m = h.match(/^projet\/(.+)$/);
      if (m) { const i = projects.findIndex((p) => p.slug === m[1]); if (i >= 0) return { chapter: 2, project: i }; }
      const k = chapters.findIndex((c) => c.id === h);
      return { chapter: k > 0 ? k : 0, project: -1 };
    }
    function hashFor(k) { return k === 0 ? "#/" : `#/${chapters[k].id}`; }
    function navigate(hash) {
      if (location.hash === hash || (hash === "#/" && location.hash === "")) apply(parse());
      else location.hash = hash;
    }
    const go = (k) => navigate(hashFor(Math.max(0, Math.min(LAST, k))));

    function apply(route, instant = false) {
      if (route.project >= 0) {
        const needTurn = S.chapter !== 2;
        if (needTurn) goTo(2, instant);
        if (S.sheet !== route.project) {
          if (instant) { S.sheet = route.project; ui.openSheet(route.project); } // lien direct : fiche tout de suite
          else openProject(route.project, needTurn ? 1.1 : 0);
        }
        return;
      }
      if (S.sheet >= 0) closeProject();
      goTo(route.chapter, instant);
    }

    /* ---------- Tourner les pages ----------------------------------------- */
    function goTo(k, instant = false) {
      const from = S.chapter;
      S.chapter = k;
      if (k !== 0 && introEnd) introEnd(false); // navigation pendant l'intro : on rend la lumière
      ui.setChapter(k, !instant);
      if (k !== from) { ui.tip(null); S.hovered = null; } // pas d'infobulle orpheline d'une autre double page
      // feuilles à tourner, dans le bon ordre (feuilletage en cascade)
      const moves = [];
      book.leaves.slice(0, N).forEach((leaf, i) => {
        const target = i < k ? Math.PI : 0;
        if (Math.abs(leaf.theta - target) > 1e-4) moves.push({ leaf, target });
      });
      if (k < from) moves.reverse();
      // impression des pages qu'on va voir : la destination tout de suite, les voisines plus tard
      book.printSpread(k);
      if (moves.length <= 3) for (let s = Math.min(from, k); s <= Math.max(from, k); s++) book.printSpread(s);
      const later = () => { book.printSpread(k + 1); book.printSpread(k - 1); world.wake(); };
      (window.requestIdleCallback || ((f) => setTimeout(f, 300)))(later, { timeout: 1500 });
      const many = moves.length > 1, dur = many ? 0.85 : 1.25, stagger = many ? 0.13 : 0;
      // la relève : si le pompon passeur est à son coin, la page attend qu'il saute dessus
      const helper = !instant && !reduced && moves.length === 1 && k !== from && !moves[0].leaf.dragging ? cales.assist(k, from) : 0;
      moves.forEach((m, j) => {
        m.leaf.dir = m.target > m.leaf.theta ? 1 : -1;
        if (instant || reduced) { tw.kill(m.leaf); m.leaf.theta = m.target; }
        else {
          tw.to(m.leaf, { theta: m.target }, { dur, ease: "page", delay: helper + j * stagger });
          // la couverture a sa propre voix (reliure) ; le son suit la vraie durée du geste
          if (B.sound) m.leaf.i === 0 ? B.sound.cover(helper + j * stagger, dur, m.target === 0) : B.sound.page(helper + j * stagger, dur);
        }
      });
      // les cartons de la double page d'arrivée se tendent un à un (son)
      if (!instant && !reduced && moves.length) {
        book.flats.filter((f) => f.spread === k).slice(0, 4).forEach((f, i) => B.sound?.pop(helper + (moves.length - 1) * stagger + dur * 0.55 + i * 0.09));
        // le souffle de la page : une vague d'air part du livre, à mi-geste
        const dirX = k >= from ? 1 : -1;
        setTimeout(() => {
          const o = new THREE.Vector3(k === 0 ? 0.5 : -dirX * 0.2, 0, 0);
          world.atelier.monde?.gust(o, many ? 1.3 : 1);
          cales.gust(o, many ? 1.3 : 1);
          B.sound?.breeze?.(many ? 1.2 : 0.8);
        }, (helper + dur * 0.45 + (moves.length - 1) * stagger * 0.5) * 1000);
      }
      // nouvelle passe d'encre sur la feuille de l'atelier (dans le sens de la lecture)
      // l'encre du chapitre se répand depuis le livre, son titre tombe derrière lui,
      // et son Calé arrive (du ciel, ou de la troupe s'il y était déjà)
      if (k !== from || instant) {
        world.atelier.ink(chapters[k].sheet, { instant, poster: posterFor(k), origin: { x: k === 0 ? 0.5 : 0, z: 0 } });
        cales.setChapter(k, { instant, top: world.atelier.titleTop(), from, helper, leafIndex: moves.length === 1 ? moves[0].leaf.i : -1 });
        if (!instant) { B.sound?.chapter?.(k); B.sound?.inkPass?.(1.7); if (moves.length) cales.pageTurn(k >= from ? 1 : -1); }
      }
      frame(k, instant || reduced ? 0 : 1.6);
      if (!instant) hintFor(k);
      if (typeof resetIdle === "function") resetIdle();
    }

    /* L'affiche imprimée sous le livre pour le chapitre k (voir atelier.js). */
    function posterFor(k) {
      const c = chapters[k];
      // le titre se dresse derrière le livre, centré sur le cadrage du chapitre ;
      // sa plaque de couleur (hors repérage puis calée) prend l'encre du chapitre
      return { word: c.title, x: c.cam.tx, scale: k === 0 ? 0.72 : 1, accent: k === 0 ? B.INK.pink : c.sheet };
    }

    /* ---------- Caméra ----------------------------------------------------- */
    function frame(k, dur, extra) {
      const c = chapters[k].cam;
      const dist = world.fitDistance(c.fitW, book.H * (k === 0 ? 1.15 : 1.25)) * (extra?.zoom || 1);
      const target = { tx: extra?.tx ?? c.tx, tz: extra?.tz ?? c.tz, ty: extra?.ty ?? 0, polar: c.polar, azim: c.azim, dist };
      if (!dur) { tw.kill(state.rig); Object.assign(state.rig, target); }
      else tw.to(state.rig, target, { dur, ease: "inOut" });
    }
    function relayout() {
      state.view = ui.viewRect();
      world.resize();
      if (S.sheet < 0) frame(S.chapter, 0);
    }

    /* ---------- Fiches projet (encre qui se répand) ----------------------- */
    const inkState = { v: 0 };
    const veil = document.querySelector("[data-veil]");
    const scene = world.scene;
    function setInk(v) {
      inkState.v = v;
      if (world.post) world.post.mat.uniforms.uInk.value = v;
      else document.querySelector("[data-veil]").style.setProperty("--ink-p", v);
    }
    function openProject(i, delay = 0) {
      const p = projects[i], cat = C.categories[p.category] || {};
      const flat = book.flats.find((f) => f.action?.type === "project" && f.action.index === i);
      const wasOpen = S.sheet >= 0;
      S.sheet = i;
      if (wasOpen || reduced) { ui.openSheet(i); setInk(0); return; }
      const ink = B.INK[cat.ink] || B.INK.ink;
      const origin = flat && flat.mesh.visible ? book.screenOf(flat.mesh, camera) : { x: 0.5, y: 0.5 };
      if (world.post) { world.post.mat.uniforms.uInkColor.value.set(ink); world.post.mat.uniforms.uInkOrigin.value.set(origin.x, origin.y); }
      veil.style.setProperty("--ink-c", ink); veil.style.setProperty("--ink-x", origin.x * 100 + "%"); veil.style.setProperty("--ink-y", (1 - origin.y) * 100 + "%");
      veil.classList.toggle("is-css", !world.post);
      // l'affiche se décolle de la page et vole vers le lecteur ; l'encre part d'elle ; la fiche apparaît
      const openNow = () => { if (S.sheet === i) ui.openSheet(i); };
      if (flat && flat.mesh.visible && !delay) {
        flyCard(flat, () => {
          const o = book.screenOf(flight.clone, camera);
          if (world.post) world.post.mat.uniforms.uInkOrigin.value.set(o.x, o.y);
          veil.style.setProperty("--ink-x", o.x * 100 + "%"); veil.style.setProperty("--ink-y", (1 - o.y) * 100 + "%");
        });
        tw.to(inkState, { v: 1 }, { dur: 0.8, ease: "in", delay: 0.75, onUpdate: () => setInk(inkState.v), onComplete: openNow });
      } else {
        tw.to(inkState, { v: 1 }, { dur: 0.85, ease: "in", delay: delay + 0.25, onUpdate: () => setInk(inkState.v), onComplete: openNow });
      }
    }
    function closeProject() {
      if (S.sheet < 0) return;
      S.sheet = -1;
      ui.closeSheet();
      frame(S.chapter, reduced ? 0 : 1.1);
      if (flight) landCard();
      if (reduced) setInk(0);
      else tw.to(inkState, { v: 0 }, { dur: 0.7, ease: "out", onUpdate: () => setInk(inkState.v) });
    }

    /* ---------- L'affiche qui s'envole ---------------------------------------
       Un double de l'affiche part de sa place exacte sur la page, décrit une
       petite courbe et vient se placer face au lecteur, au centre de la zone
       libre de l'écran. À la fermeture, il revient se poser sur la page. */
    let flight = null;
    const fv = { fwd: new THREE.Vector3(), up: new THREE.Vector3(), p: new THREE.Vector3(), q: new THREE.Quaternion(), s: new THREE.Vector3() };
    function flightPose(f, k) {
      const e = B.tween.ease.inOut(k);
      fv.fwd.set(0, 0, -1).applyQuaternion(camera.quaternion);
      fv.up.set(0, 1, 0).applyQuaternion(camera.quaternion);
      const dist = 0.9, viewH = 2 * Math.tan((camera.fov * Math.PI) / 360) * dist;
      const sc = (0.6 * viewH) / f.flat.h;
      fv.p.copy(camera.position).addScaledVector(fv.fwd, dist).addScaledVector(fv.up, -(f.flat.h * sc) / 2);
      f.clone.position.copy(f.p0).lerp(fv.p, e).addScaledVector(fv.up, Math.sin(Math.PI * e) * 0.12);
      f.clone.quaternion.copy(f.q0).slerp(camera.quaternion, e);
      f.clone.scale.copy(f.s0).lerp(fv.s.setScalar(sc), e);
      f.clone.material.emissiveIntensity = 0.7 * e;
    }
    function flyCard(flat, onMid) {
      if (flight) { scene.remove(flight.clone); flight.flat.hidden = false; }
      flat.mesh.updateMatrixWorld();
      // matériau propre au double : il reste lumineux en quittant le cône de la lampe
      const mat = flat.mesh.material.clone();
      mat.emissive = new THREE.Color(0xffffff); mat.emissiveMap = mat.map; mat.emissiveIntensity = 0;
      const clone = new THREE.Mesh(flat.mesh.geometry, mat);
      const verso = flat.mesh.children[0];
      if (verso) { const v2 = new THREE.Mesh(verso.geometry, verso.material); v2.position.z = verso.position.z; clone.add(v2); }
      const f = { clone, flat, k: 0, p0: new THREE.Vector3(), q0: new THREE.Quaternion(), s0: new THREE.Vector3() };
      flat.mesh.matrixWorld.decompose(f.p0, f.q0, f.s0);
      scene.add(clone);
      flat.hidden = true;
      flight = f;
      B.sound?.whoosh();
      let midDone = false;
      flightPose(f, 0);
      tw.to(f, { k: 1 }, { dur: 1.05, ease: "linear", onUpdate: () => { flightPose(f, f.k); if (!midDone && f.k > 0.6) { midDone = true; onMid && onMid(); } } });
    }
    function landCard() {
      const f = flight;
      tw.to(f, { k: 0 }, { dur: 0.9, ease: "linear", delay: 0.15, onUpdate: () => flightPose(f, f.k), onComplete: () => {
        scene.remove(f.clone); f.clone.material.dispose(); f.flat.hidden = false;
        if (flight === f) flight = null;
      } });
    }

    /* ---------- Sélections synchronisées 3D ↔ HTML -------------------------- */
    function setFilter(cat) {
      S.filter = cat;
      ui.setFilter(cat);
      book.flats.forEach((f) => { if (f.group === "cards") f.showT = cat === "all" || f.project.category === cat ? 1 : 0; });
      if (S.chapter !== 2) go(2);
    }
    function selectSkill(i) { S.skill = i; ui.selectSkill(i); mech.wheel.setIndex(i, true); if (S.chapter !== 3) go(3); }
    function selectStep(i) { S.step = i; ui.selectStep(i); mech.tirette.setStep(i, true); }

    /* ---------- Mécanismes de papier (rabat, roue, tirette, pochette) ------- */
    const mech = B.mechanisms.create(world, book, {
      onFlap: (open) => { if (open) ui.mark("rabat"); },
      onSkill: (i) => { S.skill = i; ui.selectSkill(i); ui.mark("roue"); },
      onStep: (i) => { S.step = i; ui.selectStep(i); ui.mark("languette"); },
      onPocket: () => { ui.mark("pochette"); ui.setPanelOpen(true); setTimeout(() => document.getElementById("f-name")?.focus(), reduced ? 50 : 650); }
    });
    /* ---------- Les pompons : six encres vivantes, habitants du pays plié ------ */
    // un geste caché trouvé = le pompon de son chapitre reçoit toute son encre
    const MARK_CHAPTER = { page: 0, rabat: 1, affiche: 2, roue: 3, languette: 4, pochette: 5 };
    const cales = B.pompons.create(world, book);
    const collectedSet = () => new Set(ui.foundMarks().map((id) => MARK_CHAPTER[id]).filter((n) => n !== undefined));
    cales.setCollected(collectedSet(), -1);
    if (world.atelier.monde) cales.setButterfly(world.atelier.monde.butterfly);
    const mechRay = new THREE.Raycaster();
    let mechDrag = null;

    /* ---------- Indices contextuels --------------------------------------- */
    let hintTimer;
    function hintFor(k) {
      const coarse = matchMedia("(pointer: coarse)").matches;
      const msg = k === 0 ? (coarse ? "Touchez le livre pour l'ouvrir" : "Cliquez sur le livre, ou appuyez sur →")
        : k === 1 && !S.seen[1] ? (coarse ? "Soulevez le rabat · glissez la page pour tourner" : "Soulevez le rabat · saisissez un coin pour tourner")
        : k === 2 && !S.seen[2] ? "Touchez une affiche : elle vient à vous"
        : k === 3 && !S.seen[3] ? "Tournez la roue du nuancier"
        : k === 4 && !S.seen[4] ? "Tirez la languette verte"
        : k === 5 && !S.seen[5] ? "Sortez la carte de la pochette" : "";
      S.seen[k] = true;
      clearTimeout(hintTimer);
      ui.hint(msg);
      if (msg) hintTimer = setTimeout(() => ui.hint(""), 4800);
    }

    /* ---------- Entrées : molette ----------------------------------------- */
    /* Un petit geste = une page. Un grand geste rapide = plusieurs pages en éventail
       (une page de plus tous les WHEEL_RIFFLE pixels, dans le même geste). */
    const WHEEL_RIFFLE = 380;
    let wheelAcc = 0, wheelIdle, turnedInGesture = 0;
    canvas.addEventListener("wheel", (e) => {
      e.preventDefault();
      if (S.sheet >= 0) return;
      clearTimeout(wheelIdle);
      wheelIdle = setTimeout(() => { wheelAcc = 0; turnedInGesture = 0; }, 220); // fin du geste (inertie comprise)
      const d = e.deltaMode === 1 ? (Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX) * 16 : (Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX);
      wheelAcc += d;
      // un seul gros événement (geste rapide regroupé par le navigateur) peut valoir plusieurs pages
      let target = S.chapter;
      while (Math.abs(wheelAcc) > 40 + WHEEL_RIFFLE * turnedInGesture) {
        const next = target + Math.sign(wheelAcc);
        if (next < 0 || next > LAST) break;
        target = next; turnedInGesture++;
      }
      if (target !== S.chapter) go(target);
    }, { passive: false });

    /* ---------- Entrées : clavier ------------------------------------------ */
    document.addEventListener("keydown", (e) => {
      if (S.sheet >= 0 || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
      const t = e.target;
      if (t && t.closest && t.closest("input, textarea, select, [contenteditable], #options, #marks")) return;
      if (e.key === "ArrowRight") { e.preventDefault(); go(S.chapter + 1); }
      if (e.key === "ArrowLeft") { e.preventDefault(); go(S.chapter - 1); }
    });

    /* ---------- Entrées : pointeur (survol, clic, glisser une page) -------- */
    const ndc = new THREE.Vector2();
    let down = null, drag = null;
    const toNdc = (e) => { const r = canvas.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); };

    canvas.addEventListener("pointerdown", (e) => {
      if (S.sheet >= 0 || e.button !== 0) return;
      toNdc(e);
      // un mécanisme sous le pointeur ? il a la priorité sur le glisser de page
      const hitF = book.pick(ndc, camera);
      if (hitF?.action?.type === "mech") {
        const m = hitF.action.mech;
        mechRay.setFromCamera(ndc, camera);
        mechDrag = { m, x: e.clientX, y: e.clientY, moved: false };
        m.dragStart && m.dragStart(mechRay.ray);
        canvas.setPointerCapture(e.pointerId);
        canvas.style.cursor = m.dragStart ? "grabbing" : "pointer";
        return;
      }
      const page = book.pageAt(ndc, camera);
      down = { x: e.clientX, y: e.clientY, t: performance.now(), onBook: !!page || book.hitsBook(ndc, camera), page };
      canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener("pointermove", (e) => {
      // parallaxe
      if (!reduced && e.pointerType === "mouse") { state.parallax.tx = (e.clientX / innerWidth - 0.5) * 2; state.parallax.ty = (e.clientY / innerHeight - 0.5) * 2; }
      if (mechDrag) {
        if (Math.hypot(e.clientX - mechDrag.x, e.clientY - mechDrag.y) > 6) mechDrag.moved = true;
        if (mechDrag.moved && mechDrag.m.dragMove) { toNdc(e); mechRay.setFromCamera(ndc, camera); mechDrag.m.dragMove(mechRay.ray); }
        return;
      }
      if (down && !drag && down.onBook && Math.abs(e.clientX - down.x) > 10 && Math.abs(e.clientX - down.x) > Math.abs(e.clientY - down.y)) startDrag(e);
      if (drag) { moveDrag(e); return; }
      toNdc(e);
      cales.setPointer({ x: ndc.x, y: ndc.y });
      world.atelier.monde?.setPointer({ x: ndc.x, y: ndc.y });
      if (down) return;
      // un pompon sous le curseur ? il réagit (et il a la priorité sur le reste)
      const cl = cales.pick(ndc);
      cales.hover(cl);
      if (cl) {
        setHover(null); canvas.style.cursor = "pointer";
        const inf = cales.info(cl);
        const what = inf.action === "next" ? " · tourner la page →" : inf.action === "prev" ? " · ← page précédente" : "";
        ui.tip(inf.name + what, e.clientX, e.clientY);
        return;
      }
      const f = book.pick(ndc, camera);
      setHover(f, e);
      if (!f && e.pointerType === "mouse") peekCorner(book.pageAt(ndc, camera));
    });

    /* Survol d'un coin : il se soulève un peu, comme pour inviter à tourner la page. */
    let peeked = null;
    function peekCorner(page) {
      let leaf = null, dir = 1;
      if (page && !reduced && page.s > 0.72 && Math.abs(page.vn) > 0.45) {
        if (page.side === "right" && S.chapter < N) { leaf = book.leaves[S.chapter]; dir = 1; }
        if (page.side === "left" && S.chapter > 0) { leaf = book.leaves[S.chapter - 1]; dir = -1; }
        if (leaf && (leaf.rigid || tw.active && Math.abs(leaf.theta - (dir > 0 ? 0 : Math.PI)) > 0.01)) leaf = null;
      }
      if (peeked && peeked !== leaf) peeked.curlT = 0;
      if (leaf) {
        leaf.dir = dir; leaf.grab = Math.sign(page.vn) * 0.95; leaf.curlT = 0.32;
        canvas.style.cursor = "grab";
      }
      peeked = leaf;
    }
    /* Invitation : si personne ne touche au livre pendant quelques secondes,
       il « respire » une fois. La couverture s'entrouvre ; une page ouverte
       soulève son coin, comme si un courant d'air passait. Une seule fois par
       chapitre, jamais en mouvement réduit, jamais pendant une fiche. */
    const IDLE_INVITE = 6500;
    let idleTimer, invited = {};
    function resetIdle() {
      clearTimeout(idleTimer);
      if (reduced || invited[S.chapter] || S.chapter >= LAST) return;
      idleTimer = setTimeout(invite, IDLE_INVITE);
    }
    function invite() {
      if (S.sheet >= 0 || drag || down || tw.active || document.hidden) { resetIdle(); return; }
      invited[S.chapter] = true;
      const leaf = book.leaves[S.chapter];
      if (!leaf) return;
      if (leaf.rigid) { // couverture : elle s'entrouvre et retombe
        tw.to(leaf, { theta: 0.22 }, { dur: 0.7, ease: "out", onComplete: () => tw.to(leaf, { theta: 0 }, { dur: 0.9, ease: "inOut", delay: 0.15 }) });
      } else {
        // le pompon de droite vient tirer le coin : la page se soulève sous son poids
        const helper = cales.nudgeCorner();
        setTimeout(() => { leaf.dir = 1; leaf.grab = 0.9; leaf.curlT = 0.34; world.wake(); }, helper ? 380 : 0);
        setTimeout(() => { if (!leaf.dragging) leaf.curlT = 0; world.wake(); }, helper ? 1500 : 1100);
      }
      world.wake();
    }
    ["pointermove", "pointerdown", "wheel", "keydown", "touchstart"].forEach((t) => addEventListener(t, () => { resetIdle(); cales.wake(); }, { passive: true }));

    canvas.addEventListener("pointerup", (e) => {
      if (mechDrag) {
        const { m, moved } = mechDrag; mechDrag = null;
        if (moved && m.dragEnd) m.dragEnd(); else m.click && m.click();
        canvas.style.cursor = "pointer";
        return;
      }
      if (drag) { endDrag(e); down = null; return; }
      if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 8) {
        toNdc(e);
        const cl = cales.pick(ndc);
        if (cl) {
          // les pompons des coins sont des passeurs de pages ; les autres sautent de joie
          const inf = cales.info(cl);
          if (inf.action === "next") go(S.chapter + 1);
          else if (inf.action === "prev") go(S.chapter - 1);
          else cales.poke(cl);
          down = null; return;
        }
        const f = book.pick(ndc, camera);
        if (f) act(f);
        else if (S.chapter === 0 && book.hitsBook(ndc, camera)) go(1);
      }
      down = null;
    });
    canvas.addEventListener("pointercancel", () => { if (drag) settleDrag(false); if (mechDrag?.m.dragEnd) mechDrag.m.dragEnd(); mechDrag = null; down = null; });
    canvas.addEventListener("pointerleave", () => { setHover(null); cales.hover(null); cales.setPointer(null); state.parallax.tx = state.parallax.ty = 0; });

    let hoveredMech = null;
    function setHover(f, e) {
      S.hovered = f;
      const m = f?.action?.type === "mech" ? f.action.mech : null;
      if (hoveredMech !== m) { mech.hover(hoveredMech, false); mech.hover(m, true); hoveredMech = m; }
      canvas.style.cursor = m?.dragStart ? "grab" : f ? "pointer" : S.chapter === 0 ? "pointer" : "grab";
      if (!f || !e) { ui.tip(null); return; }
      const a = f.action;
      const label = a.type === "mech" ? f.label : a.type === "project" ? projects[a.index].title
        : a.type === "skill" ? (C.skills[a.index]?.name || "")
        : a.type === "step" ? `${C.utils.pad(a.index + 1)} · ${C.method[a.index]?.title || ""}`
        : a.type === "chapter" ? `${chapters[a.chapter].num} · ${chapters[a.chapter].name}` : "";
      ui.tip(label, e.clientX, e.clientY);
    }
    function act(f) {
      const a = f.action;
      if (a.type === "project") { S.origin = f; ui.mark("affiche"); navigate(`#/projet/${encodeURIComponent(projects[a.index].slug)}`); }
      if (a.type === "skill") selectSkill(a.index);
      if (a.type === "step") selectStep(a.index);
      if (a.type === "chapter") go(a.chapter);
    }

    /* Saisir la page : l'endroit attrapé compte. Le coin saisi se soulève d'abord
       (la feuille s'enroule en diagonale), puis toute la page bascule. */
    function startDrag(e) {
      const dx = e.clientX - down.x, fwd = dx < 0;
      const idx = fwd ? S.chapter : S.chapter - 1;
      if (idx < 0 || idx >= N) { down.onBook = false; return; }
      const leaf = book.leaves[idx];
      tw.kill(leaf);
      const pg = down.page;
      const grip = pg ? Math.max(0.35, pg.s) : 0.8;           // attrapée près du bord = plus de levier
      leaf.dir = fwd ? 1 : -1;
      leaf.grab = pg ? Math.max(-1, Math.min(1, pg.vn * 1.2)) : 0.55;
      leaf.dragging = true;
      if (peeked && peeked !== leaf) peeked.curlT = 0;
      drag = { leaf, fwd, grip, x0: down.x, width: Math.max(260, state.view.w * 0.42) * (0.6 + 0.4 * grip), lastX: e.clientX, lastT: performance.now(), v: 0, p: 0 };
      canvas.style.cursor = "grabbing";
      setHover(null);
    }
    function moveDrag(e) {
      const dx = e.clientX - drag.x0;
      const p = Math.min(1, Math.max(0, (drag.fwd ? -dx : dx) / drag.width));
      const turn = Math.pow(Math.max(0, (p - 0.08) / 0.92), 1.15) * Math.PI; // le coin part avant la page
      drag.leaf.theta = drag.fwd ? turn : Math.PI - turn;
      drag.leaf.curl = Math.min(1, Math.sin(Math.PI * p) * (0.5 + 0.35 * drag.grip) + (p < 0.15 ? p * 1.6 : 0));
      const now = performance.now();
      drag.v = (e.clientX - drag.lastX) / Math.max(1, now - drag.lastT); drag.lastX = e.clientX; drag.lastT = now;
      drag.p = p;
    }
    function endDrag() {
      const flick = (drag.fwd ? -drag.v : drag.v) > 0.6;
      settleDrag((drag.p || 0) > 0.33 || flick);
    }
    function settleDrag(complete) {
      const { leaf, fwd } = drag;
      drag = null; canvas.style.cursor = "grab";
      leaf.dragging = false; leaf.curlT = 0; // la feuille se détend en finissant son mouvement
      if (complete) { ui.mark("page"); go(S.chapter + (fwd ? 1 : -1)); } // le directeur finit le mouvement depuis la position actuelle
      else tw.to(leaf, { theta: fwd ? 0 : Math.PI }, { dur: 0.55, ease: "out" });
    }

    /* ---------- Toucher : glisser horizontal hors du livre ----------------- */
    // (le glisser sur le livre est géré ci-dessus ; ici un balayage n'importe où sur la scène)
    let touch0 = null;
    canvas.addEventListener("touchstart", (e) => { touch0 = e.touches[0] ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null; }, { passive: true });
    canvas.addEventListener("touchend", (e) => {
      if (!touch0 || drag) return;
      const t = e.changedTouches[0], dx = t.clientX - touch0.x, dy = t.clientY - touch0.y;
      if (!down?.onBook && Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.4) go(S.chapter + (dx < 0 ? 1 : -1));
      touch0 = null;
    }, { passive: true });

    /* ---------- Avion en papier (contact) ----------------------------------- */
    const plane = B.spreads.paperPlane(THREE);
    const rider = book.addRider({ spread: 5, page: "right", s: 0.42, v: -0.28, obj: plane, yaw: -0.5 });
    function flyPlane() {
      if (reduced || rider.free) return;
      rider.free = true;
      const p0 = plane.position.clone(), r0 = plane.rotation.clone(), k = { t: 0 };
      tw.to(k, { t: 1 }, {
        dur: 2.4, ease: "in",
        onUpdate: () => {
          const t = k.t;
          plane.position.set(p0.x + t * 2.6, p0.y + Math.sin(t * Math.PI * 0.8) * 0.9 + t * 0.6, p0.z - t * 3.4);
          plane.rotation.set(r0.x - t * 0.4, r0.y - t * 0.6, r0.z + Math.sin(t * 9) * 0.15);
        },
        onComplete: () => { plane.visible = false; setTimeout(() => { rider.free = false; plane.visible = true; }, 2500); }
      });
    }

    /* ---------- Boucle ----------------------------------------------------- */
    /* Le curseur dans le monde : les cartons de la double page ouverte sentent
       sa présence. Proche : l'affiche se cale en pleine couleur et le carton se
       penche un peu ; rapide : il vacille (ressort dans book.js). Sur écran
       tactile (pas de survol), les affiches sont calées d'emblée. */
    const ptr = { x: -1, y: -1, vx: 0, vy: 0, t: 0, on: false };
    const coarse = matchMedia("(pointer: coarse)").matches;
    addEventListener("pointermove", (e) => {
      const now = performance.now(), dtm = Math.max(8, now - ptr.t);
      if (ptr.on) { ptr.vx = (e.clientX - ptr.x) / dtm; ptr.vy = (e.clientY - ptr.y) / dtm; }
      ptr.x = e.clientX; ptr.y = e.clientY; ptr.t = now; ptr.on = e.target === canvas;
    }, { passive: true });
    canvas.addEventListener("pointerleave", () => { ptr.on = false; ptr.vx = ptr.vy = 0; });
    function feel(f) {
      if (!f.mesh.visible || f.spread !== S.chapter || S.sheet >= 0) { f.swayT = 0; if (f.plate) f.regT = coarse ? 1 : 0; return; }
      let prox = 0;
      if (ptr.on) {
        const p = book.screenOf(f.mesh, camera);
        const dx = (ptr.x / innerWidth - p.x) * (innerWidth / innerHeight), dy = (1 - ptr.y / innerHeight) - p.y;
        prox = Math.max(0, 1 - Math.hypot(dx, dy) / 0.22);
      }
      if (f.plate) f.regT = coarse || f === S.hovered ? 1 : Math.min(1, prox * 1.6);
      if (reduced) return;
      f.swayT = prox * prox * 0.09;
      const speed = Math.min(3, Math.hypot(ptr.vx, ptr.vy));
      if (prox > 0.2 && speed > 0.6 && Math.abs(f.sway) < 0.12) f.kick += speed * prox * 0.22 * (ptr.vx >= 0 ? 1 : -1) * (f.side || 1);
    }

    function onFrame(dt) {
      // sélection persistante (bande de couleur, marche) + survol
      book.flats.forEach((f) => {
        const sel = (f.group === "swatches" && f.action.index === S.skill && S.chapter === 3) || (f.group === "steps" && f.action.index === S.step);
        f.hoverT = f === S.hovered ? 1 : sel ? 0.6 : 0;
        if (f.action) feel(f);
      });
      ptr.vx *= 0.8; ptr.vy *= 0.8;
      const m = mech.update(dt);          // d'abord les mécanismes (la tirette pilote les marches)
      const b = book.update(dt);          // puis les feuilles (le pompon passeur lit leur position)
      const living = cales.update(dt);    // les pompons vivent tant qu'on ne les laisse pas s'endormir
      const w = world.atelier.monde ? world.atelier.monde.update(dt, living, world.atelier.titleTop()) : false;
      return b || m || living || w;       // true si quelque chose a bougé (rendu à la demande)
    }

    /* ---------- Démarrage --------------------------------------------------- */
    ui.init({
      onGo: (k) => go(k),
      onStep: (d) => go(S.chapter + d),
      onOpenProject: (i) => navigate(`#/projet/${encodeURIComponent(projects[i].slug)}`),
      onCloseProject: () => navigate("#/realisations"),
      onFilter: setFilter,
      onSkill: selectSkill,
      onSent: flyPlane,
      onMark: (id) => cales.setCollected(collectedSet(), MARK_CHAPTER[id]),
      onLayout: () => relayout(),
      onQuality: () => {
        const next = state.tier === "high" ? "low" : "high";
        try { localStorage.setItem("calage-quality", next); } catch (e) {}
        state.autoQuality = false;
        world.setTier(next); ui.setQualityLabel(next);
        ui.say(next === "high" ? "Qualité haute activée" : "Mode léger activé");
      }
    });
    ui.setQualityLabel(state.tier);
    B.events = { emit: (type, v) => { if (type === "quality") { ui.setQualityLabel(v); ui.say("Mode léger activé automatiquement pour garder la fluidité."); } } };

    addEventListener("hashchange", () => apply(parse()));
    let rt; addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(relayout, 100); });
    state.view = ui.viewRect(); world.resize();

    const first = parse();
    apply(first, true);
    // l'intro attend le seuil (« Entrer avec le son » / « en silence ») : voir boot.js
    let begun = false;
    function begin() {
      if (begun) return; begun = true;
      B.sound?.chapter?.(S.chapter, true);
      if (S.chapter === 0 && S.sheet < 0 && !reduced) intro();
      else hintFor(S.chapter);
    }

    /* Intro : le noir. Une goutte d'encre noire tombe sur la couverture et
       s'écrase ; l'encre du papier se répand depuis le livre, la lumière monte,
       le titre CALAGE tombe plaque par plaque, et le Calé saute sur son titre. */
    function intro() {
      const at = world.atelier, { lamp, hemi, moon } = at;
      const L = lamp.intensity, Hm = hemi.intensity, M = moon.intensity;
      lamp.intensity = 0; hemi.intensity = Hm * 0.06; moon.intensity = 0;
      at.ink("#0d0c10", { instant: true });
      if (at.title) at.title.group.visible = false;
      const end = { ...state.rig };
      Object.assign(state.rig, { polar: end.polar * 0.82, dist: end.dist * 0.86 });
      /* Une seule sortie, quoi qu'il arrive : la goutte s'écrase sur la couverture
         (sortie normale), OU le visiteur part ailleurs avant (navigation pendant la
         chute). Dans les deux cas la lumière revient ; la couverture n'est imposée
         que si l'on est toujours sur la couverture. */
      let done = false;
      introEnd = (onCover) => {
        if (done) return; done = true; introEnd = null;
        tw.to(hemi, { intensity: Hm }, { dur: 1.4, ease: "out" });
        tw.to(lamp, { intensity: L }, { dur: 1.1, ease: "out", onUpdate: () => world.refreshShadows() });
        tw.to(moon, { intensity: M }, { dur: 1.6, ease: "out" });
        if (!onCover) return;
        at.ink(chapters[0].sheet, { poster: posterFor(0), origin: { x: 0.52, z: 0.1 } });
        cales.setChapter(0, { top: at.titleTop(), from: 0 });
        tw.to(state.rig, end, { dur: 2.8, ease: "inOut" });
        setTimeout(() => { if (S.chapter === 0) hintFor(0); }, 2600);
      };
      cales.introDrop(new THREE.Vector3(0.52, 0.065, 0.12), () => introEnd && introEnd(S.chapter === 0 && S.sheet < 0));
      // pendant la chute, la caméra recule à peine (poussée lente sur un temps mort)
      tw.to(state.rig, { dist: end.dist * 0.9 }, { dur: 1.2, ease: "linear" });
    }
    world.start(onFrame);
    canvas.style.cursor = S.chapter === 0 ? "pointer" : "grab";

    return { go, state: S, begin, mech, pompons: cales };
  }

  B.director = { start };
})();
