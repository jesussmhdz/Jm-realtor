/* JM Realtor: collapsible homepage chapters. Progressive enhancement: without this script every chapter stays visible.
   Each <main> > <section> gets a header bar (its real eyebrow + h2, moved, so i18n keeps working) and a body that opens downward.
   Desktop (hover + fine pointer): hovering the bar for ~80 ms opens the chapter; it stays open. Click / tap / Enter / Space toggles.
   #hash links (and a #hash on load) open the target's chapter and scroll to it. */
(function () {
  "use strict";
  var root = document.documentElement;
  var path = location.pathname.replace(/index\.html$/, "");
  if (path !== "/" && path !== "/es/") return;
  var main = document.getElementById("main");
  if (!main) return;

  var HOVER_DELAY = 80, PIN_MS = 700, SCROLL_QUIET = 140;
  var canHover = window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)");
  var lastScroll = 0;
  window.addEventListener("scroll", function () { lastScroll = Date.now(); }, { passive: true });

  var chapters = [];

  function build(sec, i) {
    var wrap = null, k;
    for (k = 0; k < sec.children.length; k++) {
      if (sec.children[k].classList.contains("wrap") || sec.children[k].classList.contains("wrap-wide")) { wrap = sec.children[k]; break; }
    }
    var h2 = wrap && wrap.querySelector("h2");
    if (!wrap || !h2) { sec.classList.add("hc-ready"); return null; }

    var titleBlock;
    var aboutId = h2.closest(".about-id");
    if (aboutId && wrap.contains(aboutId)) titleBlock = [aboutId];
    else {
      var eb = h2.previousElementSibling;
      titleBlock = (eb && eb.classList.contains("eyebrow")) ? [eb, h2] : [h2];
    }
    if (!h2.id) h2.id = "hc-h-" + i;

    var bar = document.createElement("div");
    bar.className = "hc-bar";
    var title = document.createElement("div");
    title.className = "hc-title";
    var body = document.createElement("div");
    body.className = "hc-body";
    body.id = "hc-body-" + i;
    var inner = document.createElement("div");
    inner.className = "hc-inner";
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "hc-toggle";
    btn.setAttribute("aria-expanded", "false");
    btn.setAttribute("aria-controls", body.id);
    btn.setAttribute("aria-labelledby", h2.id);
    var chev = document.createElement("span");
    chev.className = "hc-chev";
    chev.setAttribute("aria-hidden", "true");
    btn.appendChild(chev);

    // move the real title nodes into the bar, then everything else in the wrap into the body
    titleBlock.forEach(function (n) { title.appendChild(n); });
    while (wrap.firstChild) inner.appendChild(wrap.firstChild);
    body.appendChild(inner);
    bar.appendChild(title);
    bar.appendChild(btn);
    wrap.appendChild(bar);
    wrap.appendChild(body);

    // late additions to the wrap (injected by other scripts) belong in the body
    new MutationObserver(function (muts) {
      muts.forEach(function (m) {
        Array.prototype.forEach.call(m.addedNodes, function (n) {
          if (n !== bar && n !== body) inner.appendChild(n);
        });
      });
    }).observe(wrap, { childList: true });

    sec.classList.add("hc-ready");
    var ch = { sec: sec, bar: bar, btn: btn, inner: inner, timer: 0, hoverAt: 0 };
    chapters.push(ch);

    btn.addEventListener("click", function () {
      clearTimeout(ch.timer); // a pending hover-open must not undo this click
      if (ch.hoverAt && Date.now() - ch.hoverAt < PIN_MS) { ch.hoverAt = 0; return; } // hover just opened it: the click confirms, not closes
      toggle(ch);
    });
    bar.addEventListener("pointerenter", function (e) {
      if (e.pointerType !== "mouse" || !(canHover && canHover.matches)) return;
      clearTimeout(ch.timer);
      var arm = function (delay) {
        ch.timer = setTimeout(function () {
          if (Date.now() - lastScroll < SCROLL_QUIET) { arm(SCROLL_QUIET); return; } // scrolling past: wait until the pointer rests
          if (!isOpen(ch)) { ch.hoverAt = Date.now(); set(ch, true); }
        }, delay);
      };
      arm(HOVER_DELAY);
    });
    bar.addEventListener("pointerleave", function () { clearTimeout(ch.timer); });
    return ch;
  }

  function isOpen(ch) { return ch.sec.classList.contains("hc-open"); }
  function set(ch, open, instant) {
    if (instant) {
      ch.sec.classList.add("hc-noanim");
      void ch.sec.offsetHeight;
    }
    ch.sec.classList.toggle("hc-open", open);
    ch.btn.setAttribute("aria-expanded", open ? "true" : "false");
    if (instant) {
      void ch.sec.offsetHeight;
      ch.sec.classList.remove("hc-noanim");
    }
  }
  function toggle(ch) { set(ch, !isOpen(ch)); }
  function chapterOf(node) {
    for (var i = 0; i < chapters.length; i++) if (chapters[i].sec.contains(node)) return chapters[i];
    return null;
  }

  function go(hash, smooth) {
    var id;
    try { id = decodeURIComponent(hash.replace(/^#/, "")); } catch (e) { return false; }
    if (!id) return false;
    var target = document.getElementById(id);
    var ch = target && chapterOf(target);
    if (!target) return false;
    if (ch) set(ch, true, true);
    try { target.scrollIntoView({ behavior: smooth ? "smooth" : "auto", block: "start" }); } catch (e2) { target.scrollIntoView(true); }
    return !!ch;
  }

  var secs = main.querySelectorAll(":scope > section");
  for (var i = 0; i < secs.length; i++) build(secs[i], i);

  // same-page anchors, including /#about style links
  document.addEventListener("click", function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest && e.target.closest("a[href]");
    if (!a || a.target === "_blank") return;
    var u;
    try { u = new URL(a.href, location.href); } catch (e1) { return; }
    if (!u.hash || u.hash.length < 2) return;
    if (u.origin !== location.origin || u.pathname.replace(/index\.html$/, "") !== path) return;
    var id = u.hash.slice(1), t;
    try { t = document.getElementById(decodeURIComponent(id)); } catch (e2) { return; }
    var ch = t && chapterOf(t);
    if (!ch) return;
    e.preventDefault();
    try { history.pushState(null, "", u.hash); } catch (e3) {}
    go(u.hash, true);
  });
  window.addEventListener("hashchange", function () { go(location.hash, true); });

  if (location.hash) {
    go(location.hash, false);
    window.addEventListener("load", function () { if (location.hash) go(location.hash, false); });
  }

  window.JMChapters = {
    open: function (id) { var t = document.getElementById(id), c = t && chapterOf(t); if (c) set(c, true); },
    close: function (id) { var t = document.getElementById(id), c = t && chapterOf(t); if (c) set(c, false); },
    count: function () { return chapters.length; }
  };
})();
