/* Applies language and colour theme before the page paints.
   Dark is the default. A saved "light" or "dark" value in localStorage wins.
   An inline head script on each page sets data-theme first to avoid a flash. */
(function () {
  "use strict";

  var THEME_COLOR = { dark: "#0E1116", light: "#F7F3EC" };

  function storedTheme() {
    try {
      var mode = localStorage.getItem("jm-theme");
      if (mode === "light" || mode === "dark") return mode;
    } catch (e) {}
    return "dark";
  }

  function apply() {
    var theme = storedTheme();
    var root = document.documentElement;
    root.setAttribute("data-theme", theme);
    root.style.colorScheme = theme;
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", THEME_COLOR[theme]);
  }

  var lang = "en";
  try {
    var saved = localStorage.getItem("jm-lang");
    if (saved === "es" || saved === "en") lang = saved;
    else if ((navigator.language || "").toLowerCase().indexOf("es") === 0) lang = "es";
  } catch (e) {
    if ((navigator.language || "").toLowerCase().indexOf("es") === 0) lang = "es";
  }
  /* The static Spanish home lives at /es/: it is always Spanish and keeps later pages Spanish. */
  if (/^\/es(\/|$)/.test(location.pathname)) {
    lang = "es";
    try { localStorage.setItem("jm-lang", "es"); } catch (e0) {}
  }
  document.documentElement.lang = lang;
  if (lang === "es") document.documentElement.classList.add("i18n-wait");
  apply();
  try {
    var cur = localStorage.getItem("jm-currency");
    if (cur === "USD" || cur === "EUR" || cur === "GBP" || cur === "AED") {
      document.documentElement.setAttribute("data-currency", cur);
    } else {
      document.documentElement.setAttribute("data-currency", "AED");
    }
  } catch (e2) {
    document.documentElement.setAttribute("data-currency", "AED");
  }
  try {
    var unit = localStorage.getItem("jm-area-unit");
    document.documentElement.setAttribute("data-area-unit", unit === "sqm" ? "sqm" : "sqft");
  } catch (e3) {
    document.documentElement.setAttribute("data-area-unit", "sqft");
  }
  window.jmTheme = { apply: apply, stored: storedTheme };
  if (lang === "es") {
    window.setTimeout(function () { document.documentElement.classList.remove("i18n-wait"); }, 2500);
  }
})();
