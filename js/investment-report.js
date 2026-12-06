/* JM investment report: request form (EmailJS + WhatsApp). Lead-capture only: no report data is published on the site. */
(function () {
  "use strict";
  var WA = "971526259218";
  var EJ = { key: "vzVUbtkPjvHWfrKma", service: "service_23h1tzg", template: "template_l0hdbkn", api: "https://api.emailjs.com/api/v1.0/email/send" };
  var T = {
    en: {
      need: "Please add your name, a WhatsApp number or email, the project, and tick the consent box.",
      ok: "Thank you. Jesús will review your request personally and send you your report. You can also continue on WhatsApp.",
      err: "The email could not be sent right now. Please send your request on WhatsApp instead.",
      intro: "Hello Jesús, I would like a free investment report from jm-realtor.com.", lt: "Lead type", leadType: "Investment report",
      proj: "Project", area: "City / area", budget: "Budget", goal: "Goal", name: "Name", phone: "WhatsApp", email: "Email", pageL: "Page"
    },
    es: {
      need: "Indique su nombre, un WhatsApp o email, el proyecto y marque la casilla de consentimiento.",
      ok: "Gracias. Jesús revisará su solicitud personalmente y le enviará su informe. También puede continuar por WhatsApp.",
      err: "Ahora mismo no se pudo enviar el email. Envíe su solicitud por WhatsApp.",
      intro: "Hola Jesús, quiero un informe de inversión gratuito desde jm-realtor.com.", lt: "Tipo de lead", leadType: "Informe de inversión",
      proj: "Proyecto", area: "Ciudad / zona", budget: "Presupuesto", goal: "Objetivo", name: "Nombre", phone: "WhatsApp", email: "Email", pageL: "Página"
    }
  };
  function lang() { return document.documentElement.lang === "es" ? "es" : "en"; }
  function t(k) { return T[lang()][k]; }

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

  var form = document.getElementById("ir-form");
  if (!form) return;
  var pick = document.getElementById("ir-f-pick"), other = document.getElementById("ir-f-other"), wrap = document.getElementById("ir-other-wrap"), area = document.getElementById("ir-f-area");
  var areaTouched = false;
  if (area) area.addEventListener("input", function () { areaTouched = true; });
  function sync() {
    var isOther = pick && pick.value === "other";
    if (wrap) wrap.hidden = !isOther;
    if (other) other.required = isOther;
    var o = pick && pick.options[pick.selectedIndex];
    if (area && o && o.getAttribute("data-area") && !areaTouched) area.value = o.getAttribute("data-area");
    if (isOther && area && !areaTouched) area.value = "";
  }
  if (pick) {
    pick.addEventListener("change", sync);
    var q = null;
    try { q = new URLSearchParams(location.search).get("p"); } catch (e) {}
    if (q && pick.querySelector('option[value="' + q.replace(/[^a-z0-9_-]/gi, "") + '"]')) { pick.value = q; }
    sync();
  }
  function val(n) { var el = form.elements[n]; if (!el) return ""; if (el.tagName === "SELECT") { var o = el.options[el.selectedIndex]; return o && o.value ? o.text.trim() : ""; } return (el.value || "").trim(); }
  function projectName() {
    if (!pick || !pick.value) return "";
    if (pick.value === "other") return (other && other.value || "").trim();
    var txt = pick.options[pick.selectedIndex].text; return txt.split(" · ")[0].trim();
  }
  function payload() {
    return { project: projectName(), slug: pick && pick.value !== "other" ? pick.value : "", area: val("area"), budget: val("budget"), goal: val("goal"), from_name: val("name"), phone: val("phone"), from_email: val("email"), page: location.href, reply_lang: lang() };
  }
  function lines(p, L) {
    var X = T[L];
    return [X.intro, X.lt + ": " + X.leadType, X.proj + ": " + p.project, X.area + ": " + p.area, X.budget + ": " + p.budget,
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
    var p = payload(), btn = form.querySelector("[type=submit]"), L = lang();
    if (okWa) okWa.href = waUrl(p);
    if (btn) btn.disabled = true;
    var subject = (L === "es" ? "Informe de inversión: " : "Investment report: ") + (p.project || "");
    var params = {
      lead_type: T[L].leadType, kind: "investment_report", project: p.project, project_slug: p.slug, area: p.area, budget: p.budget, goal: p.goal,
      from_name: p.from_name, from_email: p.from_email, phone: p.phone, page: p.page, reply_lang: p.reply_lang,
      to_name: "Jesus", to_email: "jesus@jm-realtor.com", email: "jesus@jm-realtor.com",
      registrant_name: p.from_name, registrant_email: p.from_email, registrant_phone: p.phone, registrant_income: p.budget,
      seminar_title: subject, seminar_date: p.page, seminar_venue: p.area, subject: subject,
      message: lines(p, L).join("\n"), reply_to: p.from_email || "jesus@jm-realtor.com"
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
