/* =====================================================================
   TWEEN — mini moteur d'interpolation piloté par la boucle de rendu
   (une seule horloge pour la 3D : pas de double rAF, pas de saccade).
   Usage : B.tween.to(obj, { x: 1 }, { dur: 0.8, ease: "inOut", delay: 0, onUpdate, onComplete })
   Une nouvelle interpolation sur la même propriété annule l'ancienne.
   ===================================================================== */
(function () {
  const C = window.CALAGE;
  const B = (C.book = C.book || {});

  const ease = {
    linear: (t) => t,
    out: (t) => 1 - Math.pow(1 - t, 3),
    in: (t) => t * t * t,
    inOut: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
    expoOut: (t) => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t)),
    // papier cartonné : léger dépassement puis retour
    back: (t) => { const c1 = 1.25, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); },
    // page qui tourne : démarre doucement, accélère, se pose
    page: (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2)
  };

  let list = [];

  function to(target, props, o = {}) {
    // annule les interpolations existantes sur les mêmes propriétés
    list.forEach((tw) => {
      if (tw.target !== target) return;
      Object.keys(props).forEach((k) => delete tw.props[k]);
      if (!Object.keys(tw.props).length) tw.cancelled = true; // remplacée : pas de onComplete
    });
    list = list.filter((tw) => !tw.cancelled);
    const tw = {
      target, props: {}, t: -(o.delay || 0), dur: Math.max(0.0001, o.dur ?? 0.8),
      ease: typeof o.ease === "function" ? o.ease : ease[o.ease || "inOut"],
      onUpdate: o.onUpdate, onComplete: o.onComplete, done: false
    };
    Object.keys(props).forEach((k) => (tw.props[k] = { from: target[k], to: props[k] }));
    list.push(tw);
    return tw;
  }

  function kill(target) { list = list.filter((tw) => tw.target !== target); }

  function update(dt) {
    if (!list.length) return false;
    for (const tw of list) {
      tw.t += dt;
      if (tw.t < 0) continue;
      if (tw.started !== true) { // capture la valeur de départ au vrai démarrage (après le délai)
        tw.started = true;
        Object.keys(tw.props).forEach((k) => (tw.props[k].from = tw.target[k]));
      }
      const p = Math.min(1, tw.t / tw.dur), e = tw.ease(p);
      for (const k in tw.props) { const v = tw.props[k]; tw.target[k] = v.from + (v.to - v.from) * e; }
      tw.onUpdate && tw.onUpdate(p);
      if (p >= 1) tw.done = true;
    }
    const finished = list.filter((tw) => tw.done);
    list = list.filter((tw) => !tw.done);
    finished.forEach((tw) => tw.onComplete && tw.onComplete());
    return true;
  }

  B.tween = { to, kill, update, ease, get active() { return list.length > 0; } };
})();
