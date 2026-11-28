(function () {
  "use strict";

  // Replace G-XXXXXXXXXX with the GA4 measurement ID. The tag stays unloaded until then.
  var GA_MEASUREMENT_ID = "G-XXXXXXXXXX";

  function gaMeasurementIdIsReal(id) {
    return typeof id === "string" && /^G-[A-Z0-9]+$/.test(id) && id !== "G-XXXXXXXXXX";
  }

  function loadGoogleAnalytics() {
    if (!gaMeasurementIdIsReal(GA_MEASUREMENT_ID)) return;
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
      if (!node.parentElement || node.parentElement.closest("script, style")) continue;
      textOriginals.push([node, node.nodeValue]);
    }
    document.querySelectorAll("[aria-label], [alt], [title], [placeholder]").forEach(function (el) {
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
      if (node.parentElement && node.parentElement.closest("[data-i18n]")) return;
      var next = phrases ? translateString(original) : null;
      node.nodeValue = next == null ? original : original.replace(original.trim(), next);
    });
    attrOriginals.forEach(function (pair) {
      if (pair[0].id === "theme-toggle") return;
      var next = phrases ? translateString(pair[2]) : null;
      pair[0].setAttribute(pair[1], next == null ? pair[2] : next);
    });
    var title = phrases ? translateString(titleOriginal) : null;
    document.title = title || titleOriginal;
  }

  function applyDict(dict) {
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
      updateFloatCopy();
    }).catch(function () {
      phrases = null;
      applyPhrases();
      applyDict(null);
      paintLang("en");
      document.documentElement.classList.remove("i18n-wait");
    });
  }

  document.querySelectorAll("[data-set-lang]").forEach(function (button) {
    button.addEventListener("click", function () {
      var chosen = button.getAttribute("data-set-lang");
      setLang(chosen, true);
      if (chosen === "en" || chosen === "es") track("language_toggle", { lang: chosen });
    });
  });

  var themeBtn = document.getElementById("theme-toggle");
  function paintThemeButton() {
    if (!themeBtn || !window.jmTheme) return;
    var mode = null;
    try { mode = localStorage.getItem("jm-theme"); } catch (e) {}
    var manual = mode === "light" || mode === "dark";
    var dark = document.documentElement.getAttribute("data-theme") === "dark";
    var es = currentLang() === "es";
    themeBtn.setAttribute("aria-pressed", mode === "dark" ? "true" : "false");
    var now = es ? (dark ? "oscuro" : "claro") : (dark ? "dark" : "light");
    var next = manual ? (mode === "light" ? "dark" : "light") : (dark ? "light" : "dark");
    var nextLabel = { light: es ? "el tema claro" : "the light theme", dark: es ? "el tema oscuro" : "the dark theme", auto: es ? "la hora local" : "the time of day" };
    var currentLabel = manual
      ? (es ? (mode === "dark" ? "Tema oscuro fijado." : "Tema claro fijado.") : (mode === "dark" ? "Dark theme is on." : "Light theme is on."))
      : (es ? "El tema sigue la hora local y ahora es " + now + "." : "Colour theme follows the local time and is currently " + now + ".");
    themeBtn.setAttribute("aria-label", currentLabel + (es ? " Activar " : " Switch to ") + nextLabel[next] + ".");
  }
  if (themeBtn) {
    themeBtn.addEventListener("click", function () {
      var mode = null;
      try { mode = localStorage.getItem("jm-theme"); } catch (e) {}
      var dark = document.documentElement.getAttribute("data-theme") === "dark";
      var next = (mode === "light" || mode === "dark") ? (mode === "light" ? "dark" : "light") : (dark ? "light" : "dark");
      try {
        if (next === "auto") localStorage.removeItem("jm-theme");
        else localStorage.setItem("jm-theme", next);
      } catch (e) {}
      var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      window.jmTheme.apply(!reduce);
      paintThemeButton();
      if (next === "light" || next === "dark") track("theme_toggle", { theme: next });
    });
  }
  if (window.jmTheme) {
    var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!reduceMotion) document.documentElement.classList.add("theme-animate");
    window.setInterval(function () {
      var mode = null;
      try { mode = localStorage.getItem("jm-theme"); } catch (e) {}
      if (mode === "light" || mode === "dark") return;
      window.jmTheme.apply(!reduceMotion);
      paintThemeButton();
    }, 120000);
    paintThemeButton();
  }

  if (currentLang() === "es") setLang("es", false);

  document.querySelectorAll(".video-facade").forEach(function (button) {
    button.addEventListener("click", function () {
      var id = button.getAttribute("data-video");
      if (!id) return;
      var title = button.getAttribute("data-title") || "Video";
      var frame = document.createElement("iframe");
      frame.className = "video-frame" + (button.classList.contains("portrait-video") ? " portrait-video" : "");
      frame.src = "https://www.youtube.com/embed/" + encodeURIComponent(id) + "?autoplay=1&rel=0";
      frame.title = title;
      frame.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
      frame.allowFullscreen = true;
      frame.setAttribute("referrerpolicy", "strict-origin-when-cross-origin");
      button.replaceWith(frame);
    });
  });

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
        var link = button.getAttribute("data-video");
        if (link) {
          video.href = link;
          video.hidden = false;
        } else {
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

  document.querySelectorAll("[data-tally-open]").forEach(function (link) {
    link.addEventListener("click", function (event) {
      event.preventDefault();
      var id = link.getAttribute("data-tally-open");
      function openForm() {
        if (window.Tally && typeof window.Tally.openPopup === "function") {
          window.Tally.openPopup(id, { emoji: { text: "👋", animation: "wave" }, autoClose: 50000 });
        } else {
          location.href = link.href;
        }
      }
      if (window.Tally) {
        openForm();
        return;
      }
      var script = document.createElement("script");
      script.src = "https://tally.so/widgets/embed.js";
      script.async = true;
      script.onload = function () { setTimeout(openForm, 60); };
      script.onerror = function () { location.href = link.href; };
      document.body.appendChild(script);
    });
  });

  var CALENDLY_URL = "https://calendly.com/jmrealtor_";
  var calendlyLoading = null;

  function loadCalendly() {
    if (window.Calendly && typeof window.Calendly.initPopupWidget === "function") {
      return Promise.resolve();
    }
    if (calendlyLoading) return calendlyLoading;
    calendlyLoading = new Promise(function (resolve, reject) {
      var css = document.createElement("link");
      css.rel = "stylesheet";
      css.href = "https://assets.calendly.com/assets/external/widget.css";
      document.head.appendChild(css);
      var script = document.createElement("script");
      script.src = "https://assets.calendly.com/assets/external/widget.js";
      script.async = true;
      script.onload = function () { resolve(); };
      script.onerror = function () {
        calendlyLoading = null;
        reject(new Error("calendly"));
      };
      document.body.appendChild(script);
    });
    return calendlyLoading;
  }

  document.querySelectorAll(".js-calendly").forEach(function (link) {
    link.href = CALENDLY_URL;
    link.addEventListener("click", function (event) {
      if (!/^https?:\/\//i.test(CALENDLY_URL)) {
        event.preventDefault();
        return;
      }
      event.preventDefault();
      track("calendly_click");
      loadCalendly().then(function () {
        if (window.Calendly && typeof window.Calendly.initPopupWidget === "function") {
          window.Calendly.initPopupWidget({ url: CALENDLY_URL });
          return;
        }
        location.href = CALENDLY_URL;
      }).catch(function () {
        location.href = CALENDLY_URL;
      });
    });
  });

  var EMAILJS_PUBLIC_KEY = "vzVUbtkPjvHWfrKma";
  var EMAILJS_SERVICE_ID = "service_23h1tzg";
  var EMAILJS_LEAD_TEMPLATE = "template_lead_register";
  var emailjsReady = null;

  function loadEmailJs() {
    if (window.emailjs) {
      window.emailjs.init(EMAILJS_PUBLIC_KEY);
      return Promise.resolve();
    }
    if (emailjsReady) return emailjsReady;
    emailjsReady = new Promise(function (resolve, reject) {
      var script = document.createElement("script");
      script.src = "https://cdn.jsdelivr.net/npm/@emailjs/browser@3/dist/email.min.js";
      script.async = true;
      script.onload = function () {
        window.emailjs.init(EMAILJS_PUBLIC_KEY);
        resolve();
      };
      script.onerror = function () { reject(new Error("emailjs")); };
      document.body.appendChild(script);
    });
    return emailjsReady;
  }

  function whatsappLeadUrl(data) {
    var lines = [
      "Hello Jesús, I just registered my interest on jm-realtor.com.",
      "Name: " + (data.from_name || ""),
      "Phone: " + (data.phone || ""),
      "Email: " + (data.from_email || ""),
      "Budget: " + (data.budget || ""),
      "Area: " + (data.area || ""),
      "Project: " + (data.project || "")
    ];
    return "https://wa.me/971526259218?text=" + encodeURIComponent(lines.join("\n"));
  }

  document.querySelectorAll("form.lead-form").forEach(function (form) {
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var error = form.querySelector(".form-error");
      var success = form.querySelector(".form-success");
      if (error) error.hidden = true;
      if (!form.checkValidity()) {
        form.reportValidity();
        return;
      }
      var data = new FormData(form);
      if ((data.get("company_website") || "").trim()) {
        if (success) success.hidden = false;
        form.querySelectorAll("input, select, textarea, button").forEach(function (el) {
          if (!el.closest(".form-success")) el.disabled = true;
        });
        return;
      }
      var isCommunity = form.classList.contains("community-form");
      var budget = data.get("budget") || "";
      if (isCommunity && budget === "Otro") {
        var extra = (data.get("budget_other") || "").trim();
        budget = extra ? ("Otro: " + extra) : "Otro";
      }
      var payload = {
        from_name: (data.get("name") || "").trim(),
        phone: isCommunity ? "Not provided (community request)" : (data.get("phone") || "").trim(),
        from_email: (data.get("email") || "").trim(),
        budget: budget,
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
      }
      var button = form.querySelector("[type=submit]");
      if (button) button.disabled = true;
      loadEmailJs().then(function () {
        return window.emailjs.send(EMAILJS_SERVICE_ID, EMAILJS_LEAD_TEMPLATE, payload);
      }).then(function () {
        track("lead_form_submitted");
        if (success) {
          var link = success.querySelector("[data-wa-continue]");
          if (link) link.href = whatsappLeadUrl(payload);
          success.hidden = false;
        }
        form.reset();
        if (isCommunity) form.classList.add("is-sent");
      }).catch(function () {
        if (error) {
          error.hidden = false;
          var fail = "The email could not be sent. Please use WhatsApp or call +971 52 625 9218.";
          error.textContent = translateString(fail) || fail;
        }
      }).then(function () {
        if (button) button.disabled = false;
      });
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

  document.querySelectorAll("[data-share]").forEach(function (button) {
    button.addEventListener("click", function () {
      var url = button.getAttribute("data-share") || location.href;
      var title = document.title;
      if (navigator.share) {
        navigator.share({ title: title, url: url }).catch(function () {});
        return;
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(function () {
          var previous = button.textContent;
          button.textContent = translateString("Link copied") || "Link copied";
          setTimeout(function () { button.textContent = previous; }, 1600);
        });
      }
    });
  });
})();
