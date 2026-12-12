/* Landing pages: the EN/ES switch opens the static counterpart (same page in the other language) instead of translating in place. */
(function () {
  "use strict";
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-set-lang]");
    if (!b) return;
    var want = b.getAttribute("data-set-lang");
    var l = document.querySelector('link[rel="alternate"][hreflang="' + want + '"]');
    if (!l) return;
    var a = document.createElement("a"); a.href = l.getAttribute("href");
    var to = a.pathname;
    if (!to || to === location.pathname) return;
    e.preventDefault(); e.stopImmediatePropagation();
    try { localStorage.setItem("jm-lang", want); } catch (x) {}
    location.href = to + location.search;
  }, true);
})();
