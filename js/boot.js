/* Applies the colour palette before the page paints. Manual choice wins; otherwise local time. */
(function () {
  "use strict";

  var LIGHT = {
    bg: [247, 243, 236], raise: [255, 252, 247], raise2: [239, 230, 216],
    text: [22, 17, 14], muted: [58, 50, 42], gold: [196, 142, 86], gold2: [92, 58, 18],
    line: [198, 184, 166], header: [247, 243, 236], danger: [122, 28, 28], ok: [14, 90, 48]
  };
  var DARK = {
    bg: [14, 17, 22], raise: [23, 27, 34], raise2: [30, 36, 45],
    text: [244, 239, 232], muted: [201, 194, 184], gold: [200, 146, 90], gold2: [224, 176, 122],
    line: [42, 47, 55], header: [14, 17, 22], danger: [255, 180, 180], ok: [182, 240, 203]
  };
  var INK = [26, 18, 8];

  function mix(a, b, t) {
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  }
  function hex(c) {
    return "#" + c.map(function (n) {
      var v = Math.max(0, Math.min(255, Math.round(n)));
      return (v < 16 ? "0" : "") + v.toString(16);
    }).join("");
  }
  function channel(c) {
    c = c / 255;
    return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  }
  function lum(c) {
    return 0.2126 * channel(c[0]) + 0.7152 * channel(c[1]) + 0.0722 * channel(c[2]);
  }
  function contrast(a, b) {
    var hi = Math.max(lum(a), lum(b));
    var lo = Math.min(lum(a), lum(b));
    return (hi + 0.05) / (lo + 0.05);
  }
  function readable(bg, mixed, dark, light) {
    if (contrast(mixed, bg) >= 4.5) return mixed;
    return contrast(dark, bg) >= contrast(light, bg) ? dark : light;
  }

  function storedTheme() {
    try { return localStorage.getItem("jm-theme"); } catch (e) { return null; }
  }

  function clockDarkness() {
    var mode = storedTheme();
    if (mode === "dark") return 1;
    if (mode === "light") return 0;
    if (typeof window.__jmThemeT === "number") return Math.min(1, Math.max(0, window.__jmThemeT));
    var now = new Date();
    var mins = now.getHours() * 60 + now.getMinutes();
    var morning0 = 6 * 60;
    var morning1 = 7 * 60 + 30;
    var evening0 = 18 * 60;
    var evening1 = 19 * 60 + 30;
    if (mins >= evening1 || mins < morning0) return 1;
    if (mins >= morning1 && mins < evening0) return 0;
    if (mins < morning1) return 1 - (mins - morning0) / (morning1 - morning0);
    return (mins - evening0) / (evening1 - evening0);
  }

  /* Time runs 0 (full light) to 1 (full dark). The surface skips the narrow
     mid-grey band where neither dark nor light text can keep a 4.5:1 contrast. */
  function surfaceT(timeT) {
    if (timeT <= 0.5) return timeT * 0.9;
    return 0.64 + (timeT - 0.5) * 0.72;
  }

  function apply(animate) {
    var timeT = clockDarkness();
    var t = surfaceT(timeT);
    var bg = mix(LIGHT.bg, DARK.bg, t);
    var black = [8, 6, 4];
    var white = [255, 250, 244];
    var text = readable(bg, mix(LIGHT.text, DARK.text, t), LIGHT.text, DARK.text);
    if (contrast(text, bg) < 4.5) text = contrast(black, bg) >= contrast(white, bg) ? black : white;
    var muted = readable(bg, mix(LIGHT.muted, DARK.muted, t), LIGHT.muted, DARK.muted);
    if (contrast(muted, bg) < 4.5) muted = text;
    var gold2 = readable(bg, mix(LIGHT.gold2, DARK.gold2, t), LIGHT.gold2, DARK.gold2);
    if (contrast(gold2, bg) < 4.5) gold2 = text;
    var gold = mix(LIGHT.gold, DARK.gold, t);
    if (contrast(INK, gold) < 4.5) gold = contrast(INK, LIGHT.gold) >= 4.5 ? LIGHT.gold : DARK.gold;
    var root = document.documentElement;
    if (!animate) root.classList.add("theme-instant");
    var style = root.style;
    style.setProperty("--bg", hex(bg));
    style.setProperty("--bg-raise", hex(mix(LIGHT.raise, DARK.raise, t)));
    style.setProperty("--bg-raise-2", hex(mix(LIGHT.raise2, DARK.raise2, t)));
    style.setProperty("--text", hex(text));
    style.setProperty("--muted", hex(muted));
    style.setProperty("--gold", hex(gold));
    style.setProperty("--gold-2", hex(gold2));
    style.setProperty("--line", hex(mix(LIGHT.line, DARK.line, t)));
    var header = mix(LIGHT.header, DARK.header, t);
    style.setProperty("--header-bg", "rgba(" + header.map(function (n) { return Math.round(n); }).join(",") + ",0.94)");
    var danger = readable(bg, mix(LIGHT.danger, DARK.danger, t), LIGHT.danger, DARK.danger);
    var ok = readable(bg, mix(LIGHT.ok, DARK.ok, t), LIGHT.ok, DARK.ok);
    if (contrast(danger, bg) < 4.5) danger = text;
    if (contrast(ok, bg) < 4.5) ok = text;
    style.setProperty("--danger", hex(danger));
    style.setProperty("--ok", hex(ok));
    style.setProperty("--shadow", t >= 0.5 ? "0 18px 50px rgba(0,0,0,0.35)" : "0 14px 36px rgba(70,48,24,0.12)");
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", hex(bg));
    var mode = storedTheme();
    var manual = mode === "light" || mode === "dark";
    root.setAttribute("data-theme", contrast(LIGHT.text, bg) >= 4.5 ? "light" : "dark");
    root.setAttribute("data-theme-mode", manual ? "manual" : "auto");
    root.style.colorScheme = root.getAttribute("data-theme") === "dark" ? "dark" : "light";
    window.__jmDarkness = t;
    if (!animate) requestAnimationFrame(function () { root.classList.remove("theme-instant"); });
  }

  var lang = "en";
  try {
    var saved = localStorage.getItem("jm-lang");
    if (saved === "es" || saved === "en") lang = saved;
    else if ((navigator.language || "").toLowerCase().indexOf("es") === 0) lang = "es";
  } catch (e) {
    if ((navigator.language || "").toLowerCase().indexOf("es") === 0) lang = "es";
  }
  document.documentElement.lang = lang;
  if (lang === "es") document.documentElement.classList.add("i18n-wait");
  apply(false);
  window.jmTheme = { apply: apply, darkness: clockDarkness };
  if (lang === "es") {
    window.setTimeout(function () { document.documentElement.classList.remove("i18n-wait"); }, 2500);
  }
})();
