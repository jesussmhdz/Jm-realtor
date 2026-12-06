/* JM investment report: request form (EmailJS + WhatsApp). Lead-capture only: no report data is published on the site. */
(function () {
  "use strict";
  var WA = "971526259218";
  var EJ = { key: "vzVUbtkPjvHWfrKma", service: "service_23h1tzg", template: "template_l0hdbkn", api: "https://api.emailjs.com/api/v1.0/email/send" };
  var T = {
    en: {
      need: "Please add your name, a WhatsApp number or email, the project, whether you are a broker or an investor, and tick the consent box.",
      ok: "Thank you. Jesús will review your request personally and send you your report. You can also continue on WhatsApp.",
      err: "The email could not be sent right now. Please send your request on WhatsApp instead.",
      intro: "Hello Jesús, I would like a free investment report from jm-realtor.com.", lt: "Lead type", leadType: "Investment report",
      proj: "Project", area: "City / area", budget: "Budget", goal: "Goal", rlang: "Report language", cur: "Currency",
      role: "Are you a broker or an investor?", roleName: { investor: "Investor", broker: "Broker" },
      unit: "Area unit", unitName: { sqft: "sq ft", sqm: "m²" },
      name: "Name", phone: "WhatsApp", email: "Email", pageL: "Page", langName: { en: "English", es: "Español" }
    },
    es: {
      need: "Indique su nombre, un WhatsApp o email, el proyecto, si es broker o inversor, y marque la casilla de consentimiento.",
      ok: "Gracias. Jesús revisará su solicitud personalmente y le enviará su informe. También puede continuar por WhatsApp.",
      err: "Ahora mismo no se pudo enviar el email. Envíe su solicitud por WhatsApp.",
      intro: "Hola Jesús, quiero un informe de inversión gratuito desde jm-realtor.com.", lt: "Tipo de lead", leadType: "Informe de inversión",
      proj: "Proyecto", area: "Ciudad / zona", budget: "Presupuesto", goal: "Objetivo", rlang: "Idioma del informe", cur: "Moneda",
      role: "¿Eres broker o inversor?", roleName: { investor: "Inversor", broker: "Broker" },
      unit: "Unidad de superficie", unitName: { sqft: "pies cuadrados", sqm: "m²" },
      name: "Nombre", phone: "WhatsApp", email: "Email", pageL: "Página", langName: { en: "Inglés", es: "Español" }
    }
  };
  function lang() { return document.documentElement.lang === "es" ? "es" : "en"; }
  function t(k) { return T[lang()][k]; }

  // ES hub only: the EN toggle stays on the EN report page, not the home page.
  if (/informe-inversion/.test(location.pathname)) {
    document.addEventListener("click", function (e) {
      var b = e.target.closest && e.target.closest('[data-set-lang="en"]');
      if (!b) return;
      e.preventDefault(); e.stopImmediatePropagation();
      try { localStorage.setItem("jm-lang", "en"); } catch (x) {}
      location.href = "/investment-report.html" + location.search;
    }, true);
  }

  function openHomePanel(opts) {
    var panel = document.getElementById("ir-home-panel");
    var btn = document.querySelector(".ir-home-btn");
    var band = document.querySelector(".ir-marquee");
    if (!panel) return;
    var close = opts && opts.close;
    var isOpen = !panel.hidden;
    if (close || (opts && opts.toggle && isOpen)) {
      panel.hidden = true;
      if (btn) btn.setAttribute("aria-expanded", "false");
      if (band) band.classList.remove("is-paused");
      return;
    }
    panel.hidden = false;
    if (btn) btn.setAttribute("aria-expanded", "true");
    if (band) band.classList.add("is-paused");
    var first = panel.querySelector("input:not([tabindex='-1']), select, textarea");
    if (first && (!opts || opts.focus !== false)) {
      try { first.focus(); } catch (e) {}
    }
    try { panel.scrollIntoView({ block: "nearest", behavior: "smooth" }); } catch (e) { panel.scrollIntoView(true); }
  }

  var homeRoot = document.getElementById("ir-home");
  if (homeRoot) {
    var openBtn = homeRoot.querySelector(".ir-home-btn");
    if (openBtn) {
      openBtn.addEventListener("click", function () { openHomePanel({ toggle: true }); });
    }
    var band = homeRoot.querySelector(".ir-marquee");
    if (band) {
      band.addEventListener("click", function () { openHomePanel(); });
      band.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openHomePanel(); }
      });
    }
  }

  function bindForm(form) {
    if (!form || form.getAttribute("data-ir-bound")) return;
    form.setAttribute("data-ir-bound", "1");
    var pick = form.elements.pick || form.querySelector("[name=pick]");
    var other = form.querySelector("#ir-f-other, [name=other]");
    var wrap = form.querySelector("#ir-other-wrap");
    var area = form.elements.area || form.querySelector("[name=area]");
    var areaTouched = false;
    if (area) area.addEventListener("input", function () { areaTouched = true; });
    function sync() {
      var isOther = pick && pick.value === "other";
      if (wrap) wrap.hidden = !isOther;
      if (other) other.required = !!isOther;
      var o = pick && pick.options && pick.options[pick.selectedIndex];
      if (area && o && o.getAttribute("data-area") && !areaTouched) area.value = o.getAttribute("data-area");
      if (isOther && area && !areaTouched) area.value = "";
    }
    if (pick) {
      pick.addEventListener("change", sync);
      var q = null;
      try { q = new URLSearchParams(location.search).get("p"); } catch (e) {}
      if (q && pick.querySelector && pick.querySelector('option[value="' + String(q).replace(/[^a-z0-9_-]/gi, "") + '"]')) { pick.value = q; }
      sync();
    }
    var langSel = form.elements.report_lang || form.querySelector("[name=report_lang]");
    if (langSel) langSel.value = lang();
    var curSel = form.elements.currency || form.querySelector("[name=currency]");
    if (curSel) {
      var cur = "AED";
      if (!form.hasAttribute("data-ir-home")) {
        try {
          if (window.jmFx && typeof window.jmFx.storedCurrency === "function") cur = window.jmFx.storedCurrency();
          else cur = localStorage.getItem("jm-currency") || "AED";
        } catch (e) {}
      }
      if (["AED", "USD", "EUR", "GBP"].indexOf(cur) < 0) cur = "AED";
      curSel.value = cur;
    }
    var unitSel = form.elements.area_unit || form.querySelector("[name=area_unit]");
    if (unitSel) {
      var u = "sqft";
      try {
        if (window.jmArea && typeof window.jmArea.storedUnit === "function") u = window.jmArea.storedUnit();
        else u = localStorage.getItem("jm-area-unit") || "sqft";
      } catch (e) {}
      if (u !== "sqm") u = "sqft";
      unitSel.value = u;
    }

    function val(n) {
      var el = form.elements[n];
      if (!el) return "";
      if (el.tagName === "SELECT") {
        var o = el.options[el.selectedIndex];
        if (n === "report_lang" || n === "currency" || n === "role" || n === "area_unit") return (o && o.value) || "";
        return o && o.value ? o.text.trim() : "";
      }
      return (el.value || "").trim();
    }
    function projectName() {
      var projInput = form.querySelector('input[name="project"]');
      if (projInput) return (projInput.value || "").trim();
      if (!pick || !pick.value) return "";
      if (pick.value === "other") return (other && other.value || "").trim();
      var txt = pick.options[pick.selectedIndex].text;
      return txt.split(" · ")[0].trim();
    }
    function payload() {
      var rl = val("report_lang") || lang();
      if (rl !== "es" && rl !== "en") rl = lang();
      var c = val("currency") || "AED";
      if (["AED", "USD", "EUR", "GBP"].indexOf(c) < 0) c = "AED";
      var slug = "";
      if (pick && pick.value && pick.value !== "other") slug = pick.value;
      var role = val("role");
      if (role !== "investor" && role !== "broker") role = "";
      var unit = val("area_unit");
      if (unit !== "sqm") unit = "sqft";
      return { project: projectName(), slug: slug, area: val("area"), budget: val("budget"), goal: val("goal"), report_lang: rl, currency: c, role: role, area_unit: unit, from_name: val("name"), phone: val("phone"), from_email: val("email"), page: location.href, reply_lang: lang() };
    }
    function lines(p, L) {
      var X = T[L];
      return [X.intro, X.lt + ": " + X.leadType, X.proj + ": " + p.project, X.area + ": " + p.area, X.budget + ": " + p.budget,
        X.goal + ": " + p.goal, X.rlang + ": " + X.langName[p.report_lang || "en"], X.cur + ": " + p.currency,
        X.role + ": " + (X.roleName[p.role] || p.role || ""), X.unit + ": " + (X.unitName[p.area_unit] || p.area_unit || ""),
        X.name + ": " + p.from_name, X.phone + ": " + p.phone, X.email + ": " + p.from_email, X.pageL + ": " + p.page];
    }
    function waUrl(p) { return "https://wa.me/" + WA + "?text=" + encodeURIComponent(lines(p, lang()).join("\n")); }
    function openWa(url) {
      var a = document.createElement("a");
      a.href = url;
      a.target = "_blank";
      a.rel = "noopener";
      document.body.appendChild(a);
      a.click();
      a.remove();
    }
    var msg = form.querySelector("[data-ir-msg]"), okBox = form.querySelector("[data-ir-ok]"), okWa = form.querySelector("[data-ir-wa-continue]");
    function valid() {
      var p = payload(), consent = form.elements.consent && form.elements.consent.checked;
      if (form.elements.company_website && form.elements.company_website.value) return false;
      var good = p.from_name && p.project && (p.phone || p.from_email) && (p.role === "investor" || p.role === "broker") && (p.area_unit === "sqft" || p.area_unit === "sqm") && consent;
      if (msg) { msg.hidden = !!good; msg.textContent = good ? "" : t("need"); }
      return good;
    }
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!valid()) return;
      var p = payload(), btn = form.querySelector("[type=submit]"), L = lang();
      if (okWa) okWa.href = waUrl(p);
      if (btn) btn.disabled = true;
      var subject = (L === "es" ? "Informe de inversión: " : "Investment report: ") + (p.project || "");
      var params = {
        lead_type: T[L].leadType, kind: "investment_report", project: p.project, project_slug: p.slug, area: p.area, budget: p.budget, goal: p.goal,
        report_lang: p.report_lang, report_language: T[L].langName[p.report_lang || "en"], currency: p.currency,
        role: p.role, role_label: T[L].roleName[p.role] || p.role,
        area_unit: p.area_unit, area_unit_label: T[L].unitName[p.area_unit] || p.area_unit,
        from_name: p.from_name, from_email: p.from_email, phone: p.phone, page: p.page, reply_lang: p.reply_lang,
        to_name: "Jesus", to_email: "jesus@jm-realtor.com", email: "jesus@jm-realtor.com",
        registrant_name: p.from_name, registrant_email: p.from_email, registrant_phone: p.phone, registrant_income: p.budget,
        seminar_title: subject, seminar_date: p.page, seminar_venue: p.area, subject: subject,
        message: lines(p, L).join("\n"), reply_to: p.from_email || "jesus@jm-realtor.com"
      };
      fetch(EJ.api, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ service_id: EJ.service, template_id: EJ.template, user_id: EJ.key, template_params: params }) })
        .then(function (r) { if (!r.ok) throw new Error("EmailJS " + r.status); })
        .then(function () {
          if (okBox) { okBox.hidden = false; okBox.querySelector("p").textContent = t("ok"); }
          if (msg) msg.hidden = true;
          try { if (window.gtag) window.gtag("event", "investment_report_request"); } catch (x) {}
        })
        .catch(function () {
          if (msg) { msg.hidden = false; msg.textContent = t("err"); }
          if (okBox) { okBox.hidden = false; okBox.querySelector("p").textContent = ""; }
        })
        .then(function () { if (btn) btn.disabled = false; });
    });
    form.querySelectorAll("[data-ir-wa]").forEach(function (waBtn) {
      waBtn.addEventListener("click", function (e) {
        e.preventDefault();
        if (!valid()) return;
        openWa(waUrl(payload()));
      });
    });
  }

  document.querySelectorAll("form.ir-form").forEach(bindForm);
})();
