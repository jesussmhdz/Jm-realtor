/* JM investment report: project picker, 11-factor scorecard and request form (EmailJS + WhatsApp).
   Data: /data/ir/<slug>.json, generated from sourced data by /workspace/site-nav/investment_report.py. No forecasts. */
(function () {
  "use strict";
  var WA = "971526259218";
  var EJ = { key: "vzVUbtkPjvHWfrKma", service: "service_23h1tzg", template: "template_l0hdbkn", api: "https://api.emailjs.com/api/v1.0/email/send" };
  var CAL = "https://calendly.com/jmrealtor_/meeting";
  var T = {
    en: {
      choose: "Choose a project above to see its scorecard.", loading: "Loading…", fail: "Could not load this scorecard. Please try again or ask Jesús on WhatsApp.",
      checked: "Data checked", src: "Source", noSrc: "No published source yet",
      r: { strong: "Strong", neutral: "Neutral", watch: "Watch", info: "Info", pending: "Data pending" },
      strengths: "Strengths", watch: "Watch", pending: "Data pending", none: "none",
      overall: "Summary: {s} strong, {n} neutral, {w} to watch, {i} for information and {p} pending. This is not a buy or sell recommendation.",
      ask: "Ask Jesús about this project", book: "Book a meeting", req: "Request a full report", page: "Project page",
      waAsk: "Hello Jesús, I looked at the investment scorecard for {p} on jm-realtor.com. Can we talk about it?",
      need: "Please add your name, a WhatsApp number or email, the project, and tick the consent box.",
      ok: "Thank you. Your request was emailed to Jesús. You can also continue on WhatsApp.",
      err: "The email could not be sent right now. Please send your request on WhatsApp instead.",
      waIntro: "Hello Jesús, I would like a free investment report from jm-realtor.com.",
      lt: "Lead type", proj: "Project", area: "City / area", budget: "Budget", goal: "Goal", name: "Name", phone: "WhatsApp", email: "Email", pageL: "Page"
    },
    es: {
      choose: "Elija un proyecto arriba para ver su ficha.", loading: "Cargando…", fail: "No se pudo cargar esta ficha. Inténtelo de nuevo o pregunte a Jesús por WhatsApp.",
      checked: "Datos revisados", src: "Fuente", noSrc: "Aún sin fuente publicada",
      r: { strong: "Fuerte", neutral: "Neutral", watch: "Atención", info: "Info", pending: "Dato pendiente" },
      strengths: "Puntos fuertes", watch: "A vigilar", pending: "Datos pendientes", none: "ninguno",
      overall: "Resumen: fuertes {s}, neutrales {n}, a vigilar {w}, informativos {i}, pendientes {p}. No es una recomendación de compra o venta.",
      ask: "Preguntar a Jesús por este proyecto", book: "Reservar cita", req: "Pedir un informe completo", page: "Ficha del proyecto",
      waAsk: "Hola Jesús, he visto la ficha de inversión de {p} en jm-realtor.com. ¿Podemos hablar?",
      need: "Indique su nombre, un WhatsApp o email, el proyecto y marque la casilla de consentimiento.",
      ok: "Gracias. Su solicitud se ha enviado a Jesús por email. También puede continuar por WhatsApp.",
      err: "Ahora mismo no se pudo enviar el email. Envíe su solicitud por WhatsApp.",
      waIntro: "Hola Jesús, quiero un informe de inversión gratuito desde jm-realtor.com.",
      lt: "Tipo de lead", proj: "Proyecto", area: "Ciudad / zona", budget: "Presupuesto", goal: "Objetivo", name: "Nombre", phone: "WhatsApp", email: "Email", pageL: "Página"
    }
  };
  function lang() { return document.documentElement.lang === "es" ? "es" : "en"; }
  function t(k) { return T[lang()][k]; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function fill(s, o) { return s.replace(/\{(\w)\}/g, function (_, k) { return o[k]; }); }

  // ES hub: the EN button goes to the EN hub, not the home page.
  if (/^\/es\//.test(location.pathname)) {
    document.addEventListener("click", function (e) {
      var b = e.target.closest && e.target.closest('[data-set-lang="en"]');
      if (!b) return;
      e.preventDefault(); e.stopImmediatePropagation();
      try { localStorage.setItem("jm-lang", "en"); } catch (x) {}
      location.href = "/investment-report.html" + location.search;
    }, true);
  }

  var pick = document.getElementById("ir-pick");
  var out = document.getElementById("ir-out");
  var cache = {}, current = null;

  function render() {
    if (!out) return;
    var L = lang();
    if (!current) { out.innerHTML = '<p class="ir-empty">' + esc(t("choose")) + "</p>"; return; }
    var d = current, c = d.counts, R = T[L].r;
    var name = L === "es" ? d.name_es || d.name : d.name;
    var place = (L === "es" ? d.area_es : d.area) + ", " + (L === "es" ? d.city_es : d.city);
    var by = function (k) { return d.factors.filter(function (f) { return f.rating === k; }).map(function (f) { return L === "es" ? f.name_es : f.name_en; }); };
    var h = '<div class="ir-head"><h2>' + esc(name) + '</h2><p>' + esc(place) + " · " + esc(t("checked")) + " " + esc(d.checked[L]) + "</p></div>";
    h += '<ul class="ir-chips">';
    ["strong", "neutral", "watch", "info", "pending"].forEach(function (k) { h += '<li class="ir-badge ir-r-' + k + '">' + esc(R[k]) + ": " + c[k] + "</li>"; });
    h += "</ul>";
    var list = function (a) { return a.length ? a.join(", ") : t("none"); };
    h += '<div class="ir-summary"><p>' + esc(fill(t("overall"), { s: c.strong, n: c.neutral, w: c.watch, i: c.info, p: c.pending })) + "</p>";
    h += "<p><strong>" + esc(t("strengths")) + ":</strong> " + esc(list(by("strong"))) + "</p>";
    h += "<p><strong>" + esc(t("watch")) + ":</strong> " + esc(list(by("watch"))) + "</p>";
    h += "<p><strong>" + esc(t("pending")) + ":</strong> " + esc(list(by("pending"))) + "</p></div>";
    h += '<ol class="ir-list">';
    d.factors.forEach(function (f, i) {
      var src = L === "es" ? f.src_es : f.src_en;
      h += '<li class="ir-item"><div class="ir-item-top"><h3><span>' + (i + 1) + ".</span>" + esc(L === "es" ? f.name_es : f.name_en) + '</h3><span class="ir-badge ir-r-' + f.rating + '">' + esc(R[f.rating]) + "</span></div>";
      h += "<p>" + esc(L === "es" ? f.es : f.en) + "</p>";
      h += '<p class="ir-src">' + esc(t("src")) + ": " + esc(src || t("noSrc")) + "</p></li>";
    });
    h += "</ol>";
    var wa = "https://wa.me/" + WA + "?text=" + encodeURIComponent(fill(t("waAsk"), { p: name }));
    h += '<div class="ir-cta"><a class="btn btn-wa" href="' + wa + '">' + esc(t("ask")) + '</a><a class="btn btn-ghost js-calendly" href="' + CAL + '" target="_blank" rel="noopener noreferrer">' + esc(t("book")) + '</a><a class="btn btn-ghost" href="#request" data-ir-req>' + esc(t("req")) + '</a><a class="btn btn-ghost" href="' + esc(d.url) + '">' + esc(t("page")) + "</a></div>";
    out.innerHTML = h;
    var rq = out.querySelector("[data-ir-req]");
    if (rq) rq.addEventListener("click", function () {
      var f = document.getElementById("ir-f-project"), a = document.getElementById("ir-f-area");
      if (f) f.value = name; if (a && !a.value) a.value = place;
    });
  }

  function load(slug) {
    if (!slug) { current = null; render(); return; }
    if (cache[slug]) { current = cache[slug]; render(); return; }
    out.innerHTML = '<p class="ir-empty">' + esc(t("loading")) + "</p>";
    fetch("/data/ir/" + encodeURIComponent(slug) + ".json").then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (d) { cache[slug] = d; if (pick && pick.value === slug) { current = d; render(); } })
      .catch(function () { out.innerHTML = '<p class="ir-empty">' + esc(t("fail")) + "</p>"; });
  }

  if (pick && out) {
    pick.addEventListener("change", function () {
      var s = pick.value;
      try { var u = new URL(location.href); if (s) u.searchParams.set("p", s); else u.searchParams.delete("p"); history.replaceState(null, "", u.pathname + u.search + u.hash); } catch (e) {}
      load(s);
    });
    var q = null;
    try { q = new URLSearchParams(location.search).get("p"); } catch (e) {}
    if (q && pick.querySelector('option[value="' + q.replace(/[^a-z0-9_-]/gi, "") + '"]')) { pick.value = q; load(q); } else render();
    new MutationObserver(function () { render(); }).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  }

  // ---- request form ----
  var form = document.getElementById("ir-form");
  if (!form) return;
  function val(n) { var el = form.elements[n]; if (!el) return ""; if (el.tagName === "SELECT") { var o = el.options[el.selectedIndex]; return o && o.value ? o.text.trim() : ""; } return (el.value || "").trim(); }
  function payload() {
    return { project: val("project"), area: val("area"), budget: val("budget"), goal: val("goal"), from_name: val("name"), phone: val("phone"), from_email: val("email"), page: location.href, reply_lang: lang() };
  }
  function lines(p, L) {
    var X = T[L];
    return [X.waIntro, X.lt + ": " + (L === "es" ? "Informe de inversión" : "Investment report"), X.proj + ": " + p.project, X.area + ": " + p.area, X.budget + ": " + p.budget,
      X.goal + ": " + p.goal, X.name + ": " + p.from_name, X.phone + ": " + p.phone, X.email + ": " + p.from_email, X.pageL + ": " + p.page];
  }
  function waUrl(p) { return "https://wa.me/" + WA + "?text=" + encodeURIComponent(lines(p, lang()).join("\n")); }
  var msg = form.querySelector("[data-ir-msg]"), okBox = form.querySelector("[data-ir-ok]"), okWa = form.querySelector("[data-ir-wa-continue]");
  function valid() {
    var p = payload(), consent = form.elements.consent && form.elements.consent.checked;
    if (form.elements.company_website && form.elements.company_website.value) return false;
    var good = p.from_name && p.project && (p.phone || p.from_email) && consent;
    if (msg) { msg.hidden = !!good; msg.textContent = good ? "" : t("need"); }
    return good;
  }
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (!valid()) return;
    var p = payload(), btn = form.querySelector("[type=submit]");
    if (okWa) okWa.href = waUrl(p);
    if (btn) btn.disabled = true;
    var summary = lines(p, "en").join("\n");
    var params = {
      lead_type: "Investment report", kind: "investment_report", project: p.project, area: p.area, budget: p.budget, goal: p.goal,
      from_name: p.from_name, from_email: p.from_email, phone: p.phone, page: p.page, reply_lang: p.reply_lang,
      to_name: "Jesus", to_email: "jesus@jm-realtor.com", email: "jesus@jm-realtor.com",
      registrant_name: p.from_name, registrant_email: p.from_email, registrant_phone: p.phone, registrant_income: p.budget,
      seminar_title: "Investment report request: " + (p.project || "project"), seminar_date: p.page, seminar_venue: p.area,
      subject: "Investment report request: " + (p.project || "project"), message: summary, reply_to: p.from_email || "jesus@jm-realtor.com"
    };
    fetch(EJ.api, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ service_id: EJ.service, template_id: EJ.template, user_id: EJ.key, template_params: params }) })
      .then(function (r) { if (!r.ok) throw new Error("EmailJS " + r.status); })
      .then(function () {
        if (okBox) { okBox.hidden = false; okBox.querySelector("p").textContent = t("ok"); }
        if (msg) msg.hidden = true;
        try { if (window.gtag) window.gtag("event", "investment_report_request"); } catch (x) {}
      })
      .catch(function () {
        if (msg) { msg.hidden = false; msg.textContent = t("err"); }
        if (okBox) { okBox.hidden = false; okBox.querySelector("p").textContent = ""; }
      })
      .then(function () { if (btn) btn.disabled = false; });
  });
  var waBtn = form.querySelector("[data-ir-wa]");
  if (waBtn) waBtn.addEventListener("click", function (e) {
    e.preventDefault();
    if (!valid()) return;
    window.open(waUrl(payload()), "_blank", "noopener");
  });
})();
