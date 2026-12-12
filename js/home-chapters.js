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


  /* ===== Project carousels: every .cards grid on the home becomes a seamless horizontal auto-passing row =====
     Real cards stay the only indexable/interactive-by-keyboard ones; aria-hidden clones (rebuilt whenever an original changes,
     so EN/ES text, prices and share data stay in sync) make the loop endless. Pauses on hover / focus / touch, resumes after a pause. */
  var REDUCED = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var SPEED = 42;          // px per second, right to left
  var IDLE_MS = 2600;      // resume after touch / click / wheel
  var LABELS = { en: ["Previous projects", "Next projects"], es: ["Proyectos anteriores", "Siguientes proyectos"] };
  var carousels = [];

  function lang() { return document.documentElement.lang === "es" ? "es" : "en"; }

  function Carousel(track, idx) {
    var self = this;
    var originals = Array.prototype.slice.call(track.children);
    var K = 0, setW = 0, step = 0;
    var pos = 0, lastRead = 0, last = 0, raf = 0;
    var hover = false, focus = false, touching = false, lastInput = 0, smoothUntil = 0, visible = false, normTimer = 0, syncTimer = 0;

    var car = document.createElement("div");
    car.className = "hc-car";
    var ctrl = document.createElement("div");
    ctrl.className = "hc-car__ctrl";
    var prev = document.createElement("button"), next = document.createElement("button");
    [prev, next].forEach(function (b, i) {
      b.type = "button";
      b.className = "hc-car__btn hc-car__btn--" + (i ? "next" : "prev");
      ctrl.appendChild(b);
    });
    function labels() { var L = LABELS[lang()]; prev.setAttribute("aria-label", L[0]); next.setAttribute("aria-label", L[1]); }
    labels();
    new MutationObserver(labels).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });

    track.parentNode.insertBefore(car, track);
    car.appendChild(ctrl);
    car.appendChild(track);
    track.classList.add("hc-track");
    track.setAttribute("role", "group");
    if (!track.getAttribute("aria-label")) track.setAttribute("aria-label", lang() === "es" ? "Proyectos" : "Projects");

    function makeClone(src) {
      var c = src.cloneNode(true);
      c.classList.add("hc-clone");
      c.setAttribute("aria-hidden", "true");
      c.removeAttribute("id");
      Array.prototype.forEach.call(c.querySelectorAll("[id]"), function (n) { n.removeAttribute("id"); });
      Array.prototype.forEach.call(c.querySelectorAll("a, button, input, select, textarea, [tabindex]"), function (n) { n.setAttribute("tabindex", "-1"); });
      return c;
    }
    function clearClones() {
      Array.prototype.forEach.call(track.querySelectorAll(":scope > .hc-clone"), function (n) { n.remove(); });
    }
    function build() {
      var oldSetW = setW, sl = track.scrollLeft;
      clearClones();
      var first = originals[0];
      if (!first || !track.clientWidth) return;
      var stepNow = originals.length > 1 ? originals[1].offsetLeft - first.offsetLeft : first.offsetWidth + 18;
      var sw = stepNow * originals.length;
      if (!(sw > 0)) return;
      K = Math.ceil(track.clientWidth / sw) + 3;     // 1 set before + enough after to cover the viewport and a manual step
      var before = document.createDocumentFragment(), after = document.createDocumentFragment(), i, k;
      for (i = 0; i < originals.length; i++) before.appendChild(makeClone(originals[i]));
      track.insertBefore(before, first);
      for (k = 0; k < K - 2; k++) for (i = 0; i < originals.length; i++) after.appendChild(makeClone(originals[i]));
      track.appendChild(after);
      step = stepNow; setW = sw;
      var frac = oldSetW ? (((sl - oldSetW) % oldSetW) + oldSetW) % oldSetW / oldSetW : 0;
      pos = setW * (1 + frac);
      track.scrollLeft = pos; lastRead = track.scrollLeft;
    }
    function normalize() {
      if (!setW) return;
      var sl = track.scrollLeft, n = sl;
      while (n >= 2 * setW) n -= setW;
      while (n < setW) n += setW;
      if (n !== sl) { track.scrollLeft = n; pos = n; lastRead = track.scrollLeft; }
    }
    function input() { lastInput = Date.now(); }
    function canRun() {
      if (REDUCED || !setW || !visible || document.hidden || hover || focus || touching) return false;
      if (Date.now() - lastInput < IDLE_MS || Date.now() < smoothUntil) return false;
      var sec = track.closest("main > section");
      return !sec || !sec.classList.contains("hc-ready") || sec.classList.contains("hc-open");
    }
    function frame(t) {
      raf = requestAnimationFrame(frame);
      var dt = Math.min(0.05, (t - last) / 1000); last = t;
      if (!canRun()) { pos = track.scrollLeft; lastRead = pos; return; }
      var cur = track.scrollLeft;
      if (Math.abs(cur - lastRead) > 1.5) pos = cur;           // someone else scrolled it
      pos += SPEED * dt;
      if (pos >= 2 * setW) pos -= setW;
      track.scrollLeft = pos; lastRead = track.scrollLeft;
    }
    function startLoop() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } }

    function stepBy(dir) {
      input();
      var idx = track.scrollLeft / step, target;
      target = dir > 0 ? (Math.floor(idx + 0.02) + 1) * step : (Math.ceil(idx - 0.02) - 1) * step;
      smoothUntil = Date.now() + 900;
      try { track.scrollTo({ left: target, behavior: REDUCED ? "auto" : "smooth" }); } catch (e) { track.scrollLeft = target; }
      clearTimeout(normTimer);
      normTimer = setTimeout(normalize, 1000);
    }
    prev.addEventListener("click", function () { stepBy(-1); });
    next.addEventListener("click", function () { stepBy(1); });

    track.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") hover = true; });
    track.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse") { hover = false; input(); lastInput -= IDLE_MS - 500; } });
    car.addEventListener("focusin", function () { focus = true; });
    car.addEventListener("focusout", function (e) { if (!car.contains(e.relatedTarget)) { focus = false; input(); } });
    track.addEventListener("touchstart", function () { touching = true; input(); }, { passive: true });
    track.addEventListener("touchend", function () { touching = false; input(); }, { passive: true });
    track.addEventListener("touchcancel", function () { touching = false; input(); }, { passive: true });
    track.addEventListener("wheel", input, { passive: true });
    track.addEventListener("keydown", input);
    track.addEventListener("scroll", function () {
      if (touching || Date.now() < smoothUntil) return;
      clearTimeout(normTimer);
      normTimer = setTimeout(function () { if (!touching && Date.now() >= smoothUntil && (!raf || !canRun())) normalize(); }, 160);
    }, { passive: true });

    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (es) { visible = es[es.length - 1].isIntersecting; }, { threshold: 0.05 }).observe(track);
    } else visible = true;

    // keep clones in sync with the originals (language toggle, currency toggle, share data)
    var mo = new MutationObserver(function () {
      clearTimeout(syncTimer);
      syncTimer = setTimeout(build, 200);
    });
    originals.forEach(function (o) {
      mo.observe(o, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ["data-aed", "data-share-url", "data-share-title", "data-share-text", "href", "alt", "src"] });
    });
    var rt = 0, lastW = track.clientWidth;
    window.addEventListener("resize", function () {
      clearTimeout(rt);
      rt = setTimeout(function () { if (track.clientWidth !== lastW) { lastW = track.clientWidth; build(); } }, 200);
    });

    build();
    startLoop();
    this.build = build; this.track = track;
  }

  function initCarousels() {
    var grids = main.querySelectorAll(".cards");
    for (var i = 0; i < grids.length; i++) {
      if (grids[i].children.length >= 1 && !grids[i].classList.contains("hc-track")) carousels.push(new Carousel(grids[i], i));
    }
    if (window.JMChapters) window.JMChapters.carousels = carousels.length;
  }
  if (document.readyState === "complete") setTimeout(initCarousels, 0);
  else window.addEventListener("load", function () { setTimeout(initCarousels, 0); });

  window.JMChapters = {
    open: function (id) { var t = document.getElementById(id), c = t && chapterOf(t); if (c) set(c, true); },
    close: function (id) { var t = document.getElementById(id), c = t && chapterOf(t); if (c) set(c, false); },
    count: function () { return chapters.length; }
  };
})();
