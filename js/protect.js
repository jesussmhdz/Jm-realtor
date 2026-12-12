/* JM Realtor: site-wide content protection for visitors (client-side only, no effect on page content or indexing).
   Owner bypass: open any page with ?jm-owner=jesus-unlock once per device/browser (stored in localStorage),
   ?jm-owner=lock to go back to visitor mode. Note: no website can fully prevent OS-level screenshots (phone buttons, external tools). */
(function () {
  "use strict";
  if (window.__jmProtect) return;
  window.__jmProtect = 1;
  var KEY = "jm_owner_unlocked";
  var root = document.documentElement;

  function unlocked() { try { return localStorage.getItem(KEY) === "1"; } catch (e) { return false; } }
  function setUnlocked(on) { try { if (on) localStorage.setItem(KEY, "1"); else localStorage.removeItem(KEY); } catch (e) {} }

  var justUnlocked = false, params = null;
  try { params = new URLSearchParams(location.search); } catch (e) {}
  if (params && params.has("jm-owner")) {
    var v = params.get("jm-owner");
    if (v === "jesus-unlock") { setUnlocked(true); justUnlocked = true; }
    else if (v === "lock") { setUnlocked(false); }
    if (v === "jesus-unlock" || v === "lock") {
      params.delete("jm-owner");
      var q = params.toString();
      try { history.replaceState(history.state, "", location.pathname + (q ? "?" + q : "") + location.hash); } catch (e2) {}
    }
  }

  var CSS =
    'html:not(.jm-owner-unlocked) body{-webkit-user-select:none;-moz-user-select:none;-ms-user-select:none;user-select:none;-webkit-touch-callout:none;}' +
    'html:not(.jm-owner-unlocked) input,html:not(.jm-owner-unlocked) textarea,html:not(.jm-owner-unlocked) select,html:not(.jm-owner-unlocked) [contenteditable="true"]{-webkit-user-select:text;-moz-user-select:text;-ms-user-select:text;user-select:text;-webkit-touch-callout:default;}' +
    'html:not(.jm-owner-unlocked) img,html:not(.jm-owner-unlocked) a{-webkit-user-drag:none;user-drag:none;}' +
    '@media print{html:not(.jm-owner-unlocked) body{display:none!important;}}' +
    'html.jm-screen-shield:not(.jm-owner-unlocked) body{filter:blur(18px)!important;transition:filter .1s ease;}' +
    '.jm-owner-toast{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:2147483647;background:rgba(20,20,20,.88);color:#fff;font:500 13px/1.3 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;padding:10px 16px;border-radius:999px;box-shadow:0 4px 18px rgba(0,0,0,.25);opacity:0;transition:opacity .25s ease;pointer-events:none;max-width:90vw;text-align:center}';
  var st = document.createElement("style");
  st.id = "jm-protect-css";
  st.textContent = CSS;
  (document.head || root).appendChild(st);

  function syncClass() {
    if (unlocked()) root.classList.add("jm-owner-unlocked");
    else root.classList.remove("jm-owner-unlocked");
    root.classList.remove("jm-screen-shield");
  }
  syncClass();
  // keep tabs in sync if the owner unlocks/locks in another tab
  window.addEventListener("storage", function (e) { if (!e.key || e.key === KEY) syncClass(); });

  function toast() {
    function show() {
      if (!document.body) return;
      var t = document.createElement("div");
      t.className = "jm-owner-toast";
      t.setAttribute("role", "status");
      t.textContent = "Modo propietario activo / Owner mode active";
      document.body.appendChild(t);
      requestAnimationFrame(function () { t.style.opacity = "1"; });
      setTimeout(function () { t.style.opacity = "0"; setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 300); }, 2500);
    }
    if (document.body) show(); else document.addEventListener("DOMContentLoaded", show);
  }
  if (justUnlocked) toast();

  function isField(el) {
    if (!el) return false;
    if (el.nodeType !== 1) el = el.parentElement;
    if (!el || !el.closest) return false;
    return !!el.closest('input, textarea, select, [contenteditable="true"], [contenteditable=""]');
  }
  function inField(e) { return isField(e.target) || isField(document.activeElement); }
  function guard() { return !unlocked(); }

  document.addEventListener("contextmenu", function (e) {
    if (guard() && !inField(e)) e.preventDefault();
  }, true);
  function blockClip(e) { if (guard() && !inField(e)) e.preventDefault(); }
  document.addEventListener("copy", blockClip, true);
  document.addEventListener("cut", blockClip, true);
  document.addEventListener("dragstart", function (e) {
    if (guard() && !isField(e.target)) e.preventDefault();
  }, true);
  document.addEventListener("selectstart", function (e) {
    if (guard() && !inField(e)) e.preventDefault();
  }, true);

  var shieldTimer;
  function clearShield() { clearTimeout(shieldTimer); root.classList.remove("jm-screen-shield"); }
  function shield() {
    if (!guard()) return;
    root.classList.add("jm-screen-shield");
    clearTimeout(shieldTimer);
    shieldTimer = setTimeout(clearShield, 1500);
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText("").catch(function () {});
    } catch (e) {}
  }
  document.addEventListener("click", function () { if (root.classList.contains("jm-screen-shield")) clearShield(); }, true);
  window.addEventListener("focus", function () { if (root.classList.contains("jm-screen-shield")) clearShield(); });

  function isPrintScreen(e) { return e.key === "PrintScreen" || e.keyCode === 44 || e.code === "PrintScreen"; }
  function onKey(e) {
    if (!guard()) return;
    if (isPrintScreen(e)) { shield(); try { e.preventDefault(); } catch (x) {} return; }
    if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
    var k = (e.key || "").toLowerCase();
    if (k === "c" || k === "x" || k === "a") {
      if (!inField(e)) { e.preventDefault(); e.stopPropagation(); }
    } else if (k === "s" || k === "p" || k === "u") {
      e.preventDefault(); e.stopPropagation();
    }
  }
  document.addEventListener("keydown", onKey, true);
  document.addEventListener("keyup", function (e) { if (guard() && isPrintScreen(e)) shield(); }, true);
})();
