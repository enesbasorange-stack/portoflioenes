/* =====================================================================
   RECETTE — tests de non-régression du livre, à lancer dans le navigateur.
   Ouvrir  http://localhost:5173/?recette  : le site se charge normalement,
   puis les scénarios s'exécutent et un tableau s'affiche (et dans la console).
   Chaque scénario reproduit un bug corrigé ou un cas limite :
     1. navigation PENDANT l'intro (la couverture ne doit pas revenir) ;
     2. navigation en rafale (le pompon de l'arrivée perché, aucun pompon
        perdu ni enfoncé dans le livre) ;
     3. la relève : le pompon passeur monte sur la page, elle l'emporte, il
        finit perché sur le nouveau titre ;
     4. les yeux : l'iris reste du côté de la caméra, curseur en haut, en bas,
        à gauche, à droite (il ne disparaît jamais) ;
     5. la carte du pocheton : ne traverse jamais la poche, se dégage avant de
        se redresser ;
     6. mémoire stable après trois tours complets (textures, géométries) ;
     7. fiche projet ouverte / fermée en rafale (état propre) ;
     8. redimensionnement en pleine transition ;
     9. son : toutes les commandes sans erreur, coupé à la fin ;
    10. aucune erreur JavaScript pendant toute la recette.
   La scène est avancée image par image (world.step), indépendamment de
   l'horloge : les résultats ne dépendent pas de la vitesse de la machine.
   ===================================================================== */
(function () {
  if (!new URLSearchParams(location.search).has("recette")) return;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const errs = [];
  addEventListener("error", (e) => errs.push(e.message));
  addEventListener("unhandledrejection", (e) => errs.push("promesse : " + e.reason));

  async function run() {
    const B = CALAGE.book;
    while (!B.debug?.director) await wait(100);
    const W = B.debug.world, at = W.atelier, R = W.renderer, D = B.debug.director, S = D.state, T = W.THREE;
    const P = D.pompons, list = P.pompons;
    W.renderer.setAnimationLoop(null); // la recette pilote seule l'horloge
    const go = async (h, frames = 300) => { location.hash = h; await wait(80); W.step(frames); };
    const results = [];
    const check = (name, ok, detail = "") => results.push({ test: name, ok: !!ok, detail });
    const reduced = W.state.reduced;
    const inBook = (c) => { const p = c.root.position; return Math.abs(p.x) < 0.98 && Math.abs(p.z) < 0.69 && p.y < 0.02; };
    const perched = (c) => { const t = at.titleTop(); const p = c.root.position; return t && Math.abs(p.y - t.y) < 0.05 && Math.abs(p.x - (t.x + t.w * 0.27)) < 0.08; };

    // 0. entrer en silence (le seuil) puis lancer l'intro
    document.querySelector("[data-enter-silent]")?.click();
    await wait(50);

    // 1. navigation pendant l'intro
    W.step(20); await go("#/realisations", 420);
    check("Intro interrompue → bon chapitre", at.title && Math.abs(at.titleTop().x - 0) < 0.01 && at.lamp.intensity > 1,
      `titre x=${at.titleTop().x.toFixed(2)}, lampe=${at.lamp.intensity.toFixed(0)}`);

    // 2. rafale
    for (const id of ["profil", "competences", "", "contact", "methode", "realisations", "profil", "contact"]) { location.hash = "#/" + id; await wait(40); W.step(6); }
    W.step(900);
    const lost = list.filter((c) => !c.root.visible || !isFinite(c.root.position.x) || inBook(c));
    check("Rafale → hôte perché, aucun pompon perdu", perched(list[5]) && lost.length === 0, `hôte y=${list[5].root.position.y.toFixed(2)}, perdus=${lost.map((c) => c.cfg.name).join(",") || "0"}`);

    // 3. la relève (une seule page, animations actives)
    await go("#/competences", 900);
    if (reduced) check("Relève (animations réduites : placement direct)", perched(list[3]), "");
    else {
      location.hash = "#/methode"; await wait(60);
      let rode = false, maxY = 0;
      for (let f = 0; f < 240; f++) { W.step(1); if (list[4].ride) rode = true; maxY = Math.max(maxY, list[4].root.position.y); }
      W.step(400);
      check("Relève : le passeur monte sur la page et finit perché", rode && perched(list[4]) && list[3].slot === "L", `porté=${rode}, y max=${maxY.toFixed(2)}, ancien hôte → ${list[3].slot}`);
    }

    // 4. les yeux (le défaut « yeux qui disparaissent quand le curseur descend »)
    const cam = new T.Vector3(), ball = new T.Vector3(), iris = new T.Vector3();
    let worst = 1, where = "";
    for (const [name, ptr] of [["bas", { x: 0, y: -1 }], ["haut", { x: 0, y: 1 }], ["gauche", { x: -1, y: 0 }], ["droite", { x: 1, y: 0 }], ["coin bas", { x: 1, y: -1 }]]) {
      P.setPointer(ptr); W.step(40);
      W.camera.getWorldPosition(cam);
      list.forEach((c) => c.eyes.forEach((e) => {
        e.socket.getWorldPosition(ball); e.iris.getWorldPosition(iris);
        const d = iris.sub(ball).normalize().dot(cam.clone().sub(ball).normalize());
        if (d < worst) { worst = d; where = `${c.cfg.name}, curseur ${name}`; }
      }));
    }
    P.setPointer(null);
    check("Yeux : l'iris reste tourné vers la caméra", worst > 0.25, `pire alignement ${worst.toFixed(2)} (${where})`);

    // 5. le pocheton
    const K = D.mech.pocket;
    let low = 9;
    for (let o = 0.55; o <= 1.0001; o += 0.005) {
      const p = K.pose(o), half = 0.17 * Math.cos(p.th);
      if (p.z + half > 0.1 && p.z - half < 0.46) low = Math.min(low, K.lowest(o));
    }
    const clear = K.pose(0.55).z + 0.17;
    check("Carte : jamais dans la poche, dégagée avant de pivoter", low > 0.01 && clear < 0.1 && K.pose(0.3).th === 0, `marge mini ${low.toFixed(3)}, bord bas à la sortie ${clear.toFixed(3)} (ouverture 0,100)`);

    // 6. mémoire
    await go("#/", 300); const m0 = { ...R.info.memory };
    for (let lap = 0; lap < 3; lap++) for (const id of ["profil", "realisations", "competences", "methode", "contact", ""]) await go("#/" + id, 140);
    W.step(600);
    const m1 = R.info.memory;
    check("Mémoire stable (3 tours)", m1.textures <= m0.textures + 2 && m1.geometries <= m0.geometries + 2, `textures ${m0.textures}→${m1.textures}, géométries ${m0.geometries}→${m1.geometries}`);

    // 7. fiche en rafale
    await go("#/realisations", 300);
    for (let i = 0; i < 4; i++) { location.hash = "#/projet/" + (CALAGE.projects[1]?.slug || ""); await wait(60); W.step(10); location.hash = "#/realisations"; await wait(60); W.step(10); }
    W.step(300); await wait(600);
    check("Fiche en rafale → état propre", S.sheet === -1 && !document.body.classList.contains("has-sheet"), `S.sheet=${S.sheet}`);

    // 8. redimensionnement pendant une transition
    location.hash = "#/methode"; await wait(60); W.step(20); dispatchEvent(new Event("resize")); await wait(200); W.step(700);
    check("Redimensionnement en transition", location.hash === "#/methode" && perched(list[4]), "");

    // 9. son
    try {
      B.sound.setFx(true); B.sound.setAmbience(true);
      B.sound.page(0, 1); B.sound.cover(0, 1); B.sound.cover(0, 1, true); B.sound.pop(); B.sound.tick(); B.sound.slide(); B.sound.whoosh();
      B.sound.blop(2); B.sound.chirp(3); B.sound.clac(); B.sound.voice(5); B.sound.breeze(1); B.sound.step(1); B.sound.inkPass(1); B.sound.chapter(2);
      B.sound.setAmbience(false); B.sound.setFx(false);
      check("Son : commandes sans erreur, coupé à la fin", !B.sound.enabled, "");
    } catch (e) { check("Son : commandes sans erreur", false, e.message); }

    // 10. erreurs
    check("Aucune erreur JavaScript", errs.length === 0, errs.slice(0, 3).join(" | "));

    W.start && 0; // (la boucle reprend au rechargement)
    console.table(results);
    const ok = results.every((r) => r.ok);
    const box = document.createElement("pre");
    box.setAttribute("role", "status");
    box.style.cssText = "position:fixed;left:12px;bottom:80px;z-index:9999;max-width:min(560px,92vw);padding:12px 14px;margin:0;background:#17161a;color:#f3efe7;font:12px/1.5 'JetBrains Mono',monospace;border-radius:4px;white-space:pre-wrap";
    box.textContent = `RECETTE : ${ok ? "tout passe" : "ÉCHECS"} (${results.filter((r) => r.ok).length}/${results.length})\n` + results.map((r) => `${r.ok ? "✓" : "✗"} ${r.test}${r.detail ? "  — " + r.detail : ""}`).join("\n");
    document.body.appendChild(box);
    window.__recette = { ok, results };
  }
  addEventListener("load", () => setTimeout(run, 500));
})();
