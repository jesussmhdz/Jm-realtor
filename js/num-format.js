/* JM Realtor: thousands separators while typing in the calculators (tools.html).
   Inputs marked data-num are type="text" inputmode="decimal". English page: 1,000,000.50. Spanish page: 1.000.000,50.
   Typing is strict by language (the thousands character is dropped and re-added, the decimal character is kept once).
   Pasting is forgiving ("1000000", "1,000,000", "1.000.000,5" all work). Values are read with jmNum.parse(). */
(function () {
  "use strict";
  if (window.jmNum) return;
  var doc = document, rootEl = doc.documentElement;

  function lang() { return rootEl.lang === "es" ? "es" : "en"; }
  function seps(l) { return l === "es" ? { t: ".", d: "," } : { t: ",", d: "." }; }

  /* canonical "[-]digits[.digits]" from text typed in language l (strict) */
  function normStrict(s, l, neg) {
    var sp = seps(l), out = "", dec = false, sign = "";
    s = String(s == null ? "" : s);
    if (neg && s.replace(/^[\s\u00a0]+/, "").charAt(0) === "-") sign = "-";
    for (var i = 0; i < s.length; i++) {
      var c = s.charAt(i);
      if (c >= "0" && c <= "9") out += c;
      else if (c === sp.d && !dec) { dec = true; out += "."; }
    }
    return out === "" ? "" : sign + out;
  }
  /* canonical text from pasted text: if both separators appear the last one is the decimal; a character repeated is a thousands separator; otherwise the language decides */
  function normSmart(s, l, neg) {
    s = String(s == null ? "" : s).replace(/[\s\u00a0']/g, "");
    var sign = neg && s.charAt(0) === "-" ? "-" : "";
    s = s.replace(/[^0-9.,]/g, "");
    var dot = s.indexOf("."), com = s.indexOf(","), dc;
    if (dot >= 0 && com >= 0) dc = s.lastIndexOf(".") > s.lastIndexOf(",") ? "." : ",";
    else if (dot >= 0 || com >= 0) {
      var ch = dot >= 0 ? "." : ",", other = ch === "." ? "," : ".", count = s.split(ch).length - 1;
      if (count > 1) dc = other;                       // repeated: thousands separator, no decimal
      else if (ch === seps(l).d) dc = ch;              // the language's own decimal character
      else dc = s.length - s.indexOf(ch) - 1 === 3 ? other : ch; // other language's character: 3 digits after it = thousands
    } else dc = seps(l).d;
    var out = "", seen = false;
    for (var i = 0; i < s.length; i++) {
      var c = s.charAt(i);
      if (c >= "0" && c <= "9") out += c;
      else if (c === dc && !seen) { seen = true; out += "."; }
    }
    return out === "" ? "" : sign + out;
  }
  function group(intPart, t) { return intPart.replace(/\B(?=(\d{3})+(?!\d))/g, t); }
  /* canonical -> display text in language l (keeps a typed trailing decimal character) */
  function display(canon, l) {
    if (canon === "") return "";
    var sp = seps(l), neg = canon.charAt(0) === "-", c = neg ? canon.slice(1) : canon;
    var p = c.split("."), ip = p[0].replace(/^0+(?=\d)/, "");
    if (ip === "") ip = "0";
    var res = group(ip, sp.t);
    if (p.length > 1) res += sp.d + p[1];
    return (neg ? "-" : "") + res;
  }
  function parse(s, l) {
    var c = normStrict(s, l || lang(), true);
    if (c === "" || c === "-") return 0;
    var n = parseFloat(c);
    return isFinite(n) ? n : 0;
  }
  /* number -> display text, at most maxDec decimals, trailing zeros dropped */
  function fmt(n, maxDec, l) {
    if (maxDec == null) maxDec = 2;
    if (!isFinite(n)) return "";
    var f = Math.pow(10, maxDec), r = Math.round(Math.abs(n) * f) / f;
    var s = r.toFixed(maxDec);
    if (maxDec > 0) s = s.replace(/\.?0+$/, "");
    return display((n < 0 && r !== 0 ? "-" : "") + s, l || lang());
  }
  function setVal(el, n, maxDec) { el.value = fmt(n, maxDec); el.__jmL = lang(); }

  function reformat(el, raw, caret, smart) {
    var l = lang(), neg = el.hasAttribute("data-neg");
    var canon = smart ? normSmart(raw, l, neg) : normStrict(raw, l, neg);
    var shown = display(canon, l);
    if (neg && canon === "" && raw.replace(/\s/g, "") === "-") shown = "-";
    // significant characters (digits and the decimal character) before the caret
    var sp = seps(l), k = 0, seenD = false, before = smart ? raw.length : raw.slice(0, caret);
    for (var i = 0; i < before.length; i++) {
      var c = before.charAt(i);
      if (c >= "0" && c <= "9") k++;
      else if (c === sp.d && !seenD && !smart) { seenD = true; k++; }
      else if (c === "-" && neg) k++;
    }
    var pos = 0, n = 0;
    while (pos < shown.length && n < k) {
      var ch = shown.charAt(pos);
      if ((ch >= "0" && ch <= "9") || ch === sp.d || ch === "-") n++;
      pos++;
    }
    if (shown !== raw) el.value = shown;
    el.__jmL = l;
    try { if (doc.activeElement === el) el.setSelectionRange(pos, pos); } catch (e) {}
  }

  doc.addEventListener("input", function (e) {
    var el = e.target;
    if (!el || !el.matches || !el.matches("input[data-num]")) return;
    var paste = e.inputType === "insertFromPaste" || e.inputType === "insertFromDrop";
    reformat(el, el.value, el.selectionStart == null ? el.value.length : el.selectionStart, paste);
  }, true);

  // Backspace / Delete next to a thousands separator removes the digit beside it instead of doing nothing.
  doc.addEventListener("keydown", function (e) {
    var el = e.target;
    if (!el || !el.matches || !el.matches("input[data-num]")) return;
    if ((e.key !== "Backspace" && e.key !== "Delete") || el.selectionStart !== el.selectionEnd) return;
    var t = seps(lang()).t, p = el.selectionStart;
    if (e.key === "Backspace" && p > 0 && el.value.charAt(p - 1) === t) el.setSelectionRange(p - 1, p - 1);
    else if (e.key === "Delete" && el.value.charAt(p) === t) el.setSelectionRange(p + 1, p + 1);
  }, true);

  function all() { return [].slice.call(doc.querySelectorAll("input[data-num]")); }
  function formatAll(fromLang) {
    all().forEach(function (el) {
      if (el.value === "") return;
      var canon = normStrict(el.value, el.__jmL || fromLang || lang(), el.hasAttribute("data-neg"));
      el.value = display(canon, lang()); el.__jmL = lang();
    });
  }
  var lastLang = lang();
  new MutationObserver(function () { var l = lang(); if (l !== lastLang) { formatAll(lastLang); lastLang = l; } }).observe(rootEl, { attributes: true, attributeFilter: ["lang"] });
  if (doc.readyState === "loading") doc.addEventListener("DOMContentLoaded", function () { formatAll(); }); else formatAll();

  window.jmNum = { parse: parse, fmt: fmt, set: setVal, lang: lang };
})();
