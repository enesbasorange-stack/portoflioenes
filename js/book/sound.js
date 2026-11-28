/* =====================================================================
   SON — l'identité sonore de l'atelier (Web Audio, AUCUN fichier audio :
   tout est synthétisé ici, à partir de bruit et d'oscillateurs).
   « Un atelier d'impression silencieux, à la tombée du jour » :
     • papier (bruit rose filtré), pliures sèches, mécanismes boisés ;
     • les pompons : un « pouf » de fourrure à l'atterrissage, un « mm » fredonné par chacun ;
     • une ambiance générative très basse : souffle de la pièce + nappe en ré,
       dont le MODE change avec l'encre du chapitre (rose lydien, bleu éolien…).
   Règles : rien avant un geste ; effets et ambiance réglables séparément ;
   pas de clics (rampes partout), plafond de voix, temps de repos par son,
   l'ambiance s'efface sous les effets, tout se coupe quand l'onglet est caché.
   Recettes : docs/CONCEPT-ENCRES-VIVANTES.md (identité sonore).
   ===================================================================== */
(function () {
  const C = window.CALAGE;
  const B = (C.book = C.book || {});
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  };
  let fxOn = store.get("calage-sound-fx") === "on";
  let ambOn = store.get("calage-sound-amb") === "on";
  const reduced = () => C.utils.reducedMotion;

  let ctx = null, master, fxBus, ambBus, ambWet, revIn, bufs = {}, voices = 0;
  const AMB_LEVEL = 0.2, FX_LEVEL = 0.9; // ambiance très basse : un fond, jamais une musique au premier plan
  const r = (a, b) => a + Math.random() * (b - a);

  /* ---------- Graphe ------------------------------------------------------ */
  function noiseBuf(kind) {
    const n = ctx.sampleRate * 2, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, last = 0;
    for (let i = 0; i < n; i++) {
      const w = Math.random() * 2 - 1;
      if (kind === "white") d[i] = w;
      else if (kind === "pink") { b0 = 0.997 * b0 + w * 0.029591; b1 = 0.985 * b1 + w * 0.032534; b2 = 0.95 * b2 + w * 0.048056; d[i] = (b0 + b1 + b2 + w * 0.1848) * 1.6; }
      else { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; }   // brun
    }
    return b;
  }
  function impulse() { // réverbération : bruit stéréo à décroissance exponentielle, assourdi avec le temps
    const len = Math.round(ctx.sampleRate * 1.8), pre = Math.round(ctx.sampleRate * 0.015);
    const b = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = b.getChannelData(ch); let lp = 0;
      for (let i = pre; i < len; i++) {
        const t = (i - pre) / (len - pre), k = 0.35 + 0.6 * t; // plus on avance, plus c'est sombre
        lp += (Math.random() * 2 - 1 - lp) * (1 - k);
        d[i] = lp * Math.pow(1 - t, 2.4);
      }
    }
    return b;
  }
  function ensure() {
    if (ctx) { if (ctx.state !== "running") ctx.resume().catch(() => {}); return ctx; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -18; comp.knee.value = 12; comp.ratio.value = 3; comp.attack.value = 0.005; comp.release.value = 0.25;
    const lim = ctx.createDynamicsCompressor();
    lim.threshold.value = -3; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = 0.001; lim.release.value = 0.1;
    master = ctx.createGain(); master.gain.value = 0;
    master.connect(comp).connect(lim).connect(ctx.destination);
    fxBus = ctx.createGain(); fxBus.gain.value = fxOn ? FX_LEVEL * (reduced() ? 0.7 : 1) : 0; fxBus.connect(master);
    ambBus = ctx.createGain(); ambBus.gain.value = 0; ambBus.connect(master);
    const conv = ctx.createConvolver(); conv.normalize = true; conv.buffer = impulse();
    revIn = ctx.createGain(); revIn.gain.value = 0.9; revIn.connect(conv).connect(master);
    // la réverbération de l'ambiance passe par son propre volume (sinon elle échappait au réglage)
    ambWet = ctx.createGain(); ambWet.gain.value = 0; ambWet.connect(revIn);
    ["white", "pink", "brown"].forEach((k) => (bufs[k] = noiseBuf(k)));
    master.gain.setTargetAtTime(1, ctx.currentTime, 0.2);
    // onglet caché : fondu puis veille ; retour : reprise en douceur
    document.addEventListener("visibilitychange", () => {
      if (!ctx) return;
      const t = ctx.currentTime;
      if (document.hidden) { master.gain.setTargetAtTime(0, t, 0.08); setTimeout(() => document.hidden && ctx.suspend().catch(() => {}), 320); }
      else { ctx.resume().catch(() => {}).then(() => master.gain.setTargetAtTime(1, ctx.currentTime, 0.3)); }
    });
    return ctx;
  }
  const live = () => fxOn && ctx && ctx.state === "running";

  /* ---------- Briques ----------------------------------------------------- */
  const last = {};
  function cool(id, ms) { const n = performance.now(); if (last[id] && n - last[id] < ms) return false; last[id] = n; return true; }
  function out(node, { pan = 0, rev = 0.08, bus } = {}) {
    let o = node;
    if (pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); o.connect(p); o = p; }
    o.connect(bus || fxBus);
    if (rev) { const s = ctx.createGain(); s.gain.value = rev; o.connect(s).connect(revIn); }
  }
  function duck() {
    if (!ambOn || !ambBus) return;
    const t = ctx.currentTime;
    [ambBus, ambWet].forEach((n) => { n.gain.cancelScheduledValues(t); n.gain.setValueAtTime(n.gain.value, t); n.gain.setTargetAtTime(AMB_LEVEL * 0.6, t, 0.03); n.gain.setTargetAtTime(AMB_LEVEL, t + 0.25, 0.4); });
  }
  /* Une bouffée de bruit filtré, enveloppée (jamais de départ ni d'arrêt à gain non nul). */
  function noise({ t, buf = "pink", type = "bandpass", f = 1500, f2, q = 0.8, a = 0.01, d = 0.2, peak = 0.1, hp, pan, rev }) {
    if (voices > 24) return;
    const src = ctx.createBufferSource(); src.buffer = bufs[buf];
    const fl = ctx.createBiquadFilter(); fl.type = type; fl.Q.value = q;
    fl.frequency.setValueAtTime(f, t); if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + a + d);
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(peak, t + a); g.gain.setTargetAtTime(0, t + a, d / 4);
    let head = src;
    if (hp) { const h = ctx.createBiquadFilter(); h.type = "highpass"; h.frequency.value = hp; src.connect(h); head = h; }
    head.connect(fl).connect(g); out(g, { pan, rev });
    src.start(t, r(0, 1.5)); src.stop(t + a + d * 1.6 + 0.05);
    voices++; src.onended = () => { voices--; g.disconnect(); };
  }
  /* Un son tonal : sinus (ou autre) avec glissement de hauteur. */
  function tone({ t, type = "sine", f = 440, f2, a = 0.004, d = 0.1, peak = 0.08, lp, pan, rev, bus }) {
    if (voices > 24) return;
    const o = ctx.createOscillator(); o.type = type;
    o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + a + d * 0.7);
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(peak, t + a); g.gain.setTargetAtTime(0, t + a, d / 3.5);
    let head = o;
    if (lp) { const l = ctx.createBiquadFilter(); l.type = "lowpass"; l.frequency.value = lp; o.connect(l); head = l; }
    head.connect(g); out(g, { pan, rev, bus });
    o.start(t); o.stop(t + a + d * 1.8 + 0.05);
    voices++; o.onended = () => { voices--; g.disconnect(); };
  }
  const at = (delay) => ctx.currentTime + 0.01 + (delay || 0);
  const vary = (x, p = 0.15) => x * r(1 - p, 1 + p);

  /* ---------- Gammes : un centre tonal (ré), un mode par encre ------------- */
  const D3 = 146.83;
  const MODES = [
    [0, 7, 14],               // noir : dorien épars, grave
    [0, 4, 6, 7, 11],         // rose : lydien, lumineux
    [0, 3, 7, 10, 14],        // bleu : éolien, profond
    [12, 14, 16, 19, 21],     // jaune : ionien, une octave au-dessus
    [0, 4, 7, 10],            // vert : mixolydien, aéré
    [0, 2, 4, 7, 9]           // orange : pentatonique, chaleureux
  ];
  let mode = 0;
  const noteHz = (semi) => D3 * Math.pow(2, semi / 12);
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

  /* ---------- Ambiance générative ----------------------------------------- */
  let room = null, padTimer = null, bellTimer = null, padVoices = 0, idleSince = performance.now();
  function startAmbience() {
    if (!ctx || room) return;
    const t = ctx.currentTime;
    // souffle de la pièce : bruit brun très bas, et un peu d'« air »
    const src = ctx.createBufferSource(); src.buffer = bufs.brown; src.loop = true;
    const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 250;
    const g = ctx.createGain(); g.gain.value = 0.03;
    src.connect(lp).connect(g).connect(ambBus);
    const air = ctx.createBufferSource(); air.buffer = bufs.white; air.loop = true;
    const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 1600; bp.Q.value = 0.5;
    const ga = ctx.createGain(); ga.gain.value = 0.0008; // un air à peine là (presque pas de souffle aigu)
    air.connect(bp).connect(ga).connect(ambBus);
    src.start(t, r(0, 1)); air.start(t, r(0, 1));
    room = { src, air };
    [ambBus, ambWet].forEach((n) => { n.gain.cancelScheduledValues(t); n.gain.setValueAtTime(n.gain.value, t); n.gain.linearRampToValueAtTime(AMB_LEVEL, t + 6); });
    schedulePad(1.2); scheduleBell();
  }
  function stopAmbience() {
    clearTimeout(padTimer); clearTimeout(bellTimer);
    if (!ctx || !room) return;
    const t = ctx.currentTime, rm = room; room = null;
    [ambBus, ambWet].forEach((n) => { n.gain.cancelScheduledValues(t); n.gain.setValueAtTime(n.gain.value, t); n.gain.linearRampToValueAtTime(0, t + 1.2); });
    setTimeout(() => { try { rm.src.stop(); rm.air.stop(); } catch (e) {} }, 1400);
  }
  /* Une voix de nappe : deux sinus purs à peine désaccordés (±3 cents), dans le grave,
     attaque et chute très lentes (elle apparaît et s'efface sans qu'on l'entende arriver). */
  function padNote(semi) {
    if (padVoices >= 3) return;
    const t = ctx.currentTime + 0.05, f = noteHz(semi), atk = r(6, 9), hold = r(2, 4), rel = r(9, 12);
    const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 560; lp.Q.value = 0.4; // nappe feutrée, ronde
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t);
    const sleepy = performance.now() - idleSince > 120000 ? 0.5 : 1;
    g.gain.linearRampToValueAtTime(0.03 * sleepy, t + atk);
    g.gain.setValueAtTime(0.03 * sleepy, t + atk + hold);
    g.gain.linearRampToValueAtTime(0, t + atk + hold + rel);
    lp.connect(g).connect(ambBus);
    const s = ctx.createGain(); s.gain.value = 0.3; g.connect(s).connect(ambWet);
    [-3, 3].forEach((cents) => {
      const o = ctx.createOscillator(); o.type = "sine";
      o.frequency.value = f * Math.pow(2, cents / 1200);
      o.connect(lp); o.start(t); o.stop(t + atk + hold + rel + 0.1);
    });
    padVoices++; setTimeout(() => { padVoices--; g.disconnect(); }, (atk + hold + rel + 0.3) * 1000);
  }
  function schedulePad(sec) {
    clearTimeout(padTimer);
    padTimer = setTimeout(() => {
      if (room && ctx.state === "running") padNote(pick(MODES[mode]) - (Math.random() < 0.4 ? 12 : 0));
      if (room) schedulePad(r(7, 14) * (performance.now() - idleSince > 120000 ? 2 : 1));
    }, sec * 1000);
  }
  /* La boîte à musique : de loin en loin, une petite phrase de 2 à 4 notes dans le
     mode du chapitre (sinus + une harmonique douce, chute d'une seconde, beaucoup
     d'espace). Remplace la cloche FM, trop métallique. */
  function musicNote(t, semi, vel) {
    const f = noteHz(semi);
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.008 * vel, t + 0.03); g.gain.setTargetAtTime(0, t + 0.03, 0.6);
    const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 1400;
    [[1, 1], [2, 0.08]].forEach(([h, a]) => {
      const o = ctx.createOscillator(); o.type = "sine"; o.frequency.value = f * h;
      const og = ctx.createGain(); og.gain.value = a; o.connect(og).connect(lp);
      o.start(t); o.stop(t + 2.4);
    });
    lp.connect(g).connect(ambBus);
    const s = ctx.createGain(); s.gain.value = 0.5; g.connect(s).connect(ambWet);
  }
  function scheduleBell() {
    clearTimeout(bellTimer);
    bellTimer = setTimeout(() => {
      if (room && ctx.state === "running") {
        const sc = MODES[mode], n = 2 + Math.floor(Math.random() * 2), t0 = ctx.currentTime + 0.05;
        let step = Math.floor(Math.random() * sc.length);
        for (let k = 0; k < n; k++) {
          step = Math.max(0, Math.min(sc.length - 1, step + (Math.random() < 0.5 ? -1 : 1)));
          musicNote(t0 + k * r(0.55, 0.85), sc[step] + 12, k === n - 1 ? 0.7 : 1);
        }
      }
      if (room) scheduleBell();
    }, r(25, 45) * 1000);
  }
  ["pointerdown", "keydown", "wheel"].forEach((e) => addEventListener(e, () => (idleSince = performance.now()), { passive: true }));

  /* ---------- API --------------------------------------------------------- */
  function applyBuses() {
    if (!ctx) return;
    const t = ctx.currentTime;
    fxBus.gain.setTargetAtTime(fxOn ? FX_LEVEL * (reduced() ? 0.7 : 1) : 0, t, 0.05);
    if (ambOn) startAmbience(); else stopAmbience();
  }
  B.sound = {
    get enabled() { return fxOn || ambOn; },
    get fx() { return fxOn; },
    get ambience() { return ambOn; },
    /* Appelée depuis un geste (le seuil, un interrupteur) : peut créer l'audio. */
    setEnabled(v, { ambience } = {}) {
      fxOn = !!v; ambOn = ambience === undefined ? !!v : !!ambience;
      store.set("calage-sound-fx", fxOn ? "on" : "off"); store.set("calage-sound-amb", ambOn ? "on" : "off");
      if (fxOn || ambOn) ensure();
      applyBuses();
    },
    setFx(v) { fxOn = !!v; store.set("calage-sound-fx", fxOn ? "on" : "off"); if (fxOn) ensure(); applyBuses(); if (fxOn) this.clac(); },
    setAmbience(v) { ambOn = !!v; store.set("calage-sound-amb", ambOn ? "on" : "off"); if (ambOn) ensure(); applyBuses(); },

    /* Une page qui tourne : souffle qui suit l'arc (bruit rose balayé), puis la page se pose (flop). */
    /* Version « papier doux » : un souffle feutré qui suit l'arc de la feuille
       (bruit rose passe-bas qui s'ouvre puis se referme), l'air déplacé (grave),
       un grain de papier à peine audible (pas de clic), et la feuille qui se pose
       sans claquer. */
    page(delay = 0, dur = 1.1) {
      if (!live() || !cool("page", 40)) return;
      const t = at(delay); duck();
      const pan = r(-0.15, 0.15);
      noise({ t, buf: "pink", type: "lowpass", f: vary(900), f2: vary(2100, 0.1), q: 0.5, a: dur * 0.32, d: dur * 0.5, peak: vary(0.085, 0.12), pan, rev: 0.08 });
      noise({ t: t + dur * 0.1, buf: "brown", type: "lowpass", f: 420, f2: 260, a: dur * 0.35, d: dur * 0.45, peak: 0.07, pan: -pan });
      noise({ t: t + dur * 0.2, buf: "pink", type: "bandpass", f: vary(2600), q: 1.6, a: dur * 0.25, d: dur * 0.3, peak: 0.012, rev: 0 });
      if (cool("flop", 80)) {
        noise({ t: t + dur * 0.86, buf: "pink", type: "lowpass", f: 420, a: 0.025, d: 0.16, peak: 0.055 });
        tone({ t: t + dur * 0.86, f: r(85, 100), a: 0.012, d: 0.08, peak: 0.025, rev: 0 });
      }
    },
    /* Le souffle : l'air poussé par la page traverse le pays (vent très doux). */
    breeze(amp = 1) {
      if (!live() || !cool("breeze", 600)) return;
      const t = at(0);
      noise({ t, buf: "pink", type: "bandpass", f: 500, f2: 1100, q: 0.7, a: 0.45, d: 0.9, peak: 0.028 * amp, pan: r(-0.4, 0.4), rev: 0.25 });
    },
    /* Un pas de pompon (fourrure sur papier) : presque rien. */
    step(i = 0) {
      if (!live() || !cool("step" + i, 90)) return;
      noise({ t: at(0), buf: "pink", type: "lowpass", f: r(600, 800), a: 0.006, d: 0.05, peak: 0.012, rev: 0 });
    },
    /* La voix d'un pompon : un petit « mm » fredonné, à sa hauteur et à sa façon
       (Plomb grave et descendant, Bulle aiguë et sautillante, Zeste interrogatif…). */
    voice(i = 0, vel = 1) {
      if (!live() || !cool("voice" + i, 500)) return;
      const t = at(0);
      const P = [[130, 0.85], [430, 1.25], [300, 0.92], [350, 1.3], [185, 0.8], [260, 1.12]][i] || [300, 1];
      const f = P[0] * Math.pow(2, r(-40, 40) / 1200), f2 = f * P[1];
      const o = ctx.createOscillator(); o.type = "triangle";
      o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f2, t + 0.22);
      const vib = ctx.createOscillator(), vg = ctx.createGain(); vib.frequency.value = 6.5; vg.gain.value = f * 0.02; vib.connect(vg).connect(o.frequency);
      const form = ctx.createBiquadFilter(); form.type = "bandpass"; form.frequency.value = Math.min(1600, f * 2.6); form.Q.value = 2.2;
      const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 1800;
      const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.05 * vel, t + 0.05); g.gain.setTargetAtTime(0, t + 0.16, 0.06);
      o.connect(form).connect(lp).connect(g); out(g, { rev: 0.18, pan: r(-0.3, 0.3) });
      o.start(t); vib.start(t); o.stop(t + 0.5); vib.stop(t + 0.5);
      voices++; o.onended = () => { voices--; g.disconnect(); };
      if (i === 5) { // Braise fredonne deux notes
        const o2 = ctx.createOscillator(); o2.type = "sine"; o2.frequency.value = f * 1.5;
        const g2 = ctx.createGain(); g2.gain.setValueAtTime(0, t + 0.2); g2.gain.linearRampToValueAtTime(0.025 * vel, t + 0.25); g2.gain.setTargetAtTime(0, t + 0.38, 0.07);
        o2.connect(g2); out(g2, { rev: 0.25 }); o2.start(t + 0.2); o2.stop(t + 0.8);
      }
    },
    /* La couverture. À l'ouverture : la reliure craque un peu, le carton balaie l'air, il se pose.
       À la fermeture : pas de craquement, un souffle plus court, et un « toc » plus franc
       (deux cartons qui se rejoignent) suivi du bruissement des pages qui se tassent. */
    cover(delay = 0, dur = 1.1, closing = false) {
      if (!live()) return;
      const t = at(delay); duck();
      noise({ t, buf: "pink", type: "lowpass", f: closing ? 700 : 900, f2: 300, a: dur * 0.2, d: dur * (closing ? 0.5 : 0.6), peak: 0.12 });
      if (closing) {
        tone({ t: t + dur * 0.86, f: 82, f2: 62, a: 0.012, d: 0.2, peak: 0.1, rev: 0.06 });
        noise({ t: t + dur * 0.86, buf: "pink", type: "lowpass", f: 700, a: 0.015, d: 0.12, peak: 0.05 });
        noise({ t: t + dur * 0.92, buf: "pink", type: "bandpass", f: 1800, q: 0.8, a: 0.06, d: 0.28, peak: 0.012, rev: 0.1 });
      } else {
        tone({ t: t + dur * 0.8, f: 70, a: 0.015, d: 0.18, peak: 0.09, rev: 0.05 });
        // la reliure s'assouplit : un frottement grave, pas de craquement sec
        noise({ t: t + 0.04, buf: "pink", type: "bandpass", f: 520, q: 3, a: 0.06, d: 0.16, peak: 0.02, rev: 0 });
      }
    },
    /* Le rouleau encreur : quand la nouvelle encre se répand, un roulement très doux
       (bruit grave filtré, modulé à ~7 Hz comme un rouleau sur la plaque), qui s'éteint
       avec la fin de la passe. */
    inkPass(dur = 1.7) {
      if (!live() || !cool("ink", 400)) return;
      const t = at(0.05);
      const src = ctx.createBufferSource(); src.buffer = bufs.brown;
      const lp = ctx.createBiquadFilter(); lp.type = "bandpass"; lp.frequency.setValueAtTime(260, t); lp.frequency.exponentialRampToValueAtTime(520, t + dur); lp.Q.value = 0.9;
      const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.05, t + 0.25); g.gain.setTargetAtTime(0, t + dur * 0.6, dur * 0.18);
      const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 7; lg.gain.value = 0.018;
      lfo.connect(lg).connect(g.gain);
      src.connect(lp).connect(g); out(g, { rev: 0.12 });
      src.start(t, r(0, 1)); lfo.start(t); src.stop(t + dur + 0.6); lfo.stop(t + dur + 0.6);
      src.onended = () => g.disconnect();
    },
    /* Un carton qui se lève : souffle qui monte, puis le « tic » de la pliure. */
    pop(delay = 0) {
      if (!live() || !cool("pop", 45)) return;
      const t = at(delay);
      noise({ t, buf: "pink", type: "lowpass", f: 700, f2: 1500, q: 0.7, a: 0.06, d: 0.16, peak: 0.04 });
      tone({ t: t + 0.18, f: r(650, 820), a: 0.006, d: 0.05, peak: 0.022, lp: 1400, rev: 0.08 });
    },
    /* Un cran de la roue : un « tok » de carton, mat. */
    tick(delay = 0) {
      if (!live() || !cool("tick", 35)) return;
      const t = at(delay);
      noise({ t, buf: "pink", type: "bandpass", f: 1500, q: 2, a: 0.003, d: 0.025, peak: 0.03, rev: 0 });
      tone({ t, f: r(900, 1100), a: 0.003, d: 0.02, peak: 0.018, lp: 1600, rev: 0.03 });
    },
    /* Papier qui glisse (tirette, carte, pochette). */
    slide(delay = 0, dur = 0.4) {
      if (!live() || !cool("slide", 60)) return;
      const t = at(delay);
      noise({ t, buf: "pink", type: "lowpass", f: 1300, a: dur * 0.3, d: dur * 0.8, peak: 0.06 });
      noise({ t, buf: "pink", type: "bandpass", f: 3000, q: 1.2, a: dur * 0.3, d: dur * 0.6, peak: 0.008, rev: 0 });
    },
    /* L'affiche qui vole vers soi. */
    whoosh(delay = 0, dur = 1.05) {
      if (!live() || !cool("whoosh", 200)) return;
      const t = at(delay); duck();
      noise({ t, buf: "pink", f: 300, f2: 1800, q: 1.2, a: dur * 0.6, d: dur * 0.4, peak: 0.1, pan: r(-0.3, 0.3), rev: 0.15 });
    },
    /* Un pompon qui atterrit : un « pouf » de fourrure (sourd, rond, jamais claquant). */
    blop(i = 0, vel = 1) {
      if (!live() || !cool("blop" + i, 120)) return;
      const t = at(0), base = [120, 210, 160, 230, 140, 180][i] || 170, f = base * Math.pow(2, r(-60, 60) / 1200);
      noise({ t, buf: "pink", type: "lowpass", f: 520, f2: 300, a: 0.012, d: 0.09, peak: 0.07 * vel, rev: 0.04 });
      tone({ t, f: f * 1.4, f2: f, a: 0.008, d: 0.07, peak: 0.04 * vel, lp: 600, rev: 0.06 });
    },
    /* (ancien nom) : un pompon qu'on effleure fredonne. */
    chirp(i = 0) { this.voice(i, 0.7); },
    /* Une plaque qui tombe en repérage : un « tup » feutré (plus de « clac » sec). */
    clac() {
      if (!live() || !cool("clac", 150)) return;
      const t = at(0);
      noise({ t, buf: "pink", type: "lowpass", f: 900, a: 0.006, d: 0.06, peak: 0.04, rev: 0.06 });
      tone({ t, f: 220, f2: 170, a: 0.006, d: 0.06, peak: 0.035, lp: 900, rev: 0.04 });
    },
    /* Changement de chapitre : l'ambiance glisse vers le mode de la nouvelle encre. */
    chapter(k, first) {
      mode = Math.max(0, Math.min(MODES.length - 1, k | 0));
      if (first && ambOn) { ensure(); startAmbience(); }
      if (room && !first) schedulePad(0.6);
    }
  };
})();
