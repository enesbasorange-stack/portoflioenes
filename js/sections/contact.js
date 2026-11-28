/* =====================================================================
   CONTACT — e-mail, copie, réseaux, formulaire « bon à tirer ».
   Envoi du formulaire :
   - profile.contact.formEndpoint vide  → ouvre la messagerie (mailto) avec
     le message pré-rempli. Fonctionne partout, sans serveur.
   - formEndpoint renseigné (ex. Formspree) → envoi direct en JSON.
   ===================================================================== */
(function () {
  const C = window.CALAGE;
  const { $, $$, esc, isSet } = C.utils;

  function socials(contact) {
    const box = $('[data-slot="socials"]');
    if (!box) return;
    const links = [["LinkedIn", contact.linkedin], ["Instagram", contact.instagram]].filter(([, u]) => isSet(u));
    box.innerHTML = links.map(([label, u]) =>
      `<a class="btn" href="${esc(u)}" target="_blank" rel="noopener noreferrer">${label} <span class="arrow" aria-hidden="true">↗</span><span class="sr-only">(nouvel onglet)</span></a>`).join("");
  }

  function copy(email) {
    const btn = $("[data-copy-email]"), status = $('[data-slot="copy-status"]');
    if (!btn) return;
    if (!isSet(email)) { btn.remove(); return; }
    btn.addEventListener("click", async () => {
      let ok = false;
      try { await navigator.clipboard.writeText(email); ok = true; }
      catch (e) {
        // repli pour les contextes non sécurisés (file://)
        const ta = document.createElement("textarea");
        ta.value = email; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0";
        document.body.appendChild(ta); ta.select();
        try { ok = document.execCommand("copy"); } catch (err) { ok = false; }
        ta.remove();
      }
      status.textContent = ok ? "Adresse copiée ✓" : "Copie impossible — sélectionnez l'adresse ci-dessus.";
      clearTimeout(btn._t); btn._t = setTimeout(() => (status.textContent = ""), 3500);
    });
  }

  function form(contact) {
    const f = $('[data-slot="form"]');
    if (!f) return;
    const st = $('[data-slot="form-status"]'), mode = $('[data-slot="form-mode"]');
    const endpoint = contact.formEndpoint;
    const canMail = isSet(contact.email);
    if (!isSet(endpoint) && !canMail) { f.hidden = true; return; }
    mode.textContent = isSet(endpoint) ? "Envoi direct" : "Ouvre votre messagerie";

    const rules = {
      name: (v) => (v.trim().length >= 2 ? "" : "Indiquez votre nom."),
      email: (v) => (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? "" : "Adresse e-mail invalide (ex. nom@domaine.fr)."),
      message: (v) => (v.trim().length >= 10 ? "" : "Votre message doit faire au moins 10 caractères.")
    };
    const check = (input) => {
      const msg = rules[input.name]?.(input.value) || "";
      const field = input.closest(".field");
      field.classList.toggle("has-error", !!msg);
      input.setAttribute("aria-invalid", String(!!msg));
      $(".field__error", field).textContent = msg;
      return !msg;
    };
    $$("input[required], textarea[required]", f).forEach((i) => {
      i.addEventListener("blur", () => i.value && check(i));
      i.addEventListener("input", () => i.closest(".field").classList.contains("has-error") && check(i));
    });

    f.addEventListener("submit", async (e) => {
      e.preventDefault();
      const inputs = $$("input[required], textarea[required]", f);
      const invalid = inputs.filter((i) => !check(i));
      if (invalid.length) { invalid[0].focus(); st.dataset.state = "error"; st.textContent = "Quelques champs sont à corriger."; return; }
      const el = f.elements;
      if (el.namedItem("_gotcha").value) return; // robot
      const data = { name: el.namedItem("name").value.trim(), email: el.namedItem("email").value.trim(), message: el.namedItem("message").value.trim() };
      const btn = $('button[type="submit"]', f);

      if (isSet(endpoint)) {
        btn.disabled = true; st.dataset.state = ""; st.textContent = "Envoi en cours…";
        try {
          const res = await fetch(endpoint, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(data) });
          if (!res.ok) throw new Error(res.status);
          f.reset(); st.dataset.state = "ok"; st.textContent = "Message envoyé. Merci ! Je reviens vers vous rapidement.";
        } catch (err) {
          st.dataset.state = "error";
          st.innerHTML = canMail ? `L'envoi a échoué. Vous pouvez m'écrire directement : <a href="mailto:${esc(contact.email)}">${esc(contact.email)}</a>.` : "L'envoi a échoué. Réessayez plus tard.";
        } finally { btn.disabled = false; }
      } else {
        const subject = encodeURIComponent(`Portfolio — message de ${data.name}`);
        const body = encodeURIComponent(`${data.message}\n\n— ${data.name} (${data.email})`);
        location.href = `mailto:${contact.email}?subject=${subject}&body=${body}`;
        st.dataset.state = "ok";
        st.textContent = "Votre messagerie s'ouvre avec le message pré-rempli. Il ne reste qu'à l'envoyer.";
      }
    });
  }

  C.sections = C.sections || {};
  C.sections.contact = {
    init() {
      const contact = C.profile.contact || {};
      socials(contact);
      copy(contact.email);
      form(contact);
    }
  };
})();
