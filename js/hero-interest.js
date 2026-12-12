/* JM Realtor: hero "Register your interest" toggle (t401u). Submission itself is handled by the site's existing form.lead-form
   logic in site.js (EmailJS notification to Jesús + "Send by WhatsApp" prefilled message): this file only deploys/closes the panel. */
(function () {
  "use strict";
  var btn = document.querySelector("[data-hi-toggle]");
  var panel = document.getElementById("hero-interest-panel");
  if (!btn || !panel) return;
  var form = panel.querySelector("form");
  var closeBtn = panel.querySelector("[data-hi-close]");
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var replyTouched = false;

  function lang() { return document.documentElement.lang === "es" ? "es" : "en"; }
  function isOpen() { return btn.getAttribute("aria-expanded") === "true"; }

  function setOpen(open, opts) {
    btn.setAttribute("aria-expanded", open ? "true" : "false");
    panel.classList.toggle("is-open", open);
    if (open) panel.removeAttribute("inert"); else panel.setAttribute("inert", "");
    if (open) {
      if (!replyTouched && form) {
        var r = form.querySelector("[name=reply_lang][value='" + lang() + "']");
        if (r) r.checked = true;
      }
      if (!(opts && opts.noScroll)) {
        setTimeout(function () {
          var rect = panel.getBoundingClientRect();
          if (rect.top > window.innerHeight * 0.55 || rect.top < 60) {
            btn.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
          }
        }, reduce ? 0 : 120);
      }
    } else if (form) {
      var ok = form.querySelector(".form-success"), er = form.querySelector(".form-error");
      if (ok) ok.hidden = true;
      if (er) er.hidden = true;
    }
  }

  btn.addEventListener("click", function () { setOpen(!isOpen()); });
  if (closeBtn) closeBtn.addEventListener("click", function () { setOpen(false); btn.focus(); });
  panel.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && isOpen()) { setOpen(false); btn.focus(); }
  });
  if (form) form.addEventListener("change", function (e) {
    if (e.target && e.target.name === "reply_lang") replyTouched = true;
  });
  if (location.hash === "#hero-interest") setOpen(true, { noScroll: true });
  window.addEventListener("hashchange", function () { if (location.hash === "#hero-interest") setOpen(true); });
})();
