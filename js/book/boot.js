/* =====================================================================
   BOOT — démarrage du livre.
   1. vérifie WebGL (sinon : le livre « à plat », même page)
   2. charge les polices (nécessaires pour imprimer les pages)
   3. charge Three.js (module ES, à la demande)
   4. imprime les pages, construit le livre, compile les shaders
   5. lance la mise en scène
   ===================================================================== */
(function () {
  const C = window.CALAGE;
  const B = C.book;
  const ui = B.ui;

  /* Sans WebGL : le même livre, « à plat ». Même page, même fiche, mêmes
     intercalaires, mêmes adresses (#/profil, #/projet/…) : seule la scène 3D manque. */
  function noGL(reason) {
    if (B.live) { console.error("[Calage] erreur après le démarrage :", reason); return; } // le livre tourne déjà
    console.warn("[Calage] 3D indisponible :", reason);
    document.querySelector(".loader")?.remove();
    document.body.classList.add("is-nogl");
    if (B.flat) return;
    const chapters = B.chapters, projects = C.projects || [];
    const parse = () => {
      const h = decodeURIComponent(location.hash.replace(/^#\/?/, ""));
      const m = h.match(/^projet\/(.+)$/);
      if (m) { const i = projects.findIndex((p) => p.slug === m[1]); if (i >= 0) return { chapter: 2, project: i }; }
      const k = chapters.findIndex((c) => c.id === h);
      return { chapter: k > 0 ? k : 0, project: -1 };
    };
    const hashFor = (k) => (k <= 0 ? "#/" : `#/${chapters[k].id}`);
    let cur = -1;
    const go = (k) => { location.hash = hashFor(Math.max(0, Math.min(chapters.length - 1, k))); };
    const apply = (first) => {
      const r = parse();
      if (r.chapter !== cur) { ui.setChapter(r.chapter, !first); cur = r.chapter; }
      if (r.project >= 0) ui.openSheet(r.project); else ui.closeSheet();
    };
    ui.init({
      onGo: go, onStep: (d) => go(cur + d),
      onOpenProject: (i) => { location.hash = `#/projet/${encodeURIComponent(projects[i].slug)}`; },
      onCloseProject: () => { location.hash = "#/realisations"; },
      onFilter: (c) => ui.setFilter(c), onSkill: (i) => ui.selectSkill(i), onLayout: () => {}, onQuality: () => {}
    });
    document.querySelector("[data-quality-toggle]")?.remove();
    document.querySelector("[data-panel-scroll]")?.insertAdjacentHTML("afterbegin",
      '<p class="flat-note label">Cet appareil n\'affiche pas la 3D : voici le livre à plat.</p>');
    addEventListener("hashchange", () => apply(false));
    apply(true);
    B.flat = true;
  }

  function hasWebGL() {
    if (new URLSearchParams(location.search).has("sans3d")) return false; // forcer le repli (tests)
    try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); }
    catch (e) { return false; }
  }

  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  async function boot() {
    if (!hasWebGL()) return noGL("WebGL non supporté");
    ui.loader(0.05, "Préparation des encres");

    // 1. polices (avec délai maximum : on n'attend jamais indéfiniment)
    const fonts = Promise.all([
      document.fonts.load('800 100px "Bricolage Grotesque"'),
      document.fonts.load('700 40px "Bricolage Grotesque"'),
      document.fonts.load('400 30px "Bricolage Grotesque"'),
      document.fonts.load('400 30px "Instrument Serif"'),
      document.fonts.load('500 20px "JetBrains Mono"')
    ]).catch(() => {});
    await Promise.race([fonts, wait(3000)]);
    ui.loader(0.3, "Calage des plaques");

    // 2. Three.js
    let THREE;
    try { THREE = await import("three"); }
    catch (e) { return noGL("Three.js n'a pas pu être chargé (connexion ?) : " + e.message); }
    ui.loader(0.55, "Impression des pages");
    await wait(16);

    // 3. monde + livre
    const canvas = document.querySelector("[data-canvas]");
    let world;
    try { world = B.world.create(THREE, canvas); }
    catch (e) { return noGL("contexte WebGL refusé : " + e.message); }
    world.atelier = B.atelier.create(world); // lampe, bureau, feuille encrée
    const high = world.state.tier === "high";
    document.body.classList.toggle("is-lite", !high); // mode léger : vignettage en CSS au lieu du shader
    const spec = B.spreads.build({ pageRes: high ? 768 : 512, flatRes: high ? 512 : 320 });
    ui.loader(0.75, "Pliage des pop-ups");
    await wait(16);
    const book = B.createBook(world, spec);
    spec.flats.forEach((f) => book.addFlat(f));
    spec.tabs.forEach((t) => book.addTab(t));
    if (location.protocol !== "file:") B.spreads.loadImages(spec.pending, (c) => { book.markDirty(c); world.wake(); });

    // 4. compilation des shaders avant la première image (évite un à-coup)
    ui.loader(0.9, "Mise en route de la presse");
    await wait(16);
    try { world.renderer.compile(world.scene, world.camera); } catch (e) {}

    // 5. mise en scène
    const director = B.director.start(world, book);
    B.live = true;
    B.debug = { world, book, director }; // pratique pour inspecter dans la console
    ui.loader(1, "Les encres sont prêtes");
    await wait(250);
    // 6. le seuil : entrer avec le son ou en silence (ce clic est aussi le geste qui
    //    autorise l'audio dans le navigateur ; rien ne joue avant)
    ui.threshold((withSound) => {
      B.sound?.setEnabled(withSound, { ambience: withSound });
      B.ui.soundSync?.();
      ui.loaded();
      director.begin();
    });
  }

  boot().catch((e) => { console.error("[Calage]", e); noGL(e.message); });
})();
