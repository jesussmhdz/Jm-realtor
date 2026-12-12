/* JM Realtor: area cards on /projects.html open that area's projects in a horizontal carousel right under the cards.
   Progressive enhancement: the static HTML keeps every area section (guide + project cards) so crawlers and no-JS visitors see everything;
   with JS the sections are hidden (html.ac-on) and the clicked area's section is shown directly below the area cards
   (its real cards are moved into a carousel track, so language / currency / photo sliders / share buttons keep working).
   Carousel: seamless loop that drifts left to right (DIR below), gold arrows, swipe, pause on hover / focus / touch / arrow, reduced-motion aware. */
(function () {
  "use strict";
  var root = document.documentElement;
  var grid = document.getElementById("projects-grid");
  if (!grid) { root.classList.remove("ac-js"); return; }

  var DIR = 1;               // 1 = strip drifts left to right (cards enter from the left); -1 = right to left
  var SPEED = 38;            // px per second
  var IDLE_MS = 2600;        // resume after an arrow / wheel / touch
  var REDUCED = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  var T = {
    en: { prev: "Previous projects", next: "Next projects", close: "Close projects", one: "project", many: "projects", group: "Projects in " },
    es: { prev: "Proyectos anteriores", next: "Siguientes proyectos", close: "Cerrar proyectos", one: "proyecto", many: "proyectos", group: "Proyectos en " }
  };
  function lang() { return root.lang === "es" ? "es" : "en"; }

  var active = null, raf = 0, lastT = 0, visible = false;
  var io = ("IntersectionObserver" in window) ? new IntersectionObserver(function (es) { visible = es[es.length - 1].isIntersecting; }, { threshold: 0.05 }) : null;

  function el(tag, cls, txt) { var n = document.createElement(tag); if (cls) n.className = cls; if (txt) n.textContent = txt; return n; }
  function findSection(name) {
    var secs = grid.querySelectorAll(".area-section[data-area-section]");
    for (var i = 0; i < secs.length; i++) if (secs[i].getAttribute("data-area-section") === name) return secs[i];
    return null;
  }
  function cardFor(name) {
    var cs = grid.querySelectorAll("[data-area-card]");
    for (var i = 0; i < cs.length; i++) if (cs[i].getAttribute("data-area-card") === name) return cs[i];
    return null;
  }
  function items(S) { return Array.prototype.filter.call(S.track.children, function (c) { return c.getClientRects().length > 0; }); }

  // ---- build (once per area, on first open) ----
  function prep(sec) {
    if (sec._ac) return sec._ac;
    var S = { sec: sec, cards: Array.prototype.slice.call(sec.querySelectorAll("article.project-card")), step: 0, max: 0, n: 0, mode: "static",
              pos: 0, lastRead: 0, hover: false, focus: false, touching: false, lastInput: 0, smoothUntil: 0, normTimer: 0 };
    var head = el("div", "ac-head"), text = el("div", "ac-head__text");
    S.title = el("h3", "ac-title"); S.title.id = sec.id + "-ac-title";
    S.count = el("span", "ac-count");
    text.appendChild(S.title); text.appendChild(S.count);
    var ctrl = el("div", "ac-head__ctrl");
    S.prev = el("button", "ac-btn ac-btn--prev", "\u2039"); S.next = el("button", "ac-btn ac-btn--next", "\u203A"); S.close = el("button", "ac-btn ac-btn--close", "\u00D7");
    [S.prev, S.next, S.close].forEach(function (b) { b.type = "button"; ctrl.appendChild(b); });
    S.prev.setAttribute("data-ac", "prev"); S.next.setAttribute("data-ac", "next"); S.close.setAttribute("data-ac", "close");
    head.appendChild(text); head.appendChild(ctrl);
    var car = el("div", "ac-car"), track = el("div", "ac-track");
    track.setAttribute("role", "group");
    S.cards.forEach(function (c) { track.appendChild(c); });
    car.appendChild(track);
    sec.insertBefore(car, sec.firstChild);
    sec.insertBefore(head, sec.firstChild);
    S.head = head; S.car = car; S.track = track;

    S.prev.addEventListener("click", function () { stepBy(S, -1); });
    S.next.addEventListener("click", function () { stepBy(S, 1); });
    S.close.addEventListener("click", function () { closeActive(true); });
    track.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") S.hover = true; });
    track.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse") { S.hover = false; input(S); S.lastInput -= IDLE_MS - 500; } });
    car.addEventListener("focusin", function () { S.focus = true; });
    car.addEventListener("focusout", function (e) { if (!car.contains(e.relatedTarget)) { S.focus = false; input(S); } });
    track.addEventListener("touchstart", function () { S.touching = true; input(S); }, { passive: true });
    track.addEventListener("touchend", function () { S.touching = false; input(S); settleSoon(S); }, { passive: true });
    track.addEventListener("touchcancel", function () { S.touching = false; input(S); settleSoon(S); }, { passive: true });
    track.addEventListener("wheel", function () { input(S); settleSoon(S); }, { passive: true });
    track.addEventListener("keydown", function () { input(S); });
    track.addEventListener("scroll", function () { if (!S.touching && Date.now() >= S.smoothUntil) settleSoon(S); }, { passive: true });
    sec.addEventListener("keydown", function (e) { if (e.key === "Escape" && active === S) { closeActive(true); } });
    sec._ac = S;
    return S;
  }
  function input(S) { S.lastInput = Date.now(); }
  function settleSoon(S) { clearTimeout(S.normTimer); S.normTimer = setTimeout(function () { if (!S.touching && Date.now() >= S.smoothUntil) balance(S); }, 170); }

  function label(S) {
    var t = T[lang()], card = cardFor(S.sec.getAttribute("data-area-section"));
    var strong = card && card.querySelector("strong");
    var name = (strong && strong.textContent) || S.sec.getAttribute("data-area-section");
    S.title.textContent = name;
    var n = items(S).length;
    S.n = n;
    S.count.textContent = n + " " + (n === 1 ? t.one : t.many);
    S.prev.setAttribute("aria-label", t.prev); S.next.setAttribute("aria-label", t.next); S.close.setAttribute("aria-label", t.close);
    S.track.setAttribute("aria-label", t.group + name);
  }

  // ---- geometry / loop ----
  function measure(S) {
    var it = items(S), tr = S.track;
    S.n = it.length;
    if (!it.length) { S.mode = "static"; S.step = 0; S.max = 0; S.car.classList.add("is-static"); return; }
    var gap = parseFloat(getComputedStyle(tr).columnGap) || 0;
    S.step = it.length > 1 ? (it[1].offsetLeft - it[0].offsetLeft) : (it[0].offsetWidth + gap);
    S.max = tr.scrollWidth - tr.clientWidth;
    var prevMode = S.mode;
    if (S.max <= 2 || S.step <= 0) S.mode = "static";
    else if (it.length > 1 && S.max >= S.step - 1) S.mode = "loop";
    else S.mode = "manual";
    S.car.classList.toggle("is-static", S.mode === "static");
    S.car.setAttribute("data-mode", S.mode);
    return prevMode;
  }
  function rotFront(S) { // last card goes to the front, view is shifted by one step so nothing visibly moves
    var it = items(S), tr = S.track;
    if (it.length < 2 || tr.scrollLeft + S.step > S.max + 1) return false;
    tr.insertBefore(it[it.length - 1], tr.firstChild);
    tr.scrollLeft += S.step;
    S.pos = tr.scrollLeft; S.lastRead = tr.scrollLeft;
    return true;
  }
  function rotEnd(S) {
    var it = items(S), tr = S.track;
    if (it.length < 2 || tr.scrollLeft - S.step < -1) return false;
    tr.appendChild(it[0]);
    tr.scrollLeft -= S.step;
    S.pos = tr.scrollLeft; S.lastRead = tr.scrollLeft;
    return true;
  }
  function balance(S) {
    if (S.mode !== "loop") return;
    var tr = S.track, guard = 0;
    while (guard++ < 4 && tr.scrollLeft < S.step * 0.5 && rotFront(S)) { /* keep a card of buffer on the left */ }
    while (guard++ < 8 && S.max - tr.scrollLeft < S.step * 0.5 && rotEnd(S)) { /* and on the right */ }
  }
  function reset(S) {
    S.cards.forEach(function (c) { S.track.appendChild(c); });
    S.track.scrollLeft = 0; S.pos = 0; S.lastRead = 0;
    measure(S);
    if (S.mode === "loop") rotFront(S);   // start on the first project with a card of buffer on the left
    label(S);
  }
  function stepBy(S, dir) {
    input(S);
    if (S.mode === "static") return;
    var tr = S.track;
    if (S.mode === "loop") {
      if (dir < 0 && tr.scrollLeft < S.step - 1) rotFront(S);
      if (dir > 0 && S.max - tr.scrollLeft < S.step - 1) rotEnd(S);
    }
    var idx = tr.scrollLeft / S.step;
    var target = dir > 0 ? (Math.floor(idx + 0.02) + 1) * S.step : (Math.ceil(idx - 0.02) - 1) * S.step;
    target = Math.max(0, Math.min(S.max, target));
    S.smoothUntil = Date.now() + 900;
    try { tr.scrollTo({ left: target, behavior: REDUCED ? "auto" : "smooth" }); } catch (e) { tr.scrollLeft = target; }
    clearTimeout(S.normTimer);
    S.normTimer = setTimeout(function () { balance(S); S.pos = tr.scrollLeft; S.lastRead = tr.scrollLeft; }, REDUCED ? 60 : 1000);
  }
  function canRun(S) {
    if (REDUCED || S.mode !== "loop" || !visible || document.hidden || S.hover || S.focus || S.touching) return false;
    return Date.now() - S.lastInput >= IDLE_MS && Date.now() >= S.smoothUntil;
  }
  function frame(t) {
    raf = requestAnimationFrame(frame);
    var S = active; if (!S) return;
    var dt = Math.min(0.05, (t - lastT) / 1000); lastT = t;
    var tr = S.track;
    if (!canRun(S)) { S.pos = tr.scrollLeft; S.lastRead = S.pos; return; }
    var cur = tr.scrollLeft;
    if (Math.abs(cur - S.lastRead) > 1.5) S.pos = cur;     // someone else scrolled it
    S.pos -= DIR * SPEED * dt;
    if (DIR > 0 && S.pos <= 0.5) { tr.scrollLeft = Math.max(0, S.pos); if (!rotFront(S)) S.pos = Math.max(0, S.pos); }
    else if (DIR < 0 && S.pos >= S.max - 0.5) { tr.scrollLeft = Math.min(S.max, S.pos); if (!rotEnd(S)) S.pos = Math.min(S.max, S.pos); }
    else { tr.scrollLeft = S.pos; }
    S.lastRead = tr.scrollLeft;
  }

  // ---- open / close ----
  function setHash(sec) { try { history.replaceState(null, "", "#" + sec.id); } catch (e) {} }
  function clearHash(sec) { try { if (location.hash === "#" + sec.id) history.replaceState(null, "", location.pathname + location.search); } catch (e) {} }

  function closeActive(returnFocus) {
    var S = active; if (!S) return;
    active = null;
    S.sec.classList.remove("ac-open");
    if (io) io.unobserve(S.track);
    var card = S.card;
    if (card) { card.classList.remove("is-active"); card.removeAttribute("aria-expanded"); }
    clearHash(S.sec);
    if (returnFocus && card) { try { card.focus({ preventScroll: true }); } catch (e) {} }
  }
  function openArea(card, opts) {
    opts = opts || {};
    var name = card.getAttribute("data-area-card"), sec = findSection(name);
    if (!sec || card.hidden || sec.hidden) return false;
    if (active && active.sec === sec) { if (opts.scroll) reveal(sec); return true; }
    closeActive(false);
    var S = prep(sec);
    S.card = card;
    card.classList.add("is-active"); card.setAttribute("aria-expanded", "true"); card.setAttribute("aria-controls", sec.id);
    sec.classList.add("ac-open");
    active = S; visible = true;
    S.hover = false; S.focus = false; S.touching = false; S.lastInput = 0; S.smoothUntil = 0;
    reset(S);
    if (io) { io.observe(S.track); }
    if (!raf) { lastT = performance.now(); raf = requestAnimationFrame(frame); }
    if (opts.hash !== false) setHash(sec);
    if (opts.scroll !== false) reveal(sec, opts.instant);
    return true;
  }
  function reveal(sec, instant) {
    var r = sec.getBoundingClientRect(), vh = window.innerHeight || 800;
    var h = Math.min(sec.firstElementChild ? sec.firstElementChild.getBoundingClientRect().height + 440 : 500, vh * 0.9);
    if (r.top < 70 || r.top + h > vh) {
      try { sec.scrollIntoView({ behavior: (REDUCED || instant) ? "auto" : "smooth", block: "start" }); } catch (e) { sec.scrollIntoView(true); }
    }
  }

  // ---- events ----
  grid.addEventListener("click", function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest && e.target.closest("a[data-area-card]");
    if (!a || !grid.contains(a)) return;
    e.preventDefault();
    if (active && active.card === a) { closeActive(false); return; }   // clicking the highlighted card again folds it
    openArea(a, { scroll: true });
  });
  // links elsewhere on the page that point at an area (area chips, search results, shared links)
  document.addEventListener("click", function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest && e.target.closest("a[href]");
    if (!a || grid.contains(a)) return;
    var u; try { u = new URL(a.href, location.href); } catch (x) { return; }
    if (u.origin !== location.origin || u.pathname.replace(/index\.html$/, "") !== location.pathname.replace(/index\.html$/, "") || u.search !== location.search) return;
    if (!/^#area-/.test(u.hash)) return;
    var sec = document.getElementById(u.hash.slice(1)); if (!sec || !sec.hasAttribute("data-area-section")) return;
    var card = cardFor(sec.getAttribute("data-area-section")); if (!card) return;
    e.preventDefault();
    openArea(card, { scroll: true });
  });
  function fromHash(instant) {
    var id = ""; try { id = decodeURIComponent(location.hash.replace(/^#/, "")); } catch (e) {}
    if (!id) return false;
    var sec = document.getElementById(id);
    if (!sec || !sec.hasAttribute("data-area-section")) return false;
    var card = cardFor(sec.getAttribute("data-area-section"));
    return !!card && openArea(card, { scroll: true, instant: instant, hash: false });
  }
  window.addEventListener("hashchange", function () { fromHash(false); });

  // keep in step with language, currency (the cards are the real nodes, so site.js already updates them), filters and resize
  var syncT = 0;
  function sync() {
    clearTimeout(syncT);
    syncT = setTimeout(function () {
      var S = active; if (!S) return;
      if (S.card.hidden || S.card.getAttribute("data-search-miss") === "true" || S.sec.hidden || S.sec.getAttribute("data-search-miss") === "true") { closeActive(false); return; }
      var before = S.mode;
      measure(S); label(S);
      if (before !== "loop" && S.mode === "loop" && S.track.scrollLeft < S.step * 0.5) rotFront(S);
    }, 120);
  }
  new MutationObserver(sync).observe(root, { attributes: true, attributeFilter: ["lang"] });
  new MutationObserver(sync).observe(grid, { subtree: true, attributes: true, attributeFilter: ["hidden", "data-search-miss"] });
  var rt = 0;
  window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(sync, 150); });
  document.querySelectorAll("[data-set-lang], [data-set-currency], [data-currency]").forEach(function (b) { b.addEventListener("click", function () { setTimeout(sync, 250); }); });

  root.classList.add("ac-on");
  root.classList.add("ac-ready");
  // deep links: #area-..., or ?area=Name (home page chips)
  if (!fromHash(true)) {
    var q = ""; try { q = new URLSearchParams(location.search).get("area") || ""; } catch (e) {}
    var c = q && cardFor(q);
    if (c) openArea(c, { scroll: true, instant: true, hash: false });
  }
  window.JMAreaCarousel = { open: function (name) { var c = cardFor(name); return !!c && openArea(c, { scroll: true }); }, close: function () { closeActive(false); }, active: function () { return active ? active.sec.getAttribute("data-area-section") : null; } };
})();
