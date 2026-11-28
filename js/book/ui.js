/* =====================================================================
   UI — la couche HTML du livre : fiche de travail par chapitre,
   intercalaires, fiche projet, filtres, réglages, annonces.
   Tout le contenu du portfolio existe ici en HTML sémantique :
   la 3D est une mise en scène, jamais le seul accès à l'information.
   Vocabulaire visuel : docs/DESIGN-SYSTEM.md
   ===================================================================== */
(function () {
  const C = window.CALAGE;
  const B = (C.book = C.book || {});
  const { $, $$, esc, pad, isSet, fullName } = C.utils;

  let cb = {};               // callbacks fournis par le directeur
  let lastFocus = null;
  const TOTAL = "05";
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  };
  const mobile = () => matchMedia("(max-width: 760px)").matches;

  /* Un titre découpé en lettres (pour la composition lettre à lettre) ;
     le titre entier reste lisible par les lecteurs d'écran via aria-label. */
  function letters(t) {
    let i = 0;
    return String(t).split(" ").map((w) => `<span aria-hidden="true" style="white-space:nowrap">${[...w].map((c) => `<span class="ch" style="--i:${i++}">${esc(c)}</span>`).join("")}</span>`).join(" ");
  }

  /* Le guide du chapitre : son pompon (le même que dans la scène et sur la page imprimée). */
  function guide(k) {
    const ch = B.chapters[k], cast = B.pompons?.CAST?.[k];
    if (!ch || !cast) return "";
    const c = ch.ink === "ink" ? "var(--ink)" : `var(--ink-${ch.ink})`;
    return `<p class="guide" style="--c:${c}">${dropSVG()}<span><b class="guide__name">Votre guide · ${esc(cast.name)}</b><span class="guide__trait">${esc(cast.trait)}</span></span></p>`;
  }
  /* En-tête commun d'un chapitre : folio, titre (h1, calé), chapeau. */
  function head(k, passName, title, lede) {
    return `
      <header class="pchap__head">
        <p class="folio label"><span class="swatch-dot" aria-hidden="true"></span><b>${pad(k)}</b><span aria-hidden="true">/ ${TOTAL}</span><span class="folio__name">${esc(passName)}</span></p>
        <h1 class="pchap__title" id="pc-${k}" data-text="${esc(title)}" aria-label="${esc(title)}">${letters(title)}</h1>
        ${guide(k)}
        ${lede ? `<p class="pchap__lede">${lede}</p>` : ""}
      </header>`;
  }

  /* ---------- Rendu des sections ------------------------------------------ */
  function sectionCover() {
    const p = C.profile || {};
    const facts = [p.role, p.year, p.school].filter(isSet);
    const guided = store.get("calage-guided") === "1";
    return `
      <section class="pchap" data-chapter="0" aria-labelledby="pc-0">
        ${head(0, "Couverture", fullName() || "Portfolio", esc(p.tagline || ""))}
        <div class="pchap__actions">
          <button class="btn btn--solid" type="button" data-go="1">Ouvrir le livre <span class="arrow" aria-hidden="true">→</span></button>
          <button class="link" type="button" data-go="2">Voir les réalisations</button>
        </div>
        <ul class="facts">
          ${facts.map((t) => `<li>${esc(t)}</li>`).join("")}
          ${isSet(p.available) ? `<li class="is-live">${esc(p.available)}</li>` : ""}
        </ul>
        <details class="howto" ${guided ? "" : "open"} data-howto>
          <summary>Comment feuilleter</summary>
          <dl class="gestures">
            <div><dt>Tourner</dt><dd>Tirez un coin de page, ou molette et flèches ← →.</dd></div>
            <div><dt>Ouvrir</dt><dd>Touchez une affiche : sa fiche vient à vous.</dd></div>
            <div><dt>Manipuler</dt><dd>Rabat, roue, languette, pochette : tout se déplie.</dd></div>
          </dl>
          <p class="howto__note">Tout ce que montre le livre est aussi écrit dans cette fiche, accessible au clavier.</p>
        </details>
      </section>`;
  }

  function sectionProfile() {
    const p = C.profile || {}, a = p.about || {};
    return `
      <section class="pchap" data-chapter="1" aria-labelledby="pc-1" hidden>
        ${head(1, "Le profil", "Profil", "")}
        ${isSet(a.quote) ? `<blockquote class="pchap__quote">« ${esc(a.quote)} »</blockquote>` : ""}
        <div class="pchap__sub">${(a.intro || []).map((t) => `<p>${esc(t)}</p>`).join("")}</div>
        ${(a.interests || []).length ? `<div class="pchap__sub"><h2>Centres d'intérêt</h2><ul class="inline-list">${a.interests.map((t) => `<li>${esc(t)}</li>`).join("")}</ul></div>` : ""}
        ${isSet(a.goals) ? `<div class="pchap__sub"><h2>Objectif</h2><p>${esc(a.goals)}</p></div>` : ""}
        <div class="pchap__sub">
          <h2>Parcours</h2>
          <ol class="ptimeline">
            ${(p.timeline || []).map((t) => `<li><p class="label">${esc(t.period)}${isSet(t.place) ? ` · ${esc(t.place)}` : ""}</p><p class="ptimeline__title">${esc(t.title)}</p><p>${esc(t.text)}</p></li>`).join("")}
          </ol>
        </div>
      </section>`;
  }

  function sectionWorks() {
    const projects = C.projects || [];
    const counts = projects.reduce((acc, p) => ((acc[p.category] = (acc[p.category] || 0) + 1), acc), {});
    const cats = Object.keys(C.categories).filter((k) => counts[k]);
    return `
      <section class="pchap" data-chapter="2" aria-labelledby="pc-2" hidden>
        ${head(2, "Le tirage", "Réalisations", "Une encre par discipline. Filtrez : les autres affiches se replient.")}
        <div class="pfilters" role="group" aria-label="Filtrer par discipline">
          <button type="button" class="chooser" data-filter="all" aria-pressed="true">Tout <span class="chooser__n">${projects.length}</span></button>
          ${cats.map((k) => `<button type="button" class="chooser" data-filter="${k}" data-ink="${C.categories[k].ink}" aria-pressed="false">${esc(C.categories[k].short)} <span class="chooser__n">${counts[k]}</span></button>`).join("")}
        </div>
        <p class="sr-only" aria-live="polite" data-filter-status></p>
        <ol class="plist">
          ${projects.map((p, i) => {
            const c = C.categories[p.category] || {};
            return `<li data-cat="${esc(p.category)}" data-ink="${esc(c.ink || "ink")}">
              <button type="button" class="plist__btn" data-open-project="${i}">
                <span class="plist__num label">${pad(i + 1)}</span>
                <span class="plist__title">${esc(p.title)}</span>
                <span class="plist__go" aria-hidden="true">→</span>
                <span class="plist__meta label"><span class="swatch-dot" aria-hidden="true"></span>${esc(c.short || "")} · ${esc(p.year || "")}${p.demo ? ' · <span class="demo-mark">démo</span>' : ""}</span>
              </button></li>`;
          }).join("")}
        </ol>
        ${projects.length > B.MAX_CARDS ? `<p class="muted">Le livre montre les ${B.MAX_CARDS} premières affiches ; la liste contient tout.</p>` : ""}
      </section>`;
  }

  function sectionSkills() {
    const groups = C.skills || [], levels = C.levels || [];
    const dens = (l) => `<span class="density" aria-hidden="true">${[1, 2, 3, 4].map((n) => `<i class="${n <= l ? "on" : ""}"></i>`).join("")}</span>`;
    return `
      <section class="pchap" data-chapter="3" aria-labelledby="pc-3" hidden>
        ${head(3, "Le nuancier", "Compétences", "Une densité d'encre honnête, de 1 à 4.")}
        <p class="legend label">${levels.map((l, i) => `<span>${i + 1} · ${esc(l)}</span>`).join("")}</p>
        <div class="pskills" role="group" aria-label="Familles de compétences">
          ${groups.map((g, i) => `<button type="button" class="chooser" data-skill="${i}" data-ink="${esc(g.ink)}" aria-pressed="${i === 0}">${esc(g.name)}</button>`).join("")}
        </div>
        ${groups.map((g, i) => `
          <div class="pskill__panel" data-skill-panel="${i}" data-ink="${esc(g.ink)}" ${i ? "hidden" : ""}>
            <h2>${esc(g.name)}</h2>
            ${isSet(g.note) ? `<p class="muted">${esc(g.note)}</p>` : ""}
            <ul class="skilllist">
              ${g.items.map((s) => `<li><span class="skilllist__name">${esc(s.name)}</span>${dens(s.level)}<span class="skilllist__lvl label">${esc(levels[s.level - 1] || "")} · ${s.level}/4</span></li>`).join("")}
            </ul>
          </div>`).join("")}
      </section>`;
  }

  function sectionMethod() {
    return `
      <section class="pchap" data-chapter="4" aria-labelledby="pc-4" hidden>
        ${head(4, "La méthode", "Méthode", "De la question au projet fini, passe après passe.")}
        <ol class="psteps">
          ${(C.method || []).map((s, i) => `<li data-step="${i}"><span class="psteps__num" aria-hidden="true">${pad(i + 1)}</span><div><h2>${esc(s.title)}</h2><p>${esc(s.text)}</p></div></li>`).join("")}
        </ol>
      </section>`;
  }

  function sectionContact() {
    return `
      <section class="pchap" data-chapter="5" aria-labelledby="pc-5" hidden>
        ${head(5, "Bon à tirer", "Contact", "Un stage, un projet, une question : il ne manque que votre signature.")}
        <div class="contact__mail">
          <a data-bind="email-link" href="#"></a>
          <button class="btn" type="button" data-copy-email>Copier l'adresse</button>
          <p class="copy-status label" aria-live="polite" data-slot="copy-status"></p>
        </div>
        <div class="contact__links" data-slot="socials"></div>
        <form class="bat" novalidate data-slot="form" aria-labelledby="bat-title">
          <div class="bat__head label"><span id="bat-title">Bon à tirer · formulaire</span><span aria-hidden="true">N° 001</span></div>
          <div class="field"><label for="f-name">Nom</label><input id="f-name" name="name" type="text" autocomplete="name" required aria-describedby="f-name-err"><p class="field__error" id="f-name-err"></p></div>
          <div class="field"><label for="f-email">E-mail</label><input id="f-email" name="email" type="email" autocomplete="email" inputmode="email" required aria-describedby="f-email-err"><p class="field__error" id="f-email-err"></p></div>
          <div class="field"><label for="f-msg">Message</label><textarea id="f-msg" name="message" required aria-describedby="f-msg-err"></textarea><p class="field__error" id="f-msg-err"></p></div>
          <div class="hp" aria-hidden="true"><label for="f-company">Ne pas remplir</label><input id="f-company" name="_gotcha" tabindex="-1" autocomplete="off"></div>
          <div class="bat__foot"><p class="label field__hint" data-slot="form-mode"></p><button class="btn btn--solid" type="submit">Signer le BAT <span class="arrow" aria-hidden="true">→</span></button></div>
          <p class="bat__status" role="status" data-slot="form-status"></p>
        </form>
      </section>`;
  }

  /* ---------- Initialisation ---------------------------------------------- */
  function init(callbacks) {
    cb = callbacks;
    const scroll = $("[data-panel-scroll]");
    scroll.innerHTML = sectionCover() + sectionProfile() + sectionWorks() + sectionSkills() + sectionMethod() + sectionContact();

    // textes communs
    C.utils.bindText({ fullname: fullName() || "Portfolio" });
    const email = C.profile?.contact?.email;
    $$('[data-bind="email-link"]').forEach((a) => { if (isSet(email)) { a.href = `mailto:${email}`; a.textContent = email; } else a.remove(); });
    C.sections?.contact?.init(); // formulaire, copie de l'adresse, réseaux
    // l'avion s'envole quand le message part
    const st = $('[data-slot="form-status"]');
    if (st) new MutationObserver(() => { if (st.dataset.state === "ok") cb.onSent?.(); }).observe(st, { attributes: true, attributeFilter: ["data-state"] });

    // intercalaires HTML
    $("[data-tabs]").innerHTML = B.chapters.map((c, i) => `
      <li><button type="button" class="tabs__item" data-go="${i}" data-ink="${c.ink}">
        ${dropSVG()}<span class="tabs__num">${c.num}</span><span class="tabs__name">${esc(c.name)}</span>
      </button></li>`).join("");

    // délégation d'événements
    document.addEventListener("click", (e) => {
      const go = e.target.closest("[data-go]");
      if (go) { cb.onGo(+go.dataset.go); return; }
      const op = e.target.closest("[data-open-project]");
      if (op) { cb.onOpenProject(+op.dataset.openProject, null); return; }
      const f = e.target.closest("[data-filter]");
      if (f) { cb.onFilter(f.dataset.filter); return; }
      const sk = e.target.closest("[data-skill]");
      if (sk) { cb.onSkill(+sk.dataset.skill); return; }
    });
    $("[data-prev]").addEventListener("click", () => cb.onStep(-1));
    $("[data-next]").addEventListener("click", () => cb.onStep(1));

    initPanel();
    initMarks();
    // les yeux des pompons de l'interface suivent le curseur (une seule écriture par image)
    let raf = 0, lx = 0, ly = 0;
    addEventListener("pointermove", (e) => {
      lx = Math.max(-1, Math.min(1, (e.clientX / innerWidth - 0.5) * 2.4));
      ly = Math.max(-1, Math.min(1, (e.clientY / innerHeight - 0.85) * 2.4));
      if (!raf) raf = requestAnimationFrame(() => { raf = 0; document.documentElement.style.setProperty("--lx", lx.toFixed(2)); document.documentElement.style.setProperty("--ly", ly.toFixed(2)); });
    }, { passive: true });

    // fiche projet
    $("[data-sheet-close]").addEventListener("click", () => cb.onCloseProject());
    $("[data-sheet]").addEventListener("keydown", (e) => {
      if (e.key === "Escape") { e.stopPropagation(); cb.onCloseProject(); }
      if (e.key === "Tab") trap(e, $("[data-sheet]"));
    });
    // partager une réalisation : l'adresse du livre ouvert sur sa fiche
    $("[data-sheet-share]").addEventListener("click", async (e) => {
      const b = e.currentTarget;
      try { await navigator.clipboard.writeText(location.href); b.firstChild.textContent = "Lien copié "; say("Lien de la réalisation copié"); }
      catch (err) { b.firstChild.textContent = location.href + " "; }
    });
    // un clic hors de la feuille (sur l'atelier assombri) la referme
    $("[data-sheet]").addEventListener("click", (e) => { if (e.target === e.currentTarget) cb.onCloseProject(); });

    // réglages
    const ob = $("[data-options-btn]"), opts = $("#options");
    const closeOpts = (focus) => { opts.hidden = true; ob.setAttribute("aria-expanded", "false"); if (focus) ob.focus(); };
    ob.addEventListener("click", () => { const o = opts.hidden; opts.hidden = !o; ob.setAttribute("aria-expanded", String(o)); if (o) opts.querySelector("button, a")?.focus(); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !opts.hidden) closeOpts(true); });
    document.addEventListener("click", (e) => { if (!opts.hidden && !e.target.closest("#options, [data-options-btn]")) closeOpts(false); });

    const mt = $("[data-motion-toggle]");
    setSwitch(mt, !C.utils.reducedMotion, "Pages qui tournent, encre, intro", "Réduites : le livre se pose sans bouger");
    mt.addEventListener("click", () => { store.set("calage-motion", C.utils.reducedMotion ? "on" : "off"); location.reload(); });
    $("[data-quality-toggle]").addEventListener("click", () => cb.onQuality());
    // le son : effets et ambiance séparés, plus un bouton rapide dans l'en-tête (tout / rien)
    const fxBtn = $("[data-sound-toggle]"), ambBtn = $("[data-amb-toggle]"), quick = $("[data-sound-quick]");
    const soundSync = () => {
      setSwitch(fxBtn, !!B.sound?.fx, "Papier, pliures, gouttes", "Coupés");
      setSwitch(ambBtn, !!B.sound?.ambience, "Une nappe très douce, à l'encre du chapitre", "Coupée");
      const on = !!B.sound?.enabled;
      quick.setAttribute("aria-pressed", String(on));
      $("[data-sound-quick-label]").textContent = on ? "Couper le son" : "Activer le son";
      quick.title = on ? "Couper le son" : "Activer le son";
    };
    B.ui.soundSync = soundSync;
    soundSync();
    fxBtn.addEventListener("click", () => { B.sound?.setFx(!B.sound.fx); soundSync(); say(B.sound.fx ? "Effets sonores activés" : "Effets sonores coupés"); });
    ambBtn.addEventListener("click", () => { B.sound?.setAmbience(!B.sound.ambience); soundSync(); say(B.sound.ambience ? "Ambiance activée" : "Ambiance coupée"); });
    quick.addEventListener("click", () => { const on = !B.sound.enabled; B.sound?.setEnabled(on, { ambience: on }); soundSync(); say(on ? "Son activé" : "Son coupé"); });
  }

  /* ---------- Marques de calage -------------------------------------------
     Six gestes à découvrir. Chaque geste trouvé pose une marque de repérage
     à l'encre de son chapitre ; la liste sert aussi de guide (un clic mène
     au chapitre où se cache le geste). Mémorisé sur l'appareil. */
  const MARKS = [
    { id: "page", ch: 0, ink: "ink", who: "Plomb", name: "Tourner une page à la main", where: "Saisir un coin et tirer" },
    { id: "rabat", ch: 1, ink: "pink", who: "Bulle", name: "Soulever le rabat", where: "Profil" },
    { id: "affiche", ch: 2, ink: "blue", who: "Brume", name: "Faire venir une affiche", where: "Réalisations" },
    { id: "roue", ch: 3, ink: "yellow", who: "Zeste", name: "Tourner la roue du nuancier", where: "Compétences" },
    { id: "languette", ch: 4, ink: "green", who: "Mousse", name: "Tirer la languette", where: "Méthode" },
    { id: "pochette", ch: 5, ink: "orange", who: "Braise", name: "Sortir la carte de la pochette", where: "Contact" }
  ];
  /* Un pompon en 2D (le même que dans la scène) : boule de fibres à l'encre --c
     (contour festonné), deux yeux ronds dont l'iris suit le curseur (--lx, --ly,
     course bornée à l'intérieur du blanc : l'iris ne sort jamais de l'œil), un
     reflet fixe ; double d'encre décalé tant qu'il n'est pas encré (.is-cale). */
  const FUZZ_PATH = (() => {
    let d = "";
    const N = 26, cx = 20, cy = 27;
    for (let k = 0; k <= N; k++) {
      const a = (k / N) * Math.PI * 2, r = k % 2 ? 16.2 : 14.4;
      const x = (cx + Math.cos(a) * r).toFixed(1), y = (cy + Math.sin(a) * r * 0.94).toFixed(1);
      d += (k ? "L" : "M") + x + " " + y;
    }
    return d + "Z";
  })();
  function dropSVG() {
    const eye = (x) => `<g class="drop__eye"><circle cx="${x}" cy="25" r="4.9" fill="#fbf7ef" stroke="#17161a" stroke-width="1.2"/><g class="drop__pupil"><circle cx="${x}" cy="25.4" r="2.6" fill="#121116"/></g><circle cx="${x - 1.3}" cy="23.7" r="0.95" fill="#fff"/></g>`;
    return `<svg class="drop" viewBox="0 0 40 46" aria-hidden="true"><path class="drop__ghost" d="${FUZZ_PATH}"/><path class="drop__body" d="${FUZZ_PATH}"/>${eye(14.5)}${eye(25.5)}</svg>`;
  }  const MARK_SVG = dropSVG();
  let found = new Set();
  try { found = new Set(JSON.parse(store.get("calage-marks") || "[]")); } catch (e) {}
  function renderMarks() {
    $("[data-marks-dots]").innerHTML = MARKS.map((m) => `<i data-ink="${m.ink}" class="${found.has(m.id) ? "is-on" : ""}">${MARK_SVG}</i>`).join("");
    $("[data-marks-n]").textContent = found.size;
    $("[data-marks-list]").innerHTML = MARKS.map((m) => `
      <li><button type="button" class="marks__item ${found.has(m.id) ? "is-on" : ""}" data-go="${m.ch}" data-ink="${m.ink}">
        <span class="marks__icon" aria-hidden="true">${MARK_SVG}</span>
        <span class="marks__name"><b class="marks__who">${esc(m.who)}</b> ${esc(m.name)}<span class="marks__trait">${esc(B.pompons?.CAST?.[m.ch]?.trait || "")}</span></span>
        <span class="marks__where label">${found.has(m.id) ? "Encré" : esc(m.where)}</span>
      </button></li>`).join("");
    document.body.classList.toggle("is-complete", found.size === MARKS.length);
    // l'encrier : le pompon d'un chapitre est encré quand son geste est trouvé
    MARKS.forEach((m) => $(`.tabs__item[data-go="${m.ch}"]`)?.classList.toggle("is-cale", found.has(m.id)));
    $$(".marks__item, .hud-marks__dots i").forEach((el) => el.classList.toggle("is-cale", el.classList.contains("is-on")));
  }
  function mark(id) {
    if (found.has(id) || !MARKS.some((m) => m.id === id)) return;
    found.add(id);
    store.set("calage-marks", JSON.stringify([...found]));
    renderMarks();
    cb.onMark?.(id);
    const btn = $("[data-marks-btn]");
    btn.classList.remove("is-new"); void btn.offsetWidth; btn.classList.add("is-new");
    const m = MARKS.find((x) => x.id === id);
    if (found.size === MARKS.length) {
      say("Six pompons sur six : tout le pays est encré.");
      hint("Tout le pays est encré · vous avez tout déplié");
      setTimeout(() => hint(""), 5200);
    } else say(`${m.who} est encré : ${m.name}. ${found.size} sur 6.`);
  }
  function initMarks() {
    renderMarks();
    const b = $("[data-marks-btn]"), p = $("[data-marks]");
    const close = (focus) => { p.hidden = true; b.setAttribute("aria-expanded", "false"); if (focus) b.focus(); };
    b.addEventListener("click", () => { const o = p.hidden; p.hidden = !o; b.setAttribute("aria-expanded", String(o)); if (o) p.querySelector("button")?.focus(); });
    p.addEventListener("click", (e) => { if (e.target.closest("[data-go]")) close(false); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !p.hidden) close(true); });
    document.addEventListener("click", (e) => { if (!p.hidden && !e.target.closest("[data-marks], [data-marks-btn]")) close(false); });
  }

  function setSwitch(btn, on, onText, offText) {
    if (!btn) return;
    btn.setAttribute("aria-checked", String(on));
    const s = btn.querySelector("[data-state]");
    if (s) s.textContent = on ? onText : offText;
  }

  /* ---------- La fiche de travail : repliable (bureau) ou à trois hauteurs (mobile) */
  const SNAPS = ["peek", "half", "full"];
  function initPanel() {
    const toggle = $("[data-panel-toggle]"), panel = $("[data-panel]");
    let drag = null, moved = false;
    toggle.addEventListener("click", () => {
      if (moved) { moved = false; return; } // fin d'un glissé, pas un clic
      if (mobile()) setSnap(panel.dataset.snap === "peek" ? "half" : "peek");
      else setPanelOpen(toggle.getAttribute("aria-expanded") !== "true");
    });
    // mobile : glisser la poignée vers le haut ou le bas
    toggle.addEventListener("pointerdown", (e) => {
      if (!mobile()) return;
      drag = { y: e.clientY, h: panel.getBoundingClientRect().height };
      moved = false;
      toggle.setPointerCapture(e.pointerId);
    });
    toggle.addEventListener("pointermove", (e) => {
      if (!drag) return;
      const dy = drag.y - e.clientY;
      if (Math.abs(dy) > 6) moved = true;
      if (moved) { panel.style.transition = "none"; panel.style.height = Math.max(90, drag.h + dy) + "px"; }
    });
    const end = (e) => {
      if (!drag) return;
      const dy = drag.y - e.clientY, H = innerHeight;
      panel.style.transition = ""; panel.style.height = "";
      if (moved) {
        const h = drag.h + dy;
        // la hauteur la plus proche, avec une préférence pour le sens du geste
        const heights = { peek: 112, half: H * 0.46, full: H * 0.85 };
        let best = "half", bd = Infinity;
        SNAPS.forEach((s) => { const d = Math.abs(heights[s] - (h + Math.sign(dy) * 40)); if (d < bd) { bd = d; best = s; } });
        setSnap(best);
      }
      drag = null;
    };
    toggle.addEventListener("pointerup", end);
    toggle.addEventListener("pointercancel", end);
    // passage bureau ↔ mobile (rotation, fenêtre redimensionnée) : on repart d'un état propre
    matchMedia("(max-width: 760px)").addEventListener("change", () => setPanelOpen(true));
    setPanelOpen(true);
  }
  function setSnap(s) {
    const panel = $("[data-panel]"), toggle = $("[data-panel-toggle]");
    panel.dataset.snap = s;
    toggle.setAttribute("aria-expanded", String(s !== "peek"));
    $("[data-panel-toggle-label]").textContent = s === "peek" ? "Afficher le texte" : "Réduire le texte";
    panel.classList.remove("is-collapsed");
    setTimeout(() => cb.onLayout?.(), 460);
  }
  function setPanelOpen(open) {
    if (mobile()) { setSnap(open ? "half" : "peek"); return; }
    const toggle = $("[data-panel-toggle]"), panel = $("[data-panel]");
    toggle.setAttribute("aria-expanded", String(open));
    $("[data-panel-toggle-label]").textContent = open ? "Masquer le texte" : "Afficher le texte";
    panel.classList.toggle("is-collapsed", !open);
    cb.onLayout?.();
  }

  function trap(e, root) {
    const f = $$("a[href], button:not([disabled]), input, textarea, iframe, video, [tabindex]:not([tabindex='-1'])", root).filter((el) => el.offsetParent !== null);
    if (!f.length) return;
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  /* ---------- État ------------------------------------------------------- */
  function setChapter(k, announce = true) {
    const ch = B.chapters[k];
    $$(".pchap").forEach((s) => {
      const on = +s.dataset.chapter === k;
      s.hidden = !on;
      if (on && announce && !C.utils.reducedMotion) calage(s);
    });
    $("[data-panel-scroll]").scrollTop = 0;
    $$(".tabs__item").forEach((b) => { if (+b.dataset.go === k) b.setAttribute("aria-current", "step"); else b.removeAttribute("aria-current"); });
    $(".tabs__item[aria-current]")?.scrollIntoView({ block: "nearest", inline: "nearest" });
    $("[data-prev]").disabled = k === 0;
    $("[data-next]").disabled = k === B.chapters.length - 1;
    document.body.dataset.chapter = k;
    document.title = k === 0 ? `${fullName() || "Portfolio"} · Papillote, le livre animé` : `${ch.name} · ${fullName() || "Portfolio"} · Papillote`;
    if (k > 0 && store.get("calage-guided") !== "1") { store.set("calage-guided", "1"); }
    if (announce) say(`Chapitre ${ch.num} : ${ch.name}`);
  }
  /* Le calage : le titre arrive mal repéré et se cale pendant que la page se pose,
     le reste de la fiche s'imprime ligne à ligne juste après. */
  function calage(s) {
    [...s.children].forEach((el, i) => el.style.setProperty("--k", i));
    s.classList.remove("is-set");
    s.classList.add("is-calage");
    void s.offsetWidth;
    s.classList.add("is-set");
    s.classList.remove("is-calage");
  }

  function setFilter(cat) {
    $$("[data-filter]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.filter === cat)));
    let n = 0;
    $$(".plist li").forEach((li) => { const show = cat === "all" || li.dataset.cat === cat; li.hidden = !show; n += show; });
    $("[data-filter-status]").textContent = `${n} réalisation${n > 1 ? "s" : ""} affichée${n > 1 ? "s" : ""}.`;
  }
  function selectSkill(i) {
    $$("[data-skill]").forEach((b) => b.setAttribute("aria-pressed", String(+b.dataset.skill === i)));
    $$("[data-skill-panel]").forEach((p) => (p.hidden = +p.dataset.skillPanel !== i));
  }
  function selectStep(i) {
    $$(".psteps li").forEach((li) => li.classList.toggle("is-on", +li.dataset.step === i));
    $(`.psteps li[data-step="${i}"]`)?.scrollIntoView({ block: "nearest", behavior: C.utils.reducedMotion ? "auto" : "smooth" });
  }

  /* ---------- Fiche projet ------------------------------------------------- */
  function openSheet(i) {
    const projects = C.projects || [], p = projects[i];
    if (!p) return;
    lastFocus = lastFocus || document.activeElement;
    const sheet = $("[data-sheet]"), content = $("[data-sheet-content]");
    const cat = C.categories[p.category] || {};
    content.dataset.ink = cat.ink || "ink";
    content.innerHTML = C.projectView.render(p, i, { titleTag: "h2", titleId: "sheet-title", idPrefix: "sh" });
    C.utils.primePrinted(content);
    $$("[data-reveal]", content).forEach((el) => el.classList.add("is-in"));
    const share = $("[data-sheet-share]");
    share.firstChild.textContent = "Copier le lien ";
    const prev = projects[(i - 1 + projects.length) % projects.length], next = projects[(i + 1) % projects.length];
    $("[data-sheet-nav]").innerHTML = projects.length > 1 ? `
      <button type="button" class="link" data-open-project="${(i - 1 + projects.length) % projects.length}"><span class="arrow" aria-hidden="true">←</span> ${esc(prev.title)}</button>
      <button type="button" class="link" data-open-project="${(i + 1) % projects.length}">${esc(next.title)} <span class="arrow" aria-hidden="true">→</span></button>` : "";
    sheet.hidden = false;
    sheet.scrollTop = 0;
    requestAnimationFrame(() => requestAnimationFrame(() => sheet.classList.add("is-open")));
    document.body.classList.add("has-sheet");
    [$(".panel"), $(".tabs"), $(".hud-top"), $(".stage")].forEach((el) => el && (el.inert = true));
    setTimeout(() => $("#sheet-title")?.focus({ preventScroll: true }), 60);
    $("#sheet-title")?.setAttribute("tabindex", "-1");
    say(`Fiche ouverte : ${p.title}`);
  }
  function closeSheet() {
    const sheet = $("[data-sheet]");
    if (sheet.hidden) return;
    sheet.classList.remove("is-open");
    document.body.classList.remove("has-sheet");
    [$(".panel"), $(".tabs"), $(".hud-top"), $(".stage")].forEach((el) => el && (el.inert = false));
    setTimeout(() => { sheet.hidden = true; $("[data-sheet-content]").innerHTML = ""; }, C.utils.reducedMotion ? 0 : 400);
    // retour du focus : l'élément d'origine, sinon la fiche de travail (jamais « perdu » sur body)
    const back = lastFocus && lastFocus !== document.body && document.contains(lastFocus) ? lastFocus : $("[data-panel]");
    back?.focus?.({ preventScroll: true });
    lastFocus = null;
  }
  const sheetOpen = () => !$("[data-sheet]").hidden;

  /* ---------- Divers ------------------------------------------------------ */
  function say(t) { const a = $("[data-announcer]"); a.textContent = ""; setTimeout(() => (a.textContent = t), 30); }
  function tip(text, x, y) {
    const el = $("[data-tip]");
    if (!text) { el.classList.remove("is-on"); return; }
    el.textContent = text; el.classList.add("is-on");
    el.style.transform = `translate3d(${x + 16}px, ${y + 18}px, 0)`;
  }
  /* Indication de geste : centrée sur la zone du livre, pas sur l'écran entier */
  function hint(text) {
    const el = $("[data-hint]");
    const v = viewRect();
    el.style.setProperty("--hint-x", `${v.x + v.w / 2}px`);
    el.textContent = text || "";
    el.classList.toggle("is-on", !!text);
  }
  function loader(p, label) {
    $("[data-loader-num]").textContent = Math.round(p * 100);
    if (label) $("[data-loader-step]").textContent = label;
    document.querySelector(".loader__bar i").style.transform = `scaleX(${p})`;
    document.querySelector(".loader__mark")?.style.setProperty("--p", p);
    if (p >= 1) document.querySelector(".loader")?.classList.add("is-ready"); // la goutte tombe dans le C
  }
  /* Le seuil : deux portes. Le clic est aussi le geste qui autorise l'audio. */
  function threshold(go) {
    const box = $("[data-enter]");
    if (!box) { go(false); return; }
    $(".loader__row")?.setAttribute("hidden", "");
    $(".loader__bar")?.setAttribute("hidden", "");
    box.hidden = false;
    const done = (withSound) => { box.hidden = true; go(withSound); };
    $("[data-enter-sound]").addEventListener("click", () => done(true), { once: true });
    $("[data-enter-silent]").addEventListener("click", () => done(false), { once: true });
    setTimeout(() => $("[data-enter-sound]").focus({ preventScroll: true }), 50);
  }
  function loaded() { const l = $(".loader"); l.classList.add("is-done"); setTimeout(() => l.remove(), 900); }
  /* Zone de l'écran laissée libre pour le livre (hors fiche et barres). */
  function viewRect() {
    const W = innerWidth, H = innerHeight;
    const top = $(".hud-top").offsetHeight, bottom = $(".tabs").offsetHeight;
    const panel = $("[data-panel]"), collapsed = panel.classList.contains("is-collapsed");
    if (mobile()) {
      // en pleine hauteur, on garde le cadrage de la mi-hauteur (le livre passe derrière)
      const ph = panel.dataset.snap === "peek" ? 112 : Math.min(panel.offsetHeight, H * 0.46);
      return { x: 0, y: top, w: W, h: Math.max(200, H - top - ph - bottom) };
    }
    const pw = collapsed ? 0 : panel.offsetWidth + 40;
    return { x: 0, y: top, w: Math.max(320, W - pw), h: H - top - bottom };
  }
  function setQualityLabel(tier) { setSwitch($("[data-quality-toggle]"), tier === "high", "Ombres, flou de mouvement, grain", "Mode léger : plus fluide"); }

  const foundMarks = () => [...found];
  B.ui = { init, mark, foundMarks, threshold, setChapter, setFilter, selectSkill, selectStep, openSheet, closeSheet, sheetOpen, say, tip, hint, loader, loaded, viewRect, setQualityLabel, setPanelOpen };
})();
