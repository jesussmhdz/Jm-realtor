(function () {
  "use strict";

  // GA4. The official gtag snippet also lives in every page <head>.
  var GA_MEASUREMENT_ID = "G-0FSP4HSYG3";

  function gaMeasurementIdIsReal(id) {
    return typeof id === "string" && /^G-[A-Z0-9]+$/.test(id) && id !== "G-XXXXXXXXXX";
  }

  function loadGoogleAnalytics() {
    if (!gaMeasurementIdIsReal(GA_MEASUREMENT_ID)) return;
    // Head already loads gtag. Skip a second injection so we do not send a duplicate page view.
    if (typeof window.gtag === "function") return;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag("js", new Date());
    window.gtag("config", GA_MEASUREMENT_ID);
    var script = document.createElement("script");
    script.async = true;
    script.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(GA_MEASUREMENT_ID);
    document.head.appendChild(script);
  }

  function track(name, data) {
    if (!gaMeasurementIdIsReal(GA_MEASUREMENT_ID) || typeof window.gtag !== "function") return;
    var allowed = {
      lead_form_submitted: true,
      whatsapp_click: true,
      calendly_click: true,
      language_toggle: true,
      theme_toggle: true
    };
    if (!allowed[name]) return;
    var params = {};
    if (name === "language_toggle" && data && (data.lang === "en" || data.lang === "es")) {
      params.lang = data.lang;
    } else if (name === "theme_toggle" && data && (data.theme === "light" || data.theme === "dark")) {
      params.theme = data.theme;
    }
    window.gtag("event", name, params);
  }

  loadGoogleAnalytics();

  document.addEventListener("click", function (event) {
    var link = event.target.closest && event.target.closest("a[href]");
    if (!link) return;
    var href = link.getAttribute("href") || "";
    if (href.indexOf("wa.me/") !== -1 || href.indexOf("api.whatsapp.com/") !== -1) {
      track("whatsapp_click");
    }
  });

  var nav = document.getElementById("site-nav");
  var toggle = document.getElementById("nav-toggle");
  function setNavOpen(open) {
    if (!nav || !toggle) return;
    nav.classList.toggle("is-open", open);
    toggle.setAttribute("aria-expanded", open ? "true" : "false");
    document.body.classList.toggle("nav-open", open);
    document.body.style.overflow = open ? "hidden" : "";
    if (typeof placeFloat === "function") placeFloat();
  }

  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      var open = !nav.classList.contains("is-open");
      setNavOpen(open);
      if (open) {
        var first = nav.querySelector("a, button");
        if (first) first.focus();
      }
    });
    nav.addEventListener("click", function (event) {
      if (event.target.closest("a")) setNavOpen(false);
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && nav.classList.contains("is-open")) {
        setNavOpen(false);
        toggle.focus();
      }
    });
  }

  var path = window.location.pathname.replace(/\/index\.html$/, "/");
  document.querySelectorAll("#site-nav a[href]").forEach(function (link) {
    var href = link.getAttribute("href");
    if (!href || href.charAt(0) === "#") return;
    var current = false;
    if (href === "/" && (path === "/" || path === "")) current = true;
    else if (href !== "/" && path.indexOf(href.replace(/\.html$/, "")) === 0) current = true;
    if (href === "/projects.html" && path.indexOf("/projects/") === 0) current = true;
    if (current) link.setAttribute("aria-current", "page");
  });

  var originals = new Map();
  document.querySelectorAll("[data-i18n]").forEach(function (el) {
    originals.set(el, el.textContent);
  });
  var textOriginals = [];
  var attrOriginals = [];
  (function snapshot() {
    var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null);
    var node;
    while ((node = walker.nextNode())) {
      if (!node.parentElement || node.parentElement.closest("script, style, .community-form, [data-lang-lock='es']")) continue;
      textOriginals.push([node, node.nodeValue]);
    }
    document.querySelectorAll("[aria-label], [alt], [title], [placeholder]").forEach(function (el) {
      if (el.closest(".community-form, [data-lang-lock='es']")) return;
      ["aria-label", "alt", "title", "placeholder"].forEach(function (name) {
        if (el.hasAttribute(name)) attrOriginals.push([el, name, el.getAttribute(name)]);
      });
    });
  })();
  var titleOriginal = document.title;
  var phrases = null;

  function lookup(obj, key) {
    return key.split(".").reduce(function (node, part) {
      return node == null ? null : node[part];
    }, obj);
  }

  function translateString(value) {
    if (!value || !phrases) return null;
    var key = value.replace(/\s+/g, " ").trim();
    if (!key) return null;
    if (phrases[key]) return phrases[key];
    var rules = [
      [/^Register your interest in (.+)$/, "Registra tu interés en $1"],
      [/^Play video: (.+)$/, "Reproducir el vídeo: $1"],
      [/^Chat on WhatsApp about (.+)$/, "Chatear por WhatsApp sobre $1"],
      [/^(.+) — Exterior — owner to supply$/, "$1 — Exterior — lo aportará el propietario"],
      [/^(.+) — Interior or plan — owner to supply$/, "$1 — Interior o plano — lo aportará el propietario"],
      [/^(.+) — Photo to be supplied$/, "$1 — Fotografía por aportar"],
      [/^(.+) — Project photograph not supplied yet$/, "$1 — Todavía no hay fotografía del proyecto"],
      [/^From (.+)$/, "Desde $1"],
      [/^(.+) · off plan · Launch \[TBC\]$/, "$1 · sobre plano · Lanzamiento [TBC]"],
      [/^(.+) · off plan · Launch (Q\d(?: \d{4})?)$/, "$1 · sobre plano · Lanzamiento $2"],
      [/^(.+) · off plan · Launch (.+)$/, "$1 · sobre plano · Lanzamiento en $2"],
      [/^(.+) · off plan$/, "$1 · sobre plano"],
      [/^(.+) · ready$/, "$1 · lista"],
      [/^(.+) — photo (\d+) of (\d+)$/, "$1 — foto $2 de $3"],
      [/^(.+) photos$/, "Fotos de $1"],
      [/^(\d+) of (\d+)$/, "$1 de $2"],
      [/^Show photo (\d+)$/, "Mostrar foto $1"],
      [/^See all (\d+) projects →$/, "Ver los $1 proyectos →"],
      [/^See the project →$/, "Ver el proyecto →"],
      [/^AED ([\d,]+)\/sq ft · (\d+) units recorded$/, "AED $1/pie² · $2 unidades registradas"],
      [/^Best for: (.+)$/, "Ideal para: $1"],
      [/^AED (\d+)\.(\d+) million$/, "AED $1,$2 millones"],
      [/^AED (\d+) million$/, "AED $1 millones"]
    ];
    var months = { January: "enero", February: "febrero", March: "marzo", April: "abril", May: "mayo", June: "junio", July: "julio", August: "agosto", September: "septiembre", October: "octubre", November: "noviembre", December: "diciembre" };
    for (var i = 0; i < rules.length; i++) {
      if (rules[i][0].test(key)) {
        var out = key.replace(rules[i][0], rules[i][1]);
        Object.keys(months).forEach(function (en) { out = out.replace(en, months[en]); });
        out = out.replace(/Lanzamiento en ([a-z]+) (\d{4})/, "Lanzamiento en $1 de $2");
        return out;
      }
    }
    return null;
  }

  function applyPhrases() {
    textOriginals.forEach(function (pair) {
      var node = pair[0];
      var original = pair[1];
      if (node.parentElement && node.parentElement.closest("[data-i18n], .community-form, [data-lang-lock='es']")) return;
      var next = phrases ? translateString(original) : null;
      node.nodeValue = next == null ? original : original.replace(original.trim(), next);
    });
    attrOriginals.forEach(function (pair) {
      if (pair[0].id === "theme-toggle") return;
      if (pair[0].hasAttribute("data-aed") || pair[0].hasAttribute("data-aed-min") || pair[0].closest("[data-currency-switch], [data-currency-banner], .currency-note, .currency-toggle")) return;
      var next = phrases ? translateString(pair[2]) : null;
      pair[0].setAttribute(pair[1], next == null ? pair[2] : next);
    });
    var title = phrases ? translateString(titleOriginal) : null;
    document.title = title || titleOriginal;
  }

  var i18nDict = null;
  function applyDict(dict) {
    i18nDict = dict;
    document.querySelectorAll("[data-i18n]").forEach(function (el) {
      if (!dict) {
        el.textContent = originals.get(el);
        return;
      }
      var value = lookup(dict, el.getAttribute("data-i18n"));
      if (typeof value === "string" && value.length) el.textContent = value;
    });
  }

  function currentLang() {
    return document.documentElement.lang === "es" ? "es" : "en";
  }

  function paintLang(lang) {
    document.documentElement.lang = lang === "es" ? "es" : "en";
    document.querySelectorAll("[data-set-lang]").forEach(function (button) {
      var on = button.getAttribute("data-set-lang") === lang;
      button.setAttribute("aria-pressed", on ? "true" : "false");
    });
    var group = document.querySelector(".lang-switch");
    if (group) group.setAttribute("aria-label", lang === "es" ? "Idioma" : "Language");
    var nav = document.getElementById("site-nav");
    if (nav) nav.setAttribute("aria-label", lang === "es" ? "Principal" : "Primary");
  }

  function setLang(lang, persist) {
    paintLang(lang);
    if (persist) {
      try { localStorage.setItem("jm-lang", lang); } catch (e) {}
    }
    if (lang !== "es") {
      phrases = null;
      applyPhrases();
      applyDict(null);
      document.documentElement.classList.remove("i18n-wait");
      paintThemeButton();
      if (typeof paintCurrency === "function") paintCurrency();
      updateFloatCopy();
      return;
    }
    Promise.all([
      fetch("/locales/es/translations.json").then(function (res) { if (!res.ok) throw new Error("locale"); return res.json(); }),
      fetch("/locales/es/phrases.json").then(function (res) { if (!res.ok) throw new Error("phrases"); return res.json(); })
    ]).then(function (pair) {
      phrases = pair[1];
      applyPhrases();
      applyDict(pair[0]);
      document.documentElement.classList.remove("i18n-wait");
      paintThemeButton();
      if (typeof paintCurrency === "function") paintCurrency();
      updateFloatCopy();
    }).catch(function () {
      phrases = null;
      applyPhrases();
      applyDict(null);
      paintLang("en");
      document.documentElement.classList.remove("i18n-wait");
      if (typeof paintCurrency === "function") paintCurrency();
    });
  }

  document.querySelectorAll("[data-set-lang]").forEach(function (button) {
    button.addEventListener("click", function () {
      var chosen = button.getAttribute("data-set-lang");
      if (chosen === "en" && /^\/es(\/|$)/.test(location.pathname)) {
        try { localStorage.setItem("jm-lang", "en"); } catch (e) {}
        track("language_toggle", { lang: "en" });
        location.href = "/";
        return;
      }
      setLang(chosen, true);
      if (chosen === "en" || chosen === "es") track("language_toggle", { lang: chosen });
    });
  });

  var themeBtn = document.getElementById("theme-toggle");
  function currentTheme() {
    var mode = document.documentElement.getAttribute("data-theme");
    if (mode === "light" || mode === "dark") return mode;
    if (window.jmTheme && window.jmTheme.stored) return window.jmTheme.stored();
    return "dark";
  }
  function paintThemeButton() {
    if (!themeBtn) return;
    var dark = currentTheme() === "dark";
    var es = currentLang() === "es";
    themeBtn.setAttribute("aria-pressed", dark ? "true" : "false");
    var currentLabel = dark
      ? (es ? "Tema oscuro activado." : "Dark theme is on.")
      : (es ? "Tema claro activado." : "Light theme is on.");
    var nextLabel = dark
      ? (es ? "Activar el tema claro." : "Switch to the light theme.")
      : (es ? "Activar el tema oscuro." : "Switch to the dark theme.");
    themeBtn.setAttribute("aria-label", currentLabel + " " + nextLabel);
  }
  if (themeBtn) {
    themeBtn.addEventListener("click", function () {
      var next = currentTheme() === "dark" ? "light" : "dark";
      try { localStorage.setItem("jm-theme", next); } catch (e) {}
      if (window.jmTheme) window.jmTheme.apply();
      else {
        document.documentElement.setAttribute("data-theme", next);
        document.documentElement.style.colorScheme = next;
      }
      paintThemeButton();
      track("theme_toggle", { theme: next });
    });
  }
  if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    document.documentElement.classList.add("theme-animate");
  }
  paintThemeButton();

  if (currentLang() === "es") setLang("es", false);


  document.querySelectorAll("[data-map]").forEach(function (button) {
    button.addEventListener("click", function () {
      var frame = document.createElement("iframe");
      frame.src = button.getAttribute("data-map");
      frame.title = button.getAttribute("data-map-title") || "Map";
      frame.loading = "lazy";
      frame.referrerPolicy = "strict-origin-when-cross-origin";
      var slot = document.createElement("div");
      slot.className = "map-slot";
      slot.appendChild(frame);
      button.replaceWith(slot);
    });
  });

  var devDialog = document.getElementById("dev-dialog");
  if (devDialog) {
    document.querySelectorAll(".dev-logo").forEach(function (button) {
      button.addEventListener("click", function () {
        document.getElementById("dev-title").textContent = button.getAttribute("data-developer") || "";
        document.getElementById("dev-info").textContent = button.getAttribute("data-info") || "";
        var video = document.getElementById("dev-video");
        if (video) {
          video.hidden = true;
          video.removeAttribute("href");
        }
        if (typeof devDialog.showModal === "function") devDialog.showModal();
      });
    });
    var closeDev = document.getElementById("dev-close");
    if (closeDev) closeDev.addEventListener("click", function () { devDialog.close(); });
  }

  document.querySelectorAll(".faq-item button").forEach(function (button) {
    button.addEventListener("click", function () {
      var panel = document.getElementById(button.getAttribute("aria-controls"));
      var open = button.getAttribute("aria-expanded") === "true";
      button.setAttribute("aria-expanded", open ? "false" : "true");
      if (panel) panel.hidden = open;
    });
  });



  var EMAILJS_PUBLIC_KEY = "vzVUbtkPjvHWfrKma";
  var EMAILJS_SERVICE_ID = "service_23h1tzg";
  // template_lead_register is not in this EmailJS account (the API returns
  // "The template ID not found"). Lead, enquiry and community forms use the
  // existing notification template that already emails Jesús.
  var EMAILJS_LEAD_TEMPLATE = "template_l0hdbkn";
  var EMAILJS_SEMINAR_CONFIRM = "template_j86sv0h";
  var EMAILJS_SEMINAR_NOTIFY = "template_l0hdbkn";
  var EMAILJS_API = "https://api.emailjs.com/api/v1.0/email/send";
  var WHATSAPP_NUMBER = "971526259218";


  // ===== JM lead type =====
  var LEAD_TYPE_COMMUNITY = "Unirse a la comunidad hispana / Join the Hispanic community";
  var LEAD_TYPE_APPOINTMENT = "Reservar cita / Book appointment";
  var LEAD_TYPE_VIDEO = "Videollamada / Video call";
  var LEAD_TYPE_SEMINAR = "Seminario / Seminar";

  function isCommunityForm(form) {
    return !!(form && (form.classList.contains("community-form") || form.getAttribute("data-lead-scope") === "community"));
  }

  function isSeminarForm(form) {
    return !!(form && (form.id === "registration-form" || form.getAttribute("data-lead-scope") === "seminar"));
  }

  function isProjectPageForm(form) {
    if (!form) return false;
    if (form.getAttribute("data-lead-scope") === "project") return true;
    var path = (location.pathname || "").replace(/\/+$/, "");
    if (/\/projects\/[^/]+\.html$/i.test(path) || /\/projects\/[^/.]+$/i.test(path)) return true;
    var input = form.querySelector("input[name=project]");
    var preset = input && (input.getAttribute("value") || "").trim();
    return !!(input && input.hasAttribute("required") && preset);
  }

  function formProjectName(form) {
    if (!form) return "";
    var attr = (form.getAttribute("data-project-name") || "").trim();
    var input = form.querySelector("input[name=project]");
    var typed = input ? (input.value || "").trim() : "";
    return typed || attr;
  }

  function leadTypeKeyFromForm(form) {
    if (isCommunityForm(form)) return "community";
    if (isSeminarForm(form)) return "seminar";
    var checked = form.querySelector("[name=lead_type]:checked");
    return checked ? (checked.value || "") : "";
  }

  function leadTypeLabelFor(key, projectName) {
    if (key === "community") return LEAD_TYPE_COMMUNITY;
    if (key === "appointment") return LEAD_TYPE_APPOINTMENT;
    if (key === "video") return LEAD_TYPE_VIDEO;
    if (key === "seminar") return LEAD_TYPE_SEMINAR;
    if (key === "project") return "Proyecto específico: " + ((projectName || "").trim());
    return "";
  }

  function prependLeadType(lines, data) {
    var typ = data && data.lead_type;
    if (!typ) return lines || [];
    var head = "Tipo / Type: " + typ;
    if (lines && lines.length && lines[0] === head) return lines;
    return [head, ""].concat(lines || []);
  }

  function syncProjectRequired(form) {
    if (!form || isCommunityForm(form) || isSeminarForm(form) || isProjectPageForm(form)) return;
    var input = form.querySelector("input[name=project]");
    if (!input) return;
    var need = leadTypeKeyFromForm(form) === "project";
    input.required = need;
    if (need && !(input.value || "").trim()) {
      input.setCustomValidity("Indica el nombre del proyecto. / Please enter the project name.");
    } else {
      input.setCustomValidity("");
    }
  }

  function enhanceLeadTypeField(form) {
    if (!form || isCommunityForm(form) || isSeminarForm(form)) return;
    if (form.querySelector("[name=lead_type]")) return;
    var field = document.createElement("fieldset");
    field.className = "lead-type";
    var legend = document.createElement("legend");
    legend.textContent = "¿Para qué es esta consulta? / What is this enquiry for?";
    field.appendChild(legend);
    var hint = document.createElement("p");
    hint.className = "muted lead-type__hint";
    hint.textContent = "Elige una opción para que Jesús sepa cómo atenderte. / Choose one so Jesús knows how to follow up.";
    field.appendChild(hint);
    var projectName = formProjectName(form);
    var options;
    if (isProjectPageForm(form)) {
      options = [
        ["project", "Proyecto específico: " + (projectName || "este proyecto / this project")],
        ["appointment", LEAD_TYPE_APPOINTMENT],
        ["video", LEAD_TYPE_VIDEO]
      ];
    } else {
      options = [
        ["community", LEAD_TYPE_COMMUNITY],
        ["project", "Proyecto específico / A specific project"],
        ["appointment", LEAD_TYPE_APPOINTMENT],
        ["video", LEAD_TYPE_VIDEO]
      ];
    }
    options.forEach(function (pair, idx) {
      var lab = document.createElement("label");
      lab.className = "choice";
      var inp = document.createElement("input");
      inp.type = "radio";
      inp.name = "lead_type";
      inp.value = pair[0];
      if (idx === 0) inp.required = true;
      lab.appendChild(inp);
      lab.appendChild(document.createTextNode(" " + pair[1]));
      field.appendChild(lab);
    });
    field.addEventListener("change", function () { syncProjectRequired(form); });
    var hp = form.querySelector(".hp");
    var before = hp && hp.nextElementSibling ? hp.nextElementSibling : form.firstElementChild;
    if (before) form.insertBefore(field, before);
    else form.insertBefore(field, form.firstChild);
    syncProjectRequired(form);
  }
  // ===== /JM lead type =====

  function formPhoneValue(form) {
    var input = form.querySelector("input[type=tel], input[name=phone], input[name=user_phone]");
    if (!input) return "";
    if (window.jmPhone && typeof window.jmPhone.getE164 === "function") {
      return window.jmPhone.getE164(input) || (input.value || "").trim();
    }
    return (input.value || "").trim();
  }


  function formLabel(en) {
    return translateString(en) || en;
  }

  function normalizeCurrency(code) {
    var c = (code || "AED").toString().toUpperCase();
    if (c === "USD" || c === "EUR" || c === "GBP") return c;
    return "AED";
  }

  function isCommunityLead(data) {
    return !!(data && (data.source === "Comunidad inversores hispanos" || (data.project || "").indexOf("Comunidad inversores") === 0));
  }

  function leadSummaryLines(data, es) {
    var lines = leadSummaryLinesBody(data, es);
    return prependLeadType(lines, data);
  }

  function leadSummaryLinesBody(data, es) {
    if (isCommunityLead(data)) {
      return es ? [
        "Hola Jesús, acabo de solicitar acceso a la comunidad de inversores hispanos en jm-realtor.com.",
        "Nombre: " + (data.from_name || ""),
        "Teléfono: " + (data.phone || ""),
        "Email: " + (data.from_email || ""),
        "Presupuesto: " + (data.budget || ""),
        "Moneda: " + (data.currency || ""),
        "Presupuesto (AED): " + (data.budget_aed || ""),
        "Cuándo invertir: " + (data.timeline || data.area || ""),
        "Página: " + (data.page || "")
      ] : [
        "Hello Jesús, I just requested access to the Spanish-speaking investors community on jm-realtor.com.",
        "Name: " + (data.from_name || ""),
        "Phone: " + (data.phone || ""),
        "Email: " + (data.from_email || ""),
        "Budget: " + (data.budget || ""),
        "Currency: " + (data.currency || ""),
        "Budget (AED): " + (data.budget_aed || ""),
        "When they want to invest: " + (data.timeline || data.area || ""),
        "Page: " + (data.page || "")
      ];
    }
    if (data && data.kind === "seminar") {
      return es ? [
        "Hola Jesús, me quiero inscribir en el seminario desde jm-realtor.com.",
        "Nombre: " + (data.from_name || data.name || ""),
        "Teléfono: " + (data.phone || ""),
        "Email: " + (data.from_email || data.email || ""),
        "Ingresos: " + (data.income || data.budget || ""),
        "Moneda: " + (data.currency || ""),
        "Sede: " + (data.seminar_venue || ""),
        "Seminario: " + (data.seminar_title || "")
      ] : [
        "Hello Jesús, I would like to register for the seminar from jm-realtor.com.",
        "Name: " + (data.from_name || data.name || ""),
        "Phone: " + (data.phone || ""),
        "Email: " + (data.from_email || data.email || ""),
        "Income: " + (data.income || data.budget || ""),
        "Currency: " + (data.currency || ""),
        "Venue: " + (data.seminar_venue || ""),
        "Seminar: " + (data.seminar_title || "")
      ];
    }
    return es ? [
      "Hola Jesús, acabo de registrar mi interés en jm-realtor.com.",
      "Nombre: " + (data.from_name || ""),
      "Teléfono: " + (data.phone || ""),
      "Email: " + (data.from_email || ""),
      "Presupuesto: " + (data.budget || ""),
      "Moneda: " + (data.currency || ""),
      "Presupuesto (AED): " + (data.budget_aed || ""),
      "Zona: " + (data.area || ""),
      "Proyecto: " + (data.project || "")
    ] : [
      "Hello Jesús, I just registered my interest on jm-realtor.com.",
      "Name: " + (data.from_name || ""),
      "Phone: " + (data.phone || ""),
      "Email: " + (data.from_email || ""),
      "Budget: " + (data.budget || ""),
      "Currency: " + (data.currency || ""),
      "Budget (AED): " + (data.budget_aed || ""),
      "Area: " + (data.area || ""),
      "Project: " + (data.project || "")
    ];
  }

  function whatsappLeadUrl(data) {
    var es;
    if (isCommunityLead(data)) es = true;
    else if (data && (data.reply_lang === "es" || data.reply_lang === "Español")) es = true;
    else if (data && (data.reply_lang === "en" || data.reply_lang === "English")) es = false;
    else es = currentLang() === "es";
    var lines = leadSummaryLines(data, es);
    if (isCommunityLead(data)) lines.push("Idioma: Español");
    else if (data && data.language) lines.push(data.language);
    return "https://wa.me/" + WHATSAPP_NUMBER + "?text=" + encodeURIComponent(lines.join("\n"));
  }

  function emailJsPayload(lead) {
    var payload = {};
    Object.keys(lead).forEach(function (key) { payload[key] = lead[key]; });
    var summary = leadSummaryLines(lead, false).join("\n");
    payload.to_name = "Jesus";
    payload.to_email = "jesus@jm-realtor.com";
    payload.email = "jesus@jm-realtor.com";
    payload.registrant_name = lead.from_name || lead.name || "";
    payload.registrant_email = lead.from_email || lead.registrant_email || "";
    payload.registrant_phone = lead.phone || "";
    payload.registrant_income = lead.budget || lead.income || "";
    var typ = lead.lead_type || "";
    var who = lead.from_name || lead.name || "";
    var subject;
    if (typ) subject = typ + (who ? (" — " + who) : "");
    else subject = lead.seminar_title || lead.subject || ("Website enquiry: " + (lead.project || "JM Realtor"));
    payload.lead_type = typ;
    payload.subject = subject;
    payload.seminar_title = typ ? subject : (lead.seminar_title || lead.subject || ("Website enquiry: " + (lead.project || "JM Realtor")));
    payload.seminar_date = lead.seminar_date || lead.page || "";
    payload.seminar_venue = lead.seminar_venue || lead.timeline || lead.area || "";
    payload.message = typ && summary.indexOf("Tipo / Type: " + typ) !== 0
      ? ("Tipo / Type: " + typ + "\n\n" + summary)
      : summary;
    payload.reply_to = lead.reply_to || lead.from_email || "jesus@jm-realtor.com";
    return payload;
  }

  function sendViaEmailJs(templateId, params) {
    return fetch(EMAILJS_API, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        service_id: EMAILJS_SERVICE_ID,
        template_id: templateId,
        user_id: EMAILJS_PUBLIC_KEY,
        template_params: params
      })
    }).then(function (res) {
      return res.text().then(function (text) {
        if (!res.ok) {
          var err = new Error(text || ("EmailJS " + res.status));
          err.status = res.status;
          err.body = text;
          throw err;
        }
        return text;
      });
    });
  }

  function openWhatsApp(data) {
    window.location.href = whatsappLeadUrl(data);
  }


  // ===== Currency (AED / USD / EUR / GBP) and area units (sq ft / sq m) =====
  var fx = window.jmFx;
  var area = window.jmArea;
  var currentCurrency = (fx && fx.storedCurrency()) || "AED";
  var currentAreaUnit = (area && area.storedUnit()) || "sqft";
  var priceTextEntries = [];
  var priceAttrEntries = [];
  var areaTextEntries = [];
  var areaAttrEntries = [];

  function isCurrencyManaged(el) {
    if (!el || !el.closest) return true;
    if (el.closest("script, style, noscript, .currency-switch, .currency-toggle, [data-currency-banner], .currency-note, [data-income-label], .unit-switch, [data-unit-switch]")) return true;
    if (el.closest("option") && el.closest("select[name=budget]")) return true;
    return false;
  }

  (function snapshotPrices() {
    if (!fx && !area) return;
    textOriginals.forEach(function (pair) {
      var node = pair[0];
      var original = pair[1];
      if (!node.parentElement || isCurrencyManaged(node.parentElement)) return;
      if (node.parentElement.closest("[data-i18n]")) return;
      var prices = fx ? fx.extractPrices(original) : [];
      var areas = area ? area.extractAreas(original, false) : [];
      if (prices.length) priceTextEntries.push({ node: node, original: original, prices: prices });
      else if (areas.length) areaTextEntries.push({ node: node, original: original, areas: areas });
    });
    attrOriginals.forEach(function (pair) {
      var el = pair[0];
      if (el.id === "theme-toggle") return;
      if (isCurrencyManaged(el)) return;
      var prices = fx ? fx.extractPrices(pair[2]) : [];
      var areas = area ? area.extractAreas(pair[2], false) : [];
      if (prices.length) priceAttrEntries.push({ el: el, name: pair[1], original: pair[2], prices: prices });
      else if (areas.length) areaAttrEntries.push({ el: el, name: pair[1], original: pair[2], areas: areas });
    });
  })();

  function localizedOriginal(original) {
    if (!phrases) return original;
    var next = translateString(original);
    return next == null ? original : original.replace(original.trim(), next);
  }

  function aedTitle(original) {
    var prices = fx.extractPrices(original);
    if (!prices.length) return original;
    if (prices.length === 1 && !prices[0].maxAed) {
      return fx.formatConverted(prices[0].aed, prices[0].style || "plain", "AED", "en", prices[0].unit);
    }
    return prices.map(function (p) {
      return p.maxAed
        ? fx.formatRange(p.aed, p.maxAed, p.style || "m", "AED", "en", p.unit)
        : fx.formatConverted(p.aed, p.style || "plain", "AED", "en", p.unit);
    }).join("; ");
  }

  function paintMarkedPrice(el, currency, lang) {
    if (el.tagName === "OPTION") return;
    if (el.hasAttribute("data-income-label") || el.closest("[data-income-label]")) return;
    var original = el.getAttribute("data-price-original") || "";
    if (!original) {
      original = el.textContent;
      el.setAttribute("data-price-original", original);
    }
    if (fx.isTbcOrPlaceholder(original)) return;
    var base = localizedOriginal(original);
    var min = el.getAttribute("data-aed-min");
    var max = el.getAttribute("data-aed-max");
    var aed = el.getAttribute("data-aed");
    var style = el.getAttribute("data-price-style") || "";
    var unit = el.getAttribute("data-price-unit") || "";
    var extracted = fx.extractPrices(original);
    var lone = extracted.length === 1 && original.replace(/^\s*(From|from|Starting from|Desde)\s+/i, "").trim().indexOf(extracted[0].raw) === 0 && original.replace(/^\s*(From|from|Starting from|Desde)\s+/i, "").trim().length <= extracted[0].raw.length + 16;
    var areaUnit = currentAreaUnit;
    var areaChanges = function (u) {
      return !!(fx.areaKind(u) && fx.areaKind(u) !== areaUnit);
    };
    var pricesNeedArea = extracted.some(function (pr) { return areaChanges(pr.unit); }) || areaChanges(unit);
    var text;
    if (lone && min && max && (currency !== "AED" || pricesNeedArea)) {
      var prefix = (original.match(/^\s*(From|from|Starting from|Desde)\s+/i) || [""])[0];
      if (lang === "es" && prefix) prefix = prefix.replace(/Starting from|From|from/i, "Desde ");
      text = prefix + fx.formatRange(parseFloat(min), parseFloat(max), style || "m", currency, lang, unit, areaUnit);
    } else if (lone && aed && extracted.length <= 1 && (currency !== "AED" || pricesNeedArea)) {
      var prefix2 = (original.match(/^\s*(From|from|Starting from|Desde)\s+/i) || [""])[0];
      if (lang === "es" && prefix2) prefix2 = prefix2.replace(/Starting from|From|from/i, "Desde ");
      var fmt = fx.formatConverted(parseFloat(aed), style || extracted[0] && extracted[0].style || "plain", currency, lang, unit || (extracted[0] && extracted[0].unit) || "", areaUnit);
      var rest = "";
      if (extracted[0]) {
        var after = original.trim().slice((prefix2 + extracted[0].raw).trim().length);
        rest = after;
      }
      text = prefix2 + fmt + rest;
    } else if (currency === "AED" && !pricesNeedArea) {
      text = base;
    } else {
      text = fx.replacePrices(base, extracted.length ? extracted : fx.extractPrices(base), currency, lang, areaUnit);
    }
    if (area) {
      var areaHits = area.extractAreas(text, lang === "es");
      if (areaHits.length) text = area.replaceAreas(text, areaHits, areaUnit, lang);
    }
    el.textContent = text;
    el.setAttribute("title", aedTitle(original));
  }

  function paintCurrency() {
    if (!fx) return;
    var currency = currentCurrency;
    var lang = currentLang();
    document.documentElement.setAttribute("data-currency", currency);
    document.documentElement.setAttribute("data-area-unit", currentAreaUnit);

    document.querySelectorAll("[data-currency-switch]").forEach(function (sw) {
      var now = sw.querySelector(".currency-switch__now");
      if (now) {
        now.textContent = currency;
        now.setAttribute("aria-label", (lang === "es" ? "Moneda: " : "Currency: ") + currency + ". " + (lang === "es" ? "Cambiar moneda." : "Change currency."));
      }
      sw.querySelectorAll("[data-set-currency]").forEach(function (btn) {
        var on = btn.getAttribute("data-set-currency") === currency;
        btn.setAttribute("aria-pressed", on ? "true" : "false");
        btn.classList.toggle("is-on", on);
      });
      sw.setAttribute("aria-label", lang === "es" ? "Moneda" : "Currency");
    });

    document.querySelectorAll(".currency-toggle").forEach(function (toggle) {
      var form = toggle.closest("form");
      var hidden = toggle.querySelector("input[name=currency]") || (form && form.querySelector("input[name=currency]"));
      if (hidden) hidden.value = currency;
      toggle.querySelectorAll("[data-currency], [data-set-currency]").forEach(function (btn) {
        var code = btn.getAttribute("data-set-currency") || btn.getAttribute("data-currency");
        var on = code === currency;
        btn.classList.toggle("is-on", on);
        btn.setAttribute("aria-pressed", on ? "true" : "false");
      });
    });

    document.querySelectorAll("[data-currency-banner]").forEach(function (el) {
      if (currency === "EUR") {
        el.hidden = false;
        el.classList.add("is-on");
        el.textContent = fx.eurNote(lang);
      } else if (currency === "GBP") {
        el.hidden = false;
        el.classList.add("is-on");
        el.textContent = fx.gbpNote(lang);
      } else {
        el.hidden = true;
        el.classList.remove("is-on");
      }
    });

    document.querySelectorAll(".currency-note").forEach(function (el) {
      if (currency === "EUR") {
        el.hidden = false;
        el.textContent = fx.eurNote(lang);
      } else if (currency === "GBP") {
        el.hidden = false;
        el.textContent = fx.gbpNote(lang);
      } else if (currency === "USD") {
        el.hidden = false;
        el.textContent = fx.usdNote(lang);
      } else {
        el.hidden = true;
      }
    });

    document.querySelectorAll("[data-unit-switch]").forEach(function (sw) {
      var now = sw.querySelector(".unit-switch__now");
      var label = area ? area.compactLabel(currentAreaUnit, lang) : (currentAreaUnit === "sqm" ? "m²" : "sq ft");
      if (now) {
        now.textContent = label;
        now.setAttribute("aria-label", (lang === "es" ? "Unidad de superficie: " : "Area unit: ") + label + ". " + (lang === "es" ? "Cambiar unidad." : "Change unit."));
      }
      sw.querySelectorAll("[data-set-area-unit]").forEach(function (btn) {
        var code = btn.getAttribute("data-set-area-unit");
        var on = code === currentAreaUnit;
        btn.setAttribute("aria-pressed", on ? "true" : "false");
        btn.classList.toggle("is-on", on);
        if (code === "sqft") btn.textContent = lang === "es" ? "pies²" : "sq ft";
        if (code === "sqm") btn.textContent = "m²";
      });
      sw.setAttribute("aria-label", lang === "es" ? "Unidad de superficie" : "Area unit");
    });

    document.querySelectorAll("[data-aed], [data-aed-min]").forEach(function (el) {
      if (el.hasAttribute("data-i18n")) return;
      paintMarkedPrice(el, currency, lang);
    });

    document.querySelectorAll("[data-i18n]").forEach(function (el) {
      var en = originals.get(el);
      if (!en || !fx.extractPrices(en).length) return;
      var base = en;
      if (lang === "es" && i18nDict) {
        var v = lookup(i18nDict, el.getAttribute("data-i18n"));
        if (typeof v === "string" && v) base = v;
      } else if (lang === "es") {
        base = localizedOriginal(en);
      }
      var next = (currency === "AED")
        ? fx.replacePrices(base, fx.extractPrices(en), currency, lang, currentAreaUnit)
        : fx.replacePrices(base, fx.extractPrices(en), currency, lang, currentAreaUnit);
      if (currency === "AED" && !fx.extractPrices(en).some(function (pr) { return fx.areaKind(pr.unit) && fx.areaKind(pr.unit) !== currentAreaUnit; })) {
        next = base;
      }
      if (area) {
        var aHits = area.extractAreas(next, lang === "es");
        if (aHits.length) {
          next = area.replaceAreas(next, aHits, currentAreaUnit, lang);
          if (!el.hasAttribute("data-aed") && !el.hasAttribute("data-aed-min")) el.setAttribute("title", en);
        }
      }
      el.textContent = next;
    });

    priceTextEntries.forEach(function (entry) {
      if (!entry.node.parentElement) return;
      if (entry.node.parentElement.closest("[data-aed], [data-aed-min]")) return;
      var base = localizedOriginal(entry.original);
      var next = fx.replacePrices(base, entry.prices, currency, lang, currentAreaUnit);
      var priceAreaChange = entry.prices.some(function (pr) { return fx.areaKind(pr.unit) && fx.areaKind(pr.unit) !== currentAreaUnit; });
      if (currency === "AED" && !priceAreaChange) next = base;
      if (area) {
        var hits = area.extractAreas(next, lang === "es");
        if (hits.length) {
          next = area.replaceAreas(next, hits, currentAreaUnit, lang);
          var parent = entry.node.parentElement;
          if (parent && !parent.hasAttribute("data-aed") && !parent.hasAttribute("data-aed-min")) {
            parent.setAttribute("title", entry.original.trim());
            parent.style.cursor = "help";
          }
        }
      }
      entry.node.nodeValue = next;
    });

    priceAttrEntries.forEach(function (entry) {
      var base = localizedOriginal(entry.original);
      var next = fx.replacePrices(base, entry.prices, currency, lang, currentAreaUnit);
      var priceAreaChange = entry.prices.some(function (pr) { return fx.areaKind(pr.unit) && fx.areaKind(pr.unit) !== currentAreaUnit; });
      if (currency === "AED" && !priceAreaChange) next = base;
      if (area) {
        var hits = area.extractAreas(next, lang === "es");
        if (hits.length) next = area.replaceAreas(next, hits, currentAreaUnit, lang);
      }
      entry.el.setAttribute(entry.name, next);
    });

    areaTextEntries.forEach(function (entry) {
      if (!entry.node.parentElement) return;
      if (entry.node.parentElement.closest("[data-aed], [data-aed-min]")) return;
      var base = localizedOriginal(entry.original);
      var next = base;
      if (area) {
        var hits = area.extractAreas(base, lang === "es");
        if (!hits.length) hits = entry.areas;
        if (hits.length) {
          next = area.replaceAreas(base, hits, currentAreaUnit, lang);
          var parent = entry.node.parentElement;
          if (parent && !parent.hasAttribute("data-aed") && !parent.hasAttribute("data-aed-min")) {
            parent.setAttribute("title", entry.original.trim());
            parent.style.cursor = "help";
          }
        }
      }
      entry.node.nodeValue = next;
    });

    areaAttrEntries.forEach(function (entry) {
      var base = localizedOriginal(entry.original);
      var next = base;
      if (area) {
        var hits = area.extractAreas(base, lang === "es");
        if (!hits.length) hits = entry.areas;
        if (hits.length) next = area.replaceAreas(base, hits, currentAreaUnit, lang);
      }
      entry.el.setAttribute(entry.name, next);
    });

    document.querySelectorAll("select[name=budget] option[data-budget]").forEach(function (opt) {
      var kind = opt.getAttribute("data-budget");
      var min = opt.getAttribute("data-aed-min");
      var max = opt.getAttribute("data-aed-max");
      var aed = opt.getAttribute("data-aed");
      var optLang = opt.closest(".community-form, [data-lang-lock='es']") ? "es" : lang;
      opt.textContent = fx.formatBudget(kind, min ? parseFloat(min) : null, max ? parseFloat(max) : null, aed ? parseFloat(aed) : null, currency, optLang);
    });

    document.querySelectorAll("input[name=income][data-income]").forEach(function (input) {
      var kind = input.getAttribute("data-income");
      var aed = parseFloat(input.getAttribute("data-aed") || "0");
      var label = fx.formatIncome(kind, aed, currency, lang);
      var slot = input.parentElement && input.parentElement.querySelector("[data-income-label]");
      if (slot) slot.textContent = label;
      else {
        // Fallback: keep the input and replace the rest of the label text
        var host = input.parentElement;
        if (host) {
          var hold = input;
          host.textContent = "";
          host.appendChild(hold);
          host.appendChild(document.createTextNode(" " + label));
        }
      }
    });
  }

  function setCurrency(currency, persist) {
    if (!fx || fx.CURRENCIES.indexOf(currency) < 0) currency = "AED";
    currentCurrency = currency;
    if (persist !== false) fx.saveCurrency(currency);
    paintCurrency();
  }

  document.querySelectorAll("[data-set-currency]").forEach(function (btn) {
    btn.addEventListener("click", function (event) {
      event.preventDefault();
      var code = btn.getAttribute("data-set-currency");
      setCurrency(code, true);
      document.querySelectorAll(".currency-switch.is-open").forEach(function (sw) {
        sw.classList.remove("is-open");
        var now = sw.querySelector(".currency-switch__now");
        if (now) now.setAttribute("aria-expanded", "false");
      });
    });
  });

  document.querySelectorAll("[data-currency-switch]").forEach(function (sw) {
    var now = sw.querySelector(".currency-switch__now");
    if (!now) return;
    now.addEventListener("click", function (event) {
      event.preventDefault();
      event.stopPropagation();
      var open = !sw.classList.contains("is-open");
      document.querySelectorAll(".currency-switch.is-open").forEach(function (other) {
        other.classList.remove("is-open");
        var n = other.querySelector(".currency-switch__now");
        if (n) n.setAttribute("aria-expanded", "false");
      });
      sw.classList.toggle("is-open", open);
      now.setAttribute("aria-expanded", open ? "true" : "false");
    });
  });

  document.addEventListener("click", function (event) {
    document.querySelectorAll(".currency-switch.is-open, .unit-switch.is-open").forEach(function (sw) {
      if (!sw.contains(event.target)) {
        sw.classList.remove("is-open");
        var now = sw.querySelector(".currency-switch__now, .unit-switch__now");
        if (now) now.setAttribute("aria-expanded", "false");
      }
    });
  });

  document.addEventListener("keydown", function (event) {
    if (event.key !== "Escape") return;
    document.querySelectorAll(".currency-switch.is-open, .unit-switch.is-open").forEach(function (sw) {
      sw.classList.remove("is-open");
      var now = sw.querySelector(".currency-switch__now, .unit-switch__now");
      if (now) {
        now.setAttribute("aria-expanded", "false");
        now.focus();
      }
    });
  });

  function setAreaUnit(unit, persist) {
    if (!area || area.UNITS.indexOf(unit) < 0) unit = "sqft";
    currentAreaUnit = unit;
    if (persist !== false) area.saveUnit(unit);
    document.documentElement.setAttribute("data-area-unit", unit);
    paintCurrency();
  }

  document.querySelectorAll("[data-unit-switch]").forEach(function (sw) {
    var now = sw.querySelector(".unit-switch__now");
    if (!now) return;
    now.addEventListener("click", function (event) {
      event.preventDefault();
      event.stopPropagation();
      var open = !sw.classList.contains("is-open");
      document.querySelectorAll(".unit-switch.is-open, .currency-switch.is-open").forEach(function (other) {
        other.classList.remove("is-open");
        var n = other.querySelector(".unit-switch__now, .currency-switch__now");
        if (n) n.setAttribute("aria-expanded", "false");
      });
      sw.classList.toggle("is-open", open);
      now.setAttribute("aria-expanded", open ? "true" : "false");
    });
  });

  document.querySelectorAll("[data-set-area-unit]").forEach(function (btn) {
    btn.addEventListener("click", function (event) {
      event.preventDefault();
      var code = btn.getAttribute("data-set-area-unit");
      setAreaUnit(code, true);
      document.querySelectorAll(".unit-switch.is-open").forEach(function (sw) {
        sw.classList.remove("is-open");
        var n = sw.querySelector(".unit-switch__now");
        if (n) n.setAttribute("aria-expanded", "false");
      });
    });
  });

  document.documentElement.setAttribute("data-area-unit", currentAreaUnit);

  window.jmCurrency = { set: setCurrency, current: function () { return currentCurrency; }, paint: paintCurrency };
  window.jmAreaUi = { set: setAreaUnit, current: function () { return currentAreaUnit; } };

  paintCurrency();


  function buildLeadPayload(form) {
    var data = new FormData(form);
    var isCommunity = form.classList.contains("community-form");
    var currency = normalizeCurrency(data.get("currency") || currentCurrency || "AED");
    var budgetRaw = data.get("budget") || "";
    var budget = budgetRaw;
    var budgetAed = "";
    var budgetEl = form.querySelector("[name=budget]");
    var opt = budgetEl && budgetEl.options && budgetEl.options[budgetEl.selectedIndex];
    if (opt && opt.getAttribute("data-budget") && fx) {
      var kind = opt.getAttribute("data-budget");
      var min = opt.getAttribute("data-aed-min");
      var max = opt.getAttribute("data-aed-max");
      var aedAmt = opt.getAttribute("data-aed");
      budget = fx.formatBudget(kind, min ? parseFloat(min) : null, max ? parseFloat(max) : null, aedAmt ? parseFloat(aedAmt) : null, currency, "en");
      budgetAed = fx.formatBudget(kind, min ? parseFloat(min) : null, max ? parseFloat(max) : null, aedAmt ? parseFloat(aedAmt) : null, "AED", "en");
    } else if (budgetRaw === "not-sure" || budgetRaw === "Not sure yet") {
      budget = "Not sure yet";
      budgetAed = "Not sure yet";
    }
    if (isCommunity && (budgetRaw === "Otro" || budgetRaw === "other")) {
      var extra = (data.get("budget_other") || "").trim();
      budget = extra ? ("Otro: " + extra) : "Otro";
      budgetAed = budget;
    }
    if (budgetAed && currency !== "AED" && budget !== "Not sure yet" && budget !== "Otro" && budget.indexOf("Otro:") !== 0) {
      budget = budget + " (AED: " + budgetAed + ")";
    }
    var payload = {
      from_name: (data.get("name") || "").trim(),
      phone: formPhoneValue(form) || (isCommunity ? "No indicado (solicitud de comunidad)" : (data.get("phone") || "").trim()),
      from_email: (data.get("email") || "").trim(),
      budget: budget,
      currency: currency,
      budget_aed: budgetAed,
      area: isCommunity ? (data.get("timeline") || "") : (data.get("area") || ""),
      project: isCommunity ? "Comunidad inversores hispanos" : ((data.get("project") || "").trim() || "Not specified"),
      consent: isCommunity ? "Yes, contact me about this community request" : "Yes, contact me about this enquiry",
      page: location.href,
      reply_to: (data.get("email") || "").trim() || "jesus@jm-realtor.com"
    };
    if (isCommunity) {
      payload.source = "Comunidad inversores hispanos";
      payload.timeline = data.get("timeline") || "";
      payload.subject = "Solicitud comunidad inversores hispanos — " + payload.from_name;
      payload.reply_lang = "es";
      payload.reply_lang_label = "Español";
      payload.language = "Idioma: Español";
      payload.idioma = "Español";
    } else {
      var rl = (data.get("reply_lang") || "").toLowerCase();
      if (rl !== "es") rl = "en";
      payload.reply_lang = rl;
      payload.reply_lang_label = rl === "es" ? "Español" : "English";
      payload.language = rl === "es" ? "Idioma de respuesta: Español" : "Reply language: English";
    }
    payload.lead_type_key = leadTypeKeyFromForm(form);
    if (payload.lead_type_key === "community" && !isCommunity) {
      payload.source = "Comunidad inversores hispanos";
    }
    if (payload.lead_type_key === "project") {
      var pname = formProjectName(form);
      if (pname) payload.project = pname;
    }
    payload.lead_type = leadTypeLabelFor(
      payload.lead_type_key,
      payload.project && payload.project !== "Not specified" ? payload.project : formProjectName(form)
    );
    return payload;
  }

  function enhanceLeadForm(form) {
    var isCommunity = form.classList.contains("community-form");
    enhanceLeadTypeField(form);
    var submit = form.querySelector("[type=submit]");
    if (submit && !form.querySelector(".form-send-row")) {
      var row = document.createElement("div");
      row.className = "form-send-row";
      submit.parentNode.insertBefore(row, submit);
      row.appendChild(submit);
      if (isCommunity) {
        submit.classList.remove("btn-wa");
        submit.classList.add("btn-gold");
        submit.textContent = "Solicitar acceso por correo";
      } else {
        submit.textContent = formLabel("Send by email");
      }
      var waBtn = document.createElement("button");
      waBtn.type = "button";
      waBtn.className = "btn btn-wa";
      waBtn.setAttribute("data-wa-send", "true");
      waBtn.textContent = isCommunity ? "Solicitar acceso por WhatsApp" : formLabel("Send by WhatsApp");
      row.appendChild(waBtn);
    }
    if (isCommunity) {
      form.setAttribute("data-lang-lock", "es");
      var suc = form.querySelector(".form-success p");
      if (suc) suc.textContent = "Gracias, revisaremos tu solicitud y te enviaremos el acceso por email/WhatsApp pronto.";
      var note = form.querySelector(".form-note");
      if (note) note.textContent = "Tu solicitud se envía por correo a Jesús. El acceso no es automático.";
    } else if (!form.querySelector("[name=reply_lang]")) {
      var field = document.createElement("fieldset");
      field.className = "reply-lang";
      var legend = document.createElement("legend");
      legend.textContent = formLabel("Which language should we reply in?");
      field.appendChild(legend);
      var def = currentLang() === "es" ? "es" : "en";
      [["en", "English"], ["es", "Español"]].forEach(function (pair) {
        var lab = document.createElement("label");
        lab.className = "choice";
        var inp = document.createElement("input");
        inp.type = "radio";
        inp.name = "reply_lang";
        inp.value = pair[0];
        if (pair[0] === def) inp.checked = true;
        inp.required = true;
        lab.appendChild(inp);
        lab.appendChild(document.createTextNode(" " + pair[1]));
        field.appendChild(lab);
      });
      var sendRow = form.querySelector(".form-send-row");
      if (sendRow) form.insertBefore(field, sendRow);
      else form.appendChild(field);
    }
    var success = form.querySelector(".form-success");
    if (success && !success.querySelector("[data-wa-continue]")) {
      var cont = document.createElement("a");
      cont.className = "btn btn-wa";
      cont.setAttribute("data-wa-continue", "");
      cont.href = "https://wa.me/" + WHATSAPP_NUMBER;
      cont.textContent = isCommunity ? "Seguir por WhatsApp" : formLabel("Continue on WhatsApp");
      success.appendChild(cont);
    }
    // Duplicate WhatsApp button under the error was removed; the send-row button remains.
  }

  function leadFormIsValid(form) {
    var error = form.querySelector(".form-error");
    var success = form.querySelector(".form-success");
    var fallback = form.querySelector("[data-wa-fallback]");
    if (error) error.hidden = true;
    if (fallback) fallback.hidden = true;
    if (success) success.hidden = true;
    syncProjectRequired(form);
    if (!form.checkValidity()) {
      form.reportValidity();
      return false;
    }
    var data = new FormData(form);
    if ((data.get("company_website") || "").trim()) {
      if (success) success.hidden = false;
      form.querySelectorAll("input, select, textarea, button").forEach(function (el) {
        if (!el.closest(".form-success")) el.disabled = true;
      });
      return false;
    }
    return true;
  }

  function showLeadSuccess(form, payload) {
    var success = form.querySelector(".form-success");
    var error = form.querySelector(".form-error");
    var fallback = form.querySelector("[data-wa-fallback]");
    if (error) error.hidden = true;
    if (fallback) fallback.hidden = true;
    if (success) {
      var link = success.querySelector("[data-wa-continue]");
      if (link) link.href = whatsappLeadUrl(payload);
      success.hidden = false;
    }
    form.reset();
    syncProjectRequired(form);
    if (form.classList.contains("community-form")) form.classList.add("is-sent");
    var defLang = form.querySelector("[name=reply_lang][value='" + (currentLang() === "es" ? "es" : "en") + "']");
    if (defLang) defLang.checked = true;
  }

  function showLeadError(form, payload) {
    var error = form.querySelector(".form-error");
    var fallback = form.querySelector("[data-wa-fallback]");
    var fail = form.classList.contains("community-form")
      ? "No se pudo enviar el correo. Puedes enviar los mismos datos por WhatsApp o llamar al +971 52 625 9218."
      : "The email could not be sent. You can send the same details by WhatsApp, or call +971 52 625 9218.";
    if (error) {
      error.hidden = false;
      error.textContent = form.classList.contains("community-form") ? fail : formLabel(fail);
    }
    if (fallback) {
      fallback.hidden = true;
    }
  }

  document.querySelectorAll("form.lead-form").forEach(function (form) {
    enhanceLeadForm(form);
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      if (!leadFormIsValid(form)) return;
      var payload = buildLeadPayload(form);
      var button = form.querySelector("[type=submit]");
      var waHref = whatsappLeadUrl(payload);
      var link = form.querySelector("[data-wa-continue]");
      var fallback = form.querySelector("[data-wa-fallback]");
      if (link) link.href = waHref;
      if (fallback) fallback.href = waHref;
      if (button) button.disabled = true;
      sendViaEmailJs(EMAILJS_LEAD_TEMPLATE, emailJsPayload(payload)).then(function () {
        track("lead_form_submitted");
        showLeadSuccess(form, payload);
      }).catch(function (err) {
        if (typeof console !== "undefined" && console.warn) {
          console.warn("EmailJS lead send failed", err && err.status, err && err.body ? err.body : err);
        }
        showLeadError(form, payload);
      }).then(function () {
        if (button) button.disabled = false;
      });
    });
    form.addEventListener("click", function (event) {
      var waBtn = event.target.closest && event.target.closest("[data-wa-send]");
      if (!waBtn || !form.contains(waBtn)) return;
      event.preventDefault();
      if (!leadFormIsValid(form)) return;
      var payload = buildLeadPayload(form);
      track("whatsapp_click");
      openWhatsApp(payload);
    });
  });

  document.querySelectorAll("form.community-form").forEach(function (form) {
    var budget = form.querySelector("[name=budget]");
    var otherWrap = form.querySelector("[data-budget-other]");
    var otherInput = form.querySelector("[name=budget_other]");
    function syncOther() {
      var show = !!(budget && budget.value === "Otro");
      if (otherWrap) otherWrap.hidden = !show;
      if (otherInput) {
        otherInput.required = show;
        if (!show) otherInput.value = "";
      }
    }
    if (budget) budget.addEventListener("change", syncOther);
    syncOther();
  });

  (function bindSeminarForm() {
    var form = document.getElementById("registration-form");
    if (!form) return;
    var btn = document.getElementById("submit-btn") || form.querySelector("[type=submit]");
    var ok = document.getElementById("success-message");
    var err = document.getElementById("error-message");
    if (btn && !form.querySelector(".form-send-row")) {
      var row = document.createElement("div");
      row.className = "form-send-row";
      btn.parentNode.insertBefore(row, btn);
      row.appendChild(btn);
      btn.textContent = formLabel("Send by email");
      var waBtn = document.createElement("button");
      waBtn.type = "button";
      waBtn.className = "btn btn-wa";
      waBtn.setAttribute("data-wa-send", "true");
      waBtn.id = "seminar-wa-btn";
      waBtn.textContent = formLabel("Send by WhatsApp");
      row.appendChild(waBtn);
    }
    // No duplicate WhatsApp button under seminar errors.
    function seminarPayload() {
      var venueEl = form.querySelector('input[name="venue"]:checked');
      var incomeInput = form.querySelector('input[name="income"]:checked');
      var currencyEl = form.querySelector('input[name="currency"]');
      var currency = normalizeCurrency((currencyEl && currencyEl.value) || currentCurrency || "AED");
      var income = incomeInput ? incomeInput.value : "";
      var incomeAed = income;
      if (incomeInput && incomeInput.getAttribute("data-income") && fx) {
        var kind = incomeInput.getAttribute("data-income");
        var aedAmt = parseFloat(incomeInput.getAttribute("data-aed") || "0");
        income = fx.formatIncome(kind, aedAmt, currency, "en");
        incomeAed = fx.formatIncome(kind, aedAmt, "AED", "en");
        if (currency !== "AED") income = income + " (AED: " + incomeAed + ")";
      }
      var name = (form.user_name && form.user_name.value || "").trim();
      var email = (form.user_email && form.user_email.value || "").trim();
      var phone = formPhoneValue(form) || (form.user_phone && form.user_phone.value || "").trim();
      return {
        kind: "seminar",
        lead_type_key: "seminar",
        lead_type: LEAD_TYPE_SEMINAR,
        from_name: name,
        name: name,
        phone: phone,
        from_email: email,
        email: email,
        income: income,
        currency: currency,
        income_aed: incomeAed,
        budget: income,
        budget_aed: incomeAed,
        seminar_title: "How to make wealth through UAE Real Estate",
        seminar_date: "[Date & time TBC]",
        seminar_venue: venueEl ? venueEl.value : "",
        page: location.href,
        reply_to: email || "jesus@jm-realtor.com"
      };
    }
    function seminarValid() {
      if (ok) ok.hidden = true;
      if (err) err.hidden = true;
      var fallback = form.querySelector("[data-wa-fallback]");
      if (fallback) fallback.hidden = true;
      if (!form.checkValidity()) {
        form.reportValidity();
        return false;
      }
      return true;
    }
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      event.stopImmediatePropagation();
      if (!seminarValid()) return;
      var params = seminarPayload();
      if (btn) btn.disabled = true;
      var notify = emailJsPayload(params);
      sendViaEmailJs(EMAILJS_SEMINAR_NOTIFY, notify).then(function () {
        return sendViaEmailJs(EMAILJS_SEMINAR_CONFIRM, {
          name: params.name,
          email: params.from_email,
          phone: params.phone,
          income: params.income,
          currency: params.currency,
          income_aed: params.income_aed,
          seminar_title: params.seminar_title,
          seminar_date: params.seminar_date,
          seminar_venue: params.seminar_venue,
          reply_to: "jesus@jm-realtor.com"
        }).catch(function () { return null; });
      }).then(function () {
        track("lead_form_submitted");
        if (ok) {
          ok.hidden = false;
          ok.textContent = formLabel("Thank you. Your details were emailed to Jesús.");
        }
        form.reset();
      }).catch(function (sendErr) {
        if (typeof console !== "undefined" && console.warn) {
          console.warn("EmailJS seminar send failed", sendErr && sendErr.status, sendErr && sendErr.body ? sendErr.body : sendErr);
        }
        if (err) {
          err.hidden = false;
          err.textContent = formLabel("The email could not be sent. You can send the same details by WhatsApp, or call +971 52 625 9218.");
        }
        var fallback = form.querySelector("[data-wa-fallback]");
        if (fallback) fallback.hidden = true;
      }).then(function () {
        if (btn) btn.disabled = false;
      });
    });
    form.addEventListener("click", function (event) {
      var waBtn = event.target.closest && event.target.closest("[data-wa-send]");
      if (!waBtn || !form.contains(waBtn)) return;
      event.preventDefault();
      if (!seminarValid()) return;
      var params = seminarPayload();
      track("whatsapp_click");
      openWhatsApp(params);
    });
  })();

  var grid = document.getElementById("projects-grid");
  if (grid) {
    var buttons = document.querySelectorAll("[data-filter]");
    var areaSelect = document.getElementById("location-select");
    var cityButtons = document.querySelectorAll("[data-city-filter]");
    var empty = document.getElementById("projects-empty");
    var params = new URLSearchParams(window.location.search);
    function press(list, attr, value) {
      list.forEach(function (button) {
        button.setAttribute("aria-pressed", button.getAttribute(attr) === value ? "true" : "false");
      });
    }
    if (params.get("city")) press(cityButtons, "data-city-filter", params.get("city"));
    if (params.get("view") === "launches") press(buttons, "data-filter", "launches");
    if (params.get("area") && areaSelect) areaSelect.value = params.get("area");
    function applyFilters() {
      var status = "all";
      buttons.forEach(function (button) {
        if (button.getAttribute("aria-pressed") === "true") status = button.getAttribute("data-filter");
      });
      var city = "all";
      cityButtons.forEach(function (button) {
        if (button.getAttribute("aria-pressed") === "true") city = button.getAttribute("data-city-filter");
      });
      var place = areaSelect ? areaSelect.value : "all";
      var shown = 0;
      grid.querySelectorAll("[data-status]").forEach(function (card) {
        var cardStatus = card.getAttribute("data-status");
        var launch = card.getAttribute("data-launch") === "yes";
        var okStatus = status === "all" || (status === "launches" ? launch : cardStatus === status);
        var okCity = city === "all" || card.getAttribute("data-city") === city;
        var okPlace = place === "all" || card.getAttribute("data-area") === place || card.getAttribute("data-location") === place;
        var visible = okStatus && okCity && okPlace;
        card.hidden = !visible;
        if (visible) shown += 1;
      });
      if (empty) empty.hidden = shown !== 0;
      // Hide area sub-groups, area guides, area cards and city blocks left with no visible project.
      grid.querySelectorAll(".area-sub, .area-section, .city-block").forEach(function (group) {
        var any = Array.prototype.some.call(group.querySelectorAll("[data-status]"), function (card) { return !card.hidden; });
        group.hidden = !any;
      });
      grid.querySelectorAll("[data-area-card]").forEach(function (link) {
        var section = grid.querySelector('[data-area-section="' + link.getAttribute("data-area-card") + '"]');
        link.hidden = !section || section.hidden;
      });
    }
    buttons.forEach(function (button) {
      button.addEventListener("click", function () {
        press(buttons, "data-filter", button.getAttribute("data-filter"));
        applyFilters();
      });
    });
    cityButtons.forEach(function (button) {
      button.addEventListener("click", function () {
        press(cityButtons, "data-city-filter", button.getAttribute("data-city-filter"));
        applyFilters();
      });
    });
    if (areaSelect) areaSelect.addEventListener("change", applyFilters);
    applyFilters();
  }

  // Image slider: native horizontal scroll with snap (swipe on touch), buttons, thumbs and arrow keys.
  document.querySelectorAll("[data-slider]").forEach(function (slider) {
    var viewport = slider.querySelector(".project-slider__viewport");
    var slides = slider.querySelectorAll(".project-slider__slide");
    var prev = slider.querySelector("[data-slider-prev]");
    var next = slider.querySelector("[data-slider-next]");
    var count = slider.querySelector("[data-slider-count]");
    var dots = slider.querySelectorAll(".project-slider__dots span");
    var thumbs = slider.querySelectorAll("[data-slider-go]");
    if (!viewport || slides.length < 2) return;
    var index = 0;
    function go(i) {
      i = Math.max(0, Math.min(slides.length - 1, i));
      viewport.scrollTo({ left: i * viewport.clientWidth, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    }
    function paint() {
      if (count) count.setAttribute("data-current", String(index + 1));
      if (prev) prev.disabled = index === 0;
      if (next) next.disabled = index === slides.length - 1;
      dots.forEach(function (dot, i) { dot.classList.toggle("is-on", i === index); });
      thumbs.forEach(function (thumb, i) {
        if (i === index) thumb.setAttribute("aria-current", "true");
        else thumb.removeAttribute("aria-current");
      });
    }
    var ticking = false;
    viewport.addEventListener("scroll", function () {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () {
        ticking = false;
        var i = Math.round(viewport.scrollLeft / Math.max(1, viewport.clientWidth));
        if (i !== index) { index = i; paint(); }
      });
    }, { passive: true });
    if (prev) prev.addEventListener("click", function (event) { event.preventDefault(); go(index - 1); });
    if (next) next.addEventListener("click", function (event) { event.preventDefault(); go(index + 1); });
    thumbs.forEach(function (thumb) {
      thumb.addEventListener("click", function () { go(Number(thumb.getAttribute("data-slider-go"))); });
    });
    viewport.addEventListener("keydown", function (event) {
      if (event.key === "ArrowRight") { event.preventDefault(); go(index + 1); }
      else if (event.key === "ArrowLeft") { event.preventDefault(); go(index - 1); }
      else if (event.key === "Home") { event.preventDefault(); go(0); }
      else if (event.key === "End") { event.preventDefault(); go(slides.length - 1); }
    });
    window.addEventListener("resize", function () { viewport.scrollLeft = index * viewport.clientWidth; });
    paint();
  });

  var floatBtn = document.getElementById("wa-float");
  function placeFloat() {
    if (!floatBtn) return;
    var navOpen = document.body.classList.contains("nav-open");
    if (navOpen) {
      floatBtn.hidden = true;
      return;
    }
    floatBtn.hidden = false;
    var box = floatBtn.getBoundingClientRect();
    var pad = 8;
    var cover = false;
    document.querySelectorAll("form.lead-form, a.btn, button, input, select, textarea, label").forEach(function (node) {
      if (node === floatBtn || floatBtn.contains(node)) return;
      var f = node.getBoundingClientRect();
      if (f.width < 1 || f.height < 1) return;
      var overlap = f.right > box.left - pad && f.left < box.right + pad && f.bottom > box.top - pad && f.top < box.bottom + pad;
      if (overlap) cover = true;
    });
    floatBtn.hidden = cover;
  }
  function updateFloatCopy() {
    if (!floatBtn) return;
    var heading = document.querySelector("main h1");
    var subject = heading ? heading.textContent.replace(/\s+/g, " ").trim() : document.title;
    var es = document.documentElement.lang === "es";
    var message = es
      ? "Hola Jesús, estoy viendo " + subject + " en jm-realtor.com."
      : "Hello Jesús, I am looking at " + subject + " on jm-realtor.com.";
    floatBtn.href = "https://wa.me/971526259218?text=" + encodeURIComponent(message);
    floatBtn.setAttribute("aria-label", (es ? "Chatear por WhatsApp sobre " : "Chat on WhatsApp about ") + subject);
  }
  if (floatBtn) {
    updateFloatCopy();
    placeFloat();
    window.addEventListener("scroll", placeFloat, { passive: true });
    window.addEventListener("resize", placeFloat);
  }

  // Share buttons are handled by /js/share.js (language first, then platforms).
})();
