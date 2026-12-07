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
      useOther: "Use “{q}” (not listed)", suggestAria: "Project suggestions",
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
      useOther: "Usar “{q}” (no está en la lista)", suggestAria: "Sugerencias de proyectos",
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


  var INDEX_URL = "/data/ir-projects.json?v=20261207-ir6";
  var indexPromise = null;
  function loadIndex() {
    if (!indexPromise) {
      indexPromise = fetch(INDEX_URL, { credentials: "same-origin" })
        .then(function (r) { if (!r.ok) throw new Error("index " + r.status); return r.json(); })
        .then(function (d) { return (d && d.items) || []; })
        .catch(function () { indexPromise = null; return []; });
    }
    return indexPromise;
  }
  function fold(s) {
    return String(s || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, " ")
      .replace(/^\s+|\s+$/g, "")
      .replace(/\s+/g, " ");
  }
  function editDist(a, b) {
    if (a === b) return 0;
    if (!a) return b.length;
    if (!b) return a.length;
    if (Math.abs(a.length - b.length) > 2) return 99;
    var i, j, prev, cur, tmp, ai;
    prev = [];
    for (j = 0; j <= b.length; j++) prev[j] = j;
    for (i = 1; i <= a.length; i++) {
      cur = [i];
      ai = a.charAt(i - 1);
      for (j = 1; j <= b.length; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (ai === b.charAt(j - 1) ? 0 : 1));
      }
      tmp = prev; prev = cur; cur = tmp;
    }
    return prev[b.length];
  }
  function scoreItem(it, q) {
    if (!q) return it.src === "site" ? 5 : 0;
    var name = fold(it.n), dev = fold(it.d), area = fold(it.a), city = fold(it.c);
    var score = 0;
    if (name === q) score = 200;
    else if (name.indexOf(q) === 0) score = 160;
    else if ((" " + name).indexOf(" " + q) >= 0) score = 155;
    else if (name.indexOf(q) >= 0) score = 90;
    if (dev) {
      if (dev === q) score = Math.max(score, 150);
      else if (dev.indexOf(q) === 0 || (" " + dev).indexOf(" " + q) >= 0) score = Math.max(score, 120);
      else if (dev.indexOf(q) >= 0) score = Math.max(score, 70);
    }
    if (area && (area.indexOf(q) === 0 || (" " + area).indexOf(" " + q) >= 0)) score = Math.max(score, 60);
    if (city && (city.indexOf(q) === 0 || city === q)) score = Math.max(score, 40);
    if (score === 0 && q.length >= 4) {
      var words = name.split(" "), w, d, best = 99;
      for (w = 0; w < words.length; w++) {
        if (Math.abs(words[w].length - q.length) > 2) continue;
        d = editDist(words[w], q);
        if (d < best) best = d;
      }
      if (best <= 1) score = 50;
      else if (best === 2 && q.length >= 6) score = 30;
    }
    if (it.src === "site" && score) score += 25;
    return score;
  }
  function metaFor(it) {
    var es = lang() === "es";
    var area = (es && it.ae) ? it.ae : (it.a || "");
    var city = (es && it.ce) ? it.ce : (it.c || "");
    if (area && city && fold(area) !== fold(city) && fold(city).indexOf(fold(area)) < 0 && fold(area).indexOf(fold(city)) < 0) {
      return area + ", " + city;
    }
    return area || city || "";
  }
  function areaValue(it) { return metaFor(it); }
  function searchIndex(items, q, limit) {
    q = fold(q);
    var scored = [], i, s, it;
    for (i = 0; i < items.length; i++) {
      it = items[i];
      s = scoreItem(it, q);
      if (s > 0) scored.push({ s: s, it: it });
    }
    scored.sort(function (a, b) { return b.s - a.s || a.it.n.localeCompare(b.it.n); });
    var out = [], seen = {};
    for (i = 0; i < scored.length && out.length < (limit || 8); i++) {
      it = scored[i].it;
      if (seen[fold(it.n) + "|" + fold(it.c || "")]) continue;
      seen[fold(it.n) + "|" + fold(it.c || "")] = 1;
      out.push(it);
    }
    return out;
  }

  function enhanceProject(form) {
    var input = form.querySelector('input[name="project"]');
    if (!input || input.getAttribute("data-ir-combo")) return;
    input.setAttribute("data-ir-combo", "1");
    var cid = input.getAttribute("aria-controls");
    var list = (cid && form.querySelector("#" + cid)) || form.querySelector(".ir-suggest");
    if (!list) {
      list = document.createElement("ul");
      list.className = "ir-suggest";
      list.id = (input.id || "ir-project") + "-list";
      list.setAttribute("role", "listbox");
      list.hidden = true;
      input.parentNode.appendChild(list);
      input.setAttribute("aria-controls", list.id);
    }
    list.setAttribute("aria-label", t("suggestAria"));
    var slugEl = form.querySelector('input[name="project_slug"]');
    if (!slugEl) {
      slugEl = document.createElement("input");
      slugEl.type = "hidden";
      slugEl.name = "project_slug";
      input.parentNode.appendChild(slugEl);
    }
    var areaEl = form.elements.area || form.querySelector('input[name="area"]');
    var areaTouched = false;
    if (areaEl) areaEl.addEventListener("input", function () { areaTouched = true; });
    var active = -1, current = [], lastQ = null;

    function close() {
      list.hidden = true;
      list.innerHTML = "";
      input.setAttribute("aria-expanded", "false");
      input.removeAttribute("aria-activedescendant");
      active = -1;
      current = [];
    }
    function highlight(i) {
      var opts = list.querySelectorAll('[role="option"]');
      if (!opts.length) return;
      if (i < 0) i = opts.length - 1;
      if (i >= opts.length) i = 0;
      active = i;
      var j, o;
      for (j = 0; j < opts.length; j++) {
        o = opts[j];
        o.setAttribute("aria-selected", j === i ? "true" : "false");
        if (j === i) {
          input.setAttribute("aria-activedescendant", o.id);
          if (o.scrollIntoView) try { o.scrollIntoView({ block: "nearest" }); } catch (e) { o.scrollIntoView(false); }
        }
      }
    }
    function choose(it, asOther) {
      if (asOther) {
        slugEl.value = "";
        // keep whatever the user typed
        close();
        return;
      }
      input.value = it.n;
      slugEl.value = it.s || "";
      if (areaEl && !areaTouched) areaEl.value = areaValue(it);
      close();
    }
    function render(items, q) {
      list.innerHTML = "";
      current = items;
      active = -1;
      var i, li, nameEl, metaEl, it, meta, oid;
      for (i = 0; i < items.length; i++) {
        it = items[i];
        oid = list.id + "-opt-" + i;
        li = document.createElement("li");
        li.id = oid;
        li.setAttribute("role", "option");
        li.setAttribute("aria-selected", "false");
        nameEl = document.createElement("span");
        nameEl.className = "ir-suggest__name";
        nameEl.textContent = it.n;
        li.appendChild(nameEl);
        meta = metaFor(it);
        if (meta) {
          metaEl = document.createElement("span");
          metaEl.className = "ir-suggest__meta";
          metaEl.textContent = meta;
          li.appendChild(metaEl);
        }
        (function (item) {
          li.addEventListener("pointerdown", function (e) { e.preventDefault(); choose(item, false); });
          li.addEventListener("mousedown", function (e) { e.preventDefault(); });
        })(it);
        list.appendChild(li);
      }
      if (q && q.replace(/^\s+|\s+$/g, "")) {
        li = document.createElement("li");
        li.id = list.id + "-opt-other";
        li.setAttribute("role", "option");
        li.setAttribute("aria-selected", "false");
        li.className = "ir-suggest__other";
        nameEl = document.createElement("span");
        nameEl.className = "ir-suggest__name";
        nameEl.textContent = String(t("useOther") || "Use “{q}” (not listed)").replace("{q}", q.replace(/^\s+|\s+$/g, ""));
        li.appendChild(nameEl);
        li.addEventListener("pointerdown", function (e) { e.preventDefault(); choose(null, true); });
        li.addEventListener("mousedown", function (e) { e.preventDefault(); });
        list.appendChild(li);
      }
      var has = list.children.length > 0;
      list.hidden = !has;
      input.setAttribute("aria-expanded", has ? "true" : "false");
      if (!has) input.removeAttribute("aria-activedescendant");
    }
    function go(q) {
      lastQ = q;
      loadIndex().then(function (items) {
        if (lastQ !== q) return;
        render(searchIndex(items, q, 8), q);
      });
    }
    input.addEventListener("focus", function () {
      input.setAttribute("aria-expanded", "false");
      go(input.value);
    });
    input.addEventListener("input", function () {
      slugEl.value = "";
      go(input.value);
    });
    input.addEventListener("keydown", function (e) {
      if (list.hidden && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
        go(input.value);
        return;
      }
      if (list.hidden) {
        if (e.key === "Escape") close();
        return;
      }
      var opts = list.querySelectorAll('[role="option"]');
      if (e.key === "ArrowDown") { e.preventDefault(); highlight(active + 1); }
      else if (e.key === "ArrowUp") { e.preventDefault(); highlight(active - 1); }
      else if (e.key === "Enter") {
        if (active >= 0 && opts[active]) {
          e.preventDefault();
          if (opts[active].className.indexOf("ir-suggest__other") >= 0) choose(null, true);
          else if (current[active]) choose(current[active], false);
        }
      } else if (e.key === "Escape") { e.preventDefault(); close(); }
    });
    input.addEventListener("blur", function () {
      setTimeout(close, 120);
    });

    // Prefill from ?p=slug (hub deep links) once the index is available.
    var qslug = null;
    try { qslug = new URLSearchParams(location.search).get("p"); } catch (e) {}
    if (qslug) {
      loadIndex().then(function (items) {
        var i, it, sl = String(qslug).toLowerCase();
        for (i = 0; i < items.length; i++) {
          it = items[i];
          if (it.s && it.s.toLowerCase() === sl) {
            input.value = it.n;
            slugEl.value = it.s;
            if (areaEl && !areaTouched) areaEl.value = areaValue(it);
            break;
          }
        }
      });
    }
  }

  function bindForm(form) {
    if (!form || form.getAttribute("data-ir-bound")) return;
    form.setAttribute("data-ir-bound", "1");
    enhanceProject(form);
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
      var slugEl = form.querySelector('input[name="project_slug"]');
      if (slugEl && slugEl.value) slug = slugEl.value;
      else if (pick && pick.value && pick.value !== "other") slug = pick.value;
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
