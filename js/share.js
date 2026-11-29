(function () {
  "use strict";

  var ORIGIN = "https://jm-realtor.com";
  var STR = {
    en: {
      share: "Share",
      sharePage: "Share this page",
      shareCommunity: "Share this community",
      shareProject: "Share this project",
      langTitle: "Which language do you want to share in?",
      langHint: "The message and the link will be in the language you choose.",
      english: "English",
      spanish: "Español",
      platformsTitle: "Share",
      native: "Share via…",
      changeLang: "Change language",
      close: "Close",
      copy: "Copy link",
      copied: "Link copied",
      instagramHint: "Link copied, paste it in Instagram",
      tiktokHint: "Link copied, paste it in TikTok",
      whatsapp: "WhatsApp",
      facebook: "Facebook",
      x: "X",
      telegram: "Telegram",
      linkedin: "LinkedIn",
      email: "Email",
      instagram: "Instagram",
      tiktok: "TikTok",
      communityTitle: "Spanish-speaking investors community | JM Realtor",
      communityText: "Join the private WhatsApp community for Spanish-speaking investors in the UAE, led by Jesús."
    },
    es: {
      share: "Compartir",
      sharePage: "Compartir esta página",
      shareCommunity: "Compartir esta comunidad",
      shareProject: "Compartir este proyecto",
      langTitle: "¿En qué idioma quieres compartir?",
      langHint: "El mensaje y el enlace saldrán en el idioma que elijas.",
      english: "English",
      spanish: "Español",
      platformsTitle: "Compartir",
      native: "Compartir desde el dispositivo",
      changeLang: "Cambiar idioma",
      close: "Cerrar",
      copy: "Copiar enlace",
      copied: "Enlace copiado",
      instagramHint: "Enlace copiado, pégalo en Instagram",
      tiktokHint: "Enlace copiado, pégalo en TikTok",
      whatsapp: "WhatsApp",
      facebook: "Facebook",
      x: "X",
      telegram: "Telegram",
      linkedin: "LinkedIn",
      email: "Correo",
      instagram: "Instagram",
      tiktok: "TikTok",
      communityTitle: "Comunidad de inversores de habla hispana | JM Realtor",
      communityText: "Únete a la comunidad privada de WhatsApp de Jesús para inversores de habla hispana en EAU."
    }
  };

  var phrases = null;
  var phrasesLoading = null;
  var panel = null;
  var lastTrigger = null;
  var currentBtn = null;
  var shareLang = "en";
  var step = "lang";

  function pageLang() {
    return document.documentElement.lang === "es" ? "es" : "en";
  }

  function ui(key) {
    var pack = STR[pageLang()] || STR.en;
    return pack[key] || STR.en[key] || key;
  }

  function pack(lang) {
    return STR[lang] || STR.en;
  }

  function loadPhrases() {
    if (phrases) return Promise.resolve(phrases);
    if (phrasesLoading) return phrasesLoading;
    phrasesLoading = fetch("/locales/es/phrases.json")
      .then(function (res) { return res.ok ? res.json() : {}; })
      .then(function (data) { phrases = data || {}; return phrases; })
      .catch(function () { phrases = {}; return phrases; });
    return phrasesLoading;
  }

  function translate(value) {
    if (!value || !phrases) return value;
    var key = String(value).replace(/\s+/g, " ").trim();
    return phrases[key] || value;
  }

  function isHomePath(pathname) {
    return pathname === "/" || pathname === "/index.html" || pathname === "/es/" || pathname === "/es/index.html" || pathname === "/es";
  }

  function absoluteUrl(pathOrUrl) {
    if (!pathOrUrl) return ORIGIN + "/";
    if (/^https?:\/\//i.test(pathOrUrl)) {
      try {
        var abs = new URL(pathOrUrl);
        abs.protocol = "https:";
        abs.host = "jm-realtor.com";
        return abs.href;
      } catch (e) {
        return pathOrUrl;
      }
    }
    if (pathOrUrl.charAt(0) === "#") {
      return ORIGIN + (isHomePath(location.pathname) ? (pageLang() === "es" || shareLang === "es" ? "/es/" : "/") : location.pathname) + pathOrUrl;
    }
    try {
      return new URL(pathOrUrl, ORIGIN + "/").href.replace("https://www.jm-realtor.com", ORIGIN);
    } catch (e) {
      return ORIGIN + (pathOrUrl.charAt(0) === "/" ? pathOrUrl : "/" + pathOrUrl);
    }
  }

  function cleanUrl(url) {
    try {
      var u = new URL(url, ORIGIN);
      u.searchParams.delete("v");
      if (u.hostname === "www.jm-realtor.com") u.hostname = "jm-realtor.com";
      u.hash = u.hash;
      return u.href;
    } catch (e) {
      return url;
    }
  }

  function spanishUrlFor(url) {
    try {
      var u = new URL(url, ORIGIN);
      var path = u.pathname;
      if (isHomePath(path) || path === "") {
        u.pathname = "/es/";
        if (u.hostname === "www.jm-realtor.com") u.hostname = "jm-realtor.com";
        return u.href;
      }
      if (path.indexOf("/es/") === 0) return u.href;
    } catch (e) {}
    return url;
  }

  function payload(btn, lang) {
    var kind = (btn && (btn.getAttribute("data-share-kind") || btn.getAttribute("data-jm-share"))) || "page";
    var title, text, url;
    if (lang === "es") {
      title = (btn && (btn.getAttribute("data-share-title-es") || "")) || "";
      text = (btn && (btn.getAttribute("data-share-text-es") || "")) || "";
      url = (btn && (btn.getAttribute("data-share-url-es") || btn.getAttribute("data-share-path-es") || "")) || "";
    }
    title = title || (btn && btn.getAttribute("data-share-title")) || "";
    text = text || (btn && btn.getAttribute("data-share-text")) || "";
    url = url || (btn && (btn.getAttribute("data-share-url") || btn.getAttribute("data-share-path"))) || "";

    if (kind === "community") {
      title = title || pack(lang).communityTitle;
      text = text || pack(lang).communityText;
      if (!url) url = lang === "es" ? ORIGIN + "/es/#comunidad" : ORIGIN + "/#comunidad";
    }

    if (!title) {
      var h1 = document.querySelector("main h1");
      title = (h1 && h1.textContent.replace(/\s+/g, " ").trim()) || document.title;
    }
    if (!text) {
      var meta = document.querySelector('meta[name="description"]');
      text = meta ? meta.getAttribute("content") || "" : "";
    }
    if (!url) {
      var canonical = document.querySelector('link[rel="canonical"], meta[property="og:url"]');
      url = (canonical && (canonical.getAttribute("href") || canonical.getAttribute("content"))) || location.href;
    }

    url = cleanUrl(absoluteUrl(url));
    if (lang === "es") url = cleanUrl(spanishUrlFor(url));

    if (lang === "es") {
      title = translate(title);
      text = translate(text);
    }

    title = String(title).replace(/\s+/g, " ").trim();
    text = String(text).replace(/\s+/g, " ").trim();
    var body = [title, text, url].filter(Boolean).join("\n");
    return { title: title, text: text, url: url, body: body, kind: kind };
  }

  function copySync(text) {
    try {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.cssText = "position:fixed;left:-9999px;top:0";
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      var ok = document.execCommand("copy");
      document.body.removeChild(ta);
      if (ok) return true;
    } catch (e) {}
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).catch(function () {});
    }
    return false;
  }

  function showToast(message) {
    var el = document.getElementById("jm-share-toast");
    if (!el) {
      el = document.createElement("div");
      el.id = "jm-share-toast";
      el.className = "jm-share-toast";
      el.setAttribute("role", "status");
      el.setAttribute("aria-live", "polite");
      document.body.appendChild(el);
    }
    el.textContent = message;
    el.classList.add("is-on");
    clearTimeout(showToast._t);
    showToast._t = setTimeout(function () { el.classList.remove("is-on"); }, 2800);
  }

  function iconShare() {
    return '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="currentColor" d="M18 8a3 3 0 1 0-2.83-4H15a3 3 0 0 0 .2 1.09L8.7 8.3A3 3 0 0 0 6 8a3 3 0 1 0 2.83 4h.07a3 3 0 0 0-.2-1.09l6.5-3.2A3 3 0 0 0 15 8h.17A3 3 0 0 0 18 8zm-12 6a1 1 0 1 1 0-2 1 1 0 0 1 0 2zm12-8a1 1 0 1 1 0-2 1 1 0 0 1 0 2zm0 12a3 3 0 0 0-2.83 2h-.17a3 3 0 0 0 .2-1.09l-6.5-3.2A3 3 0 0 0 8.83 16H8.76A3 3 0 1 0 6 18a3 3 0 0 0 2.83-2h.17a3 3 0 0 0-.2 1.09l6.5 3.2A3 3 0 0 0 15.17 18H15.24A3 3 0 1 0 18 16z"/></svg>';
  }

  function ensurePanel() {
    if (panel) return panel;
    panel = document.createElement("div");
    panel.id = "jm-share-overlay";
    panel.className = "jm-share-overlay";
    panel.hidden = true;
    panel.innerHTML =
      '<div class="jm-share-panel" role="dialog" aria-modal="true" aria-labelledby="jm-share-title" tabindex="-1">' +
        '<div class="jm-share-head">' +
          '<h2 id="jm-share-title" class="jm-share-title"></h2>' +
          '<button type="button" class="jm-share-close" data-share-close aria-label=""></button>' +
        '</div>' +
        '<div class="jm-share-step" data-share-step="lang">' +
          '<p class="jm-share-hint" data-share-lang-hint></p>' +
          '<div class="jm-share-langs" role="group">' +
            '<button type="button" class="btn btn-ghost jm-share-lang" data-set-share-lang="en">English</button>' +
            '<button type="button" class="btn btn-ghost jm-share-lang" data-set-share-lang="es">Español</button>' +
          '</div>' +
        '</div>' +
        '<div class="jm-share-step" data-share-step="apps" hidden>' +
          '<button type="button" class="btn btn-gold jm-share-native" data-share-native hidden></button>' +
          '<ul class="jm-share-apps"></ul>' +
          '<button type="button" class="jm-share-back" data-share-back></button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(panel);

    panel.addEventListener("click", function (event) {
      if (event.target === panel || event.target.closest("[data-share-close]")) {
        event.preventDefault();
        closePanel();
        return;
      }
      var langBtn = event.target.closest("[data-set-share-lang]");
      if (langBtn) {
        event.preventDefault();
        chooseLang(langBtn.getAttribute("data-set-share-lang"));
        return;
      }
      if (event.target.closest("[data-share-back]")) {
        event.preventDefault();
        showLangStep();
        return;
      }
      if (event.target.closest("[data-share-native]")) {
        event.preventDefault();
        nativeShare();
        return;
      }
      var app = event.target.closest("[data-share-app]");
      if (app) {
        var id = app.getAttribute("data-share-app");
        if (id === "copy" || id === "instagram" || id === "tiktok") {
          event.preventDefault();
          handleApp(id, app);
        }
      }
    });

    document.addEventListener("keydown", function (event) {
      if (panel.hidden) return;
      if (event.key === "Escape") {
        event.preventDefault();
        closePanel();
        return;
      }
      if (event.key === "Tab") trapFocus(event);
    });
    return panel;
  }

  function focusables() {
    return Array.prototype.slice.call(panel.querySelectorAll('button, [href], [tabindex]:not([tabindex="-1"])')).filter(function (el) {
      return !el.hidden && !el.closest("[hidden]");
    });
  }

  function trapFocus(event) {
    var list = focusables();
    if (!list.length) return;
    var first = list[0];
    var last = list[list.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  function renderLangStep() {
    var title = panel.querySelector("#jm-share-title");
    var hint = panel.querySelector("[data-share-lang-hint]");
    var close = panel.querySelector("[data-share-close]");
    title.textContent = ui("langTitle");
    hint.textContent = ui("langHint");
    close.setAttribute("aria-label", ui("close"));
    close.textContent = "×";
    panel.querySelectorAll("[data-set-share-lang]").forEach(function (btn) {
      var on = btn.getAttribute("data-set-share-lang") === shareLang;
      btn.classList.toggle("is-on", on);
      btn.setAttribute("aria-pressed", on ? "true" : "false");
    });
    panel.querySelector('[data-share-step="lang"]').hidden = false;
    panel.querySelector('[data-share-step="apps"]').hidden = true;
    step = "lang";
  }

  function appItems(data) {
    var enc = encodeURIComponent;
    var body = data.body;
    var mailBody = data.title + "\n\n" + (data.text ? data.text + "\n\n" : "") + data.url;
    return [
      { id: "whatsapp", href: "https://wa.me/?text=" + enc(body), label: ui("whatsapp") },
      { id: "facebook", href: "https://www.facebook.com/sharer/sharer.php?u=" + enc(data.url), label: ui("facebook") },
      { id: "x", href: "https://twitter.com/intent/tweet?text=" + enc(data.title) + "&url=" + enc(data.url), label: ui("x") },
      { id: "telegram", href: "https://t.me/share/url?url=" + enc(data.url) + "&text=" + enc(data.title + (data.text ? "\n" + data.text : "")), label: ui("telegram") },
      { id: "linkedin", href: "https://www.linkedin.com/sharing/share-offsite/?url=" + enc(data.url), label: ui("linkedin") },
      { id: "email", href: "mailto:?subject=" + enc(data.title) + "&body=" + enc(mailBody), label: ui("email") },
      { id: "copy", href: "#", label: ui("copy") },
      { id: "instagram", href: "https://www.instagram.com/", label: ui("instagram") },
      { id: "tiktok", href: "https://www.tiktok.com/", label: ui("tiktok") }
    ];
  }

  function renderApps() {
    var data = payload(currentBtn, shareLang);
    var title = panel.querySelector("#jm-share-title");
    title.textContent = ui("platformsTitle");
    panel.querySelector("[data-share-back]").textContent = ui("changeLang");
    var nativeBtn = panel.querySelector("[data-share-native]");
    var canNative = typeof navigator.share === "function";
    nativeBtn.hidden = !canNative;
    nativeBtn.textContent = ui("native");
    var list = panel.querySelector(".jm-share-apps");
    list.innerHTML = appItems(data).map(function (item) {
      if (item.id === "copy" || item.id === "instagram" || item.id === "tiktok") {
        return '<li><button type="button" class="jm-share-app" data-share-app="' + item.id + '">' + item.label + "</button></li>";
      }
      return '<li><a class="jm-share-app" data-share-app="' + item.id + '" href="' + item.href.replace(/"/g, "&quot;") + '" target="_blank" rel="noopener noreferrer">' + item.label + "</a></li>";
    }).join("");
    panel.querySelector('[data-share-step="lang"]').hidden = true;
    panel.querySelector('[data-share-step="apps"]').hidden = false;
    step = "apps";
  }

  function nativeShare() {
    if (typeof navigator.share !== "function") return Promise.resolve();
    var data = payload(currentBtn, shareLang);
    return navigator.share({ title: data.title, text: data.text, url: data.url }).catch(function () {});
  }

  function chooseLang(lang) {
    shareLang = lang === "es" ? "es" : "en";
    var go = function () {
      renderApps();
      var first = panel.querySelector("[data-share-native]:not([hidden]), .jm-share-app");
      if (first) first.focus();
      nativeShare();
    };
    if (shareLang === "es") loadPhrases().then(go);
    else go();
  }

  function showLangStep() {
    renderLangStep();
    var current = panel.querySelector('.jm-share-lang.is-on') || panel.querySelector("[data-set-share-lang]");
    if (current) current.focus();
  }

  function openPanel(btn) {
    ensurePanel();
    currentBtn = btn;
    lastTrigger = btn;
    shareLang = pageLang();
    panel.hidden = false;
    document.body.classList.add("jm-share-open");
    btn.setAttribute("aria-expanded", "true");
    renderLangStep();
    var current = panel.querySelector(".jm-share-lang.is-on");
    if (current) current.focus();
    else panel.querySelector(".jm-share-panel").focus();
  }

  function closePanel() {
    if (!panel || panel.hidden) return;
    panel.hidden = true;
    document.body.classList.remove("jm-share-open");
    if (currentBtn) currentBtn.setAttribute("aria-expanded", "false");
    if (lastTrigger && typeof lastTrigger.focus === "function") lastTrigger.focus();
  }

  function handleApp(id, el) {
    var data = payload(currentBtn, shareLang);
    if (id === "copy") {
      copySync(data.url);
      showToast(ui("copied"));
      return;
    }
    if (id === "instagram" || id === "tiktok") {
      copySync(data.url);
      showToast(id === "instagram" ? ui("instagramHint") : ui("tiktokHint"));
      window.location.href = id === "instagram" ? "https://www.instagram.com/" : "https://www.tiktok.com/";
      return;
    }
    if (el && el.tagName === "A" && el.href) return;
  }

  function paintButtons() {
    document.querySelectorAll("[data-jm-share]").forEach(function (btn) {
      var kind = btn.getAttribute("data-share-kind") || btn.getAttribute("data-jm-share") || "page";
      var labelEl = btn.querySelector("[data-share-label]");
      var label = kind === "community" ? ui("shareCommunity") : (btn.classList.contains("jm-share-btn--icon") ? ui("share") : (kind === "form" || kind === "page" ? ui("sharePage") : ui("share")));
      if (kind === "project" && !btn.classList.contains("jm-share-btn--icon")) label = ui("shareProject");
      if (labelEl) labelEl.textContent = label;
      else if (!btn.classList.contains("jm-share-btn--icon")) {
        var span = btn.querySelector("span");
        if (span) span.textContent = label;
      }
      btn.setAttribute("aria-label", label);
      btn.setAttribute("aria-haspopup", "dialog");
      if (!btn.hasAttribute("aria-expanded")) btn.setAttribute("aria-expanded", "false");
    });
  }

  document.addEventListener("click", function (event) {
    var btn = event.target.closest && event.target.closest("[data-jm-share], [data-share]");
    if (!btn) return;
    event.preventDefault();
    event.stopPropagation();
    openPanel(btn);
  }, true);

  var observer = new MutationObserver(function () { paintButtons(); });
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () {
      ensurePanel();
      paintButtons();
      loadPhrases();
    });
  } else {
    ensurePanel();
    paintButtons();
    loadPhrases();
  }
})();
