// Injected on demand into the active tab, never automatically.
// Fills the fields it recognises and outlines them. Never submits the form.
(() => {
  if (window.__rjFill) return;

  const RULES = [
    ["firstName", /(first|given|pr[ée]nom)[\s_-]*name|^first$|pr[ée]nom/i],
    ["lastName", /(last|family|sur)[\s_-]*name|^nom$|^last$/i],
    ["fullName", /^(full[\s_-]*)?name$|nom complet|your name/i],
    ["email", /e-?mail/i],
    ["phone", /phone|t[ée]l[ée]phone|mobile/i],
    ["linkedin", /linked\s*in/i],
    ["github", /github/i],
    ["website", /website|portfolio|personal (site|url)|site web/i],
    ["city", /\bcity\b|ville/i],
    ["country", /country|pays/i],
    ["location", /location|localisation|where are you based|current address/i],
    ["currentCompany", /current (company|employer)|entreprise actuelle/i],
    ["currentTitle", /current (title|role|position)|poste actuel/i],
    ["yearsOfExperience", /years of (experience|exp)|ann[ée]es d'exp/i],
    ["desiredSalary", /salary|compensation|r[ée]mun[ée]ration|salaire/i],
    ["noticePeriod", /notice|start date|availability|disponibilit/i],
    ["needsSponsorship", /sponsor/i],
    ["workAuthorization", /authori[sz]ed to work|work authori[sz]ation|right to work|legally/i],
    ["languages", /languages?|langues?/i],
    ["coverLetter", /cover\s*letter|lettre de motivation|why do you want|motivation/i],
    ["summary", /about you|summary|tell us about|additional information|pr[ée]sentation/i],
  ];
  const SKIP = /password|captcha|credit|card|ssn|social security|iban|bank/i;

  function describe(el) {
    const parts = [el.name, el.id, el.placeholder, el.getAttribute("aria-label"), el.getAttribute("autocomplete")];
    if (el.id) {
      const l = document.querySelector(`label[for="${CSS.escape(el.id)}"]`);
      if (l) parts.push(l.textContent);
    }
    const wrap = el.closest("label, .field, .application-question, [class*='field'], [class*='question']");
    if (wrap) parts.push(wrap.textContent.slice(0, 200));
    return parts.filter(Boolean).join(" ").replace(/\s+/g, " ");
  }

  function isVisible(el) {
    // File inputs are often visually hidden behind a styled button: check their label/wrapper instead.
    const target = el.type === "file" ? (el.closest("label, div") ?? el) : el;
    if (target.checkVisibility && !target.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return false;
    const r = target.getBoundingClientRect();
    return r.width > 2 && r.height > 2 && r.bottom > -1000 && r.right > 0;
  }

  function setValue(el, value) {
    const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype
      : el instanceof HTMLSelectElement ? HTMLSelectElement.prototype : HTMLInputElement.prototype;
    const setter = Object.getOwnPropertyDescriptor(proto, "value").set;
    setter.call(el, value); // works with React-controlled inputs
    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.dispatchEvent(new Event("change", { bubbles: true }));
    el.style.outline = "2px solid #16a34a";
  }

  function valueFor(key, p) {
    if (key === "fullName") return `${p.firstName} ${p.lastName}`.trim();
    if (key === "location") return [p.city, p.country].filter(Boolean).join(", ");
    if (key === "needsSponsorship") return p.needsSponsorship === "yes" ? "Yes" : p.needsSponsorship === "no" ? "No" : "";
    return p[key] ?? "";
  }

  function fillSelect(el, value) {
    const v = value.toLowerCase();
    const opt = [...el.options].find((o) => o.text.trim().toLowerCase() === v)
      ?? [...el.options].find((o) => v && o.text.toLowerCase().includes(v));
    if (!opt) return false;
    setValue(el, opt.value);
    return true;
  }

  function attachCv(input, cv) {
    try {
      const bytes = Uint8Array.from(atob(cv.data), (c) => c.charCodeAt(0));
      const dt = new DataTransfer();
      dt.items.add(new File([bytes], cv.name, { type: "application/pdf" }));
      input.files = dt.files;
      input.dispatchEvent(new Event("change", { bubbles: true }));
      input.style.outline = "2px solid #16a34a";
      return true;
    } catch {
      return false;
    }
  }

  window.__rjFill = (profile, cv) => {
    let filled = 0;
    const fields = document.querySelectorAll("input, textarea, select");
    for (const el of fields) {
      if (el.disabled || el.readOnly || el.type === "hidden" || el.type === "submit" || el.type === "button") continue;
      if (!isVisible(el)) continue; // invisible fields are a classic data-harvesting trap
      const desc = describe(el);
      if (SKIP.test(desc)) continue;
      if (el.type === "file") {
        if (cv && /resume|r[ée]sum[ée]|\bcv\b|curriculum/i.test(desc) && !el.files?.length && attachCv(el, cv)) filled++;
        continue;
      }
      if (el.type === "checkbox" || el.type === "radio") continue; // too risky to guess
      if (el.value && el.tagName !== "SELECT") continue; // never overwrite what the user typed
      const rule = RULES.find(([, re]) => re.test(desc));
      if (!rule) continue;
      const value = valueFor(rule[0], profile);
      if (!value) continue;
      if (el.tagName === "SELECT") { if (fillSelect(el, value)) filled++; }
      else { setValue(el, value); filled++; }
    }
    return filled;
  };
})();
