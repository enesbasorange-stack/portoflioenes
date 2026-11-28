/* =====================================================================
   UTILS — petites fonctions partagées par toutes les pages.
   ===================================================================== */
(function () {
  const C = (window.CALAGE = window.CALAGE || {});

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  /* Échappe le texte venant des fichiers de données avant insertion HTML. */
  const esc = (value) =>
    String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const motionQuery = matchMedia("(prefers-reduced-motion: reduce)");
  const finePointer = matchMedia("(hover: hover) and (pointer: fine)");

  /* Hash stable d'une chaîne → nombre (pour générer des visuels déterministes). */
  const hash = (str) => {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  };
  /* Générateur pseudo-aléatoire déterministe (mulberry32). */
  const rng = (seed) => () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  const pad = (n) => String(n).padStart(2, "0");
  const isSet = (v) => typeof v === "string" && v.trim() !== "";
  const fullName = () => [C.profile?.firstName, C.profile?.lastName].filter(isSet).join(" ");

  /* Remplit tous les [data-bind="clé"] de la page avec du texte. */
  function bindText(map) {
    Object.entries(map).forEach(([key, value]) => {
      $$(`[data-bind="${key}"]`).forEach((el) => { el.textContent = value; });
    });
  }

  /* Ajoute data-text aux titres .printed (le double décalé en encre). */
  function primePrinted(root = document) {
    $$(".printed", root).forEach((el) => { el.dataset.text = el.textContent.trim(); });
  }

  /* Préférence d'animation : le choix du visiteur (menu) prime sur le système. */
  const motionChoice = () => { try { return localStorage.getItem("calage-motion"); } catch (e) { return null; } };

  C.utils = { $, $$, esc, hash, rng, pad, isSet, fullName, bindText, primePrinted, motionQuery, finePointer, motionChoice,
    get reducedMotion() { const c = motionChoice(); return c === "off" ? true : c === "on" ? false : motionQuery.matches; } };
})();
