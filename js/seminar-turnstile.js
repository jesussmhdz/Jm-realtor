/* JM Realtor seminar registration: Cloudflare Turnstile + server-side verification.
   The widget token is sent with the registration to the Supabase Edge Function
   "seminar-register", which verifies it with Cloudflare (secret stays on the server)
   and stores the registration. Only the public site key is in this file. */
(function () {
  "use strict";
  var form = document.getElementById("registration-form");
  if (!form) return;

  var SITE_KEY = "0x4AAAAAAG3ZZN4c5PieZxdJ";
  var ENDPOINT = "https://olvqaqixypuasommmzbo.supabase.co/functions/v1/seminar-register";
  var EMAILJS_API = "https://api.emailjs.com/api/v1.0/email/send";
  var EMAILJS_PUBLIC_KEY = "vzVUbtkPjvHWfrKma";
  var EMAILJS_SERVICE_ID = "service_23h1tzg";
  var EMAILJS_NOTIFY = "template_l0hdbkn";
  var EMAILJS_CONFIRM = "template_j86sv0h";

  var TEXT = {
    en: {
      needCaptcha: "Please complete the security check (CAPTCHA) before registering.",
      captchaFailed: "The security check could not be verified. Please complete it again.",
      sending: "Sending…",
      thanks: "Thank you. Your registration has been received.",
      failed: "Registration could not be sent. You can send the same details by WhatsApp, or call +971 52 625 9218.",
      protected: "Protected by Cloudflare Turnstile.",
      sendEmail: "Send by email",
      sendWa: "Send by WhatsApp"
    },
    es: {
      needCaptcha: "Completa la verificación de seguridad (CAPTCHA) antes de registrarte.",
      captchaFailed: "No se pudo verificar la comprobación de seguridad. Complétala de nuevo, por favor.",
      sending: "Enviando…",
      thanks: "Gracias. Hemos recibido tu registro.",
      failed: "No se pudo enviar el registro. Puedes enviar los mismos datos por WhatsApp o llamar al +971 52 625 9218.",
      protected: "Protegido por Cloudflare Turnstile.",
      sendEmail: "Enviar por correo",
      sendWa: "Enviar por WhatsApp"
    }
  };
  function lang() { return document.documentElement.lang === "es" ? "es" : "en"; }
  function t(key) { return TEXT[lang()][key]; }

  var btn = document.getElementById("submit-btn") || form.querySelector("[type=submit]");
  var ok = document.getElementById("success-message");
  var err = document.getElementById("error-message");

  // Widget container, placed just above the Register / send buttons.
  var box = document.createElement("div");
  box.className = "jm-turnstile";
  box.id = "seminar-turnstile";
  var holder = document.createElement("div");
  holder.className = "jm-turnstile__widget";
  var note = document.createElement("p");
  note.className = "muted jm-turnstile__note";
  note.id = "seminar-turnstile-note";
  box.appendChild(holder);
  box.appendChild(note);
  var anchor = btn && btn.parentNode && btn.parentNode.classList.contains("form-send-row") ? btn.parentNode : btn;
  if (anchor && anchor.parentNode === form) form.insertBefore(box, anchor);
  else if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(box, anchor);
  else form.appendChild(box);

  var style = document.createElement("style");
  style.textContent = ".jm-turnstile{margin:4px 0 2px}.jm-turnstile__widget{min-height:65px}.jm-turnstile__note{font-size:.85em;margin:6px 0 0}.jm-turnstile.is-missing .jm-turnstile__widget{outline:2px solid #d9534f;outline-offset:3px;border-radius:4px}";
  document.head.appendChild(style);

  function theme() {
    return document.documentElement.getAttribute("data-theme") === "light" ? "light" : "dark";
  }
  function refreshNote() {
    note.textContent = t("protected");
    // site.js creates these buttons before the Spanish phrases load, so relabel them here.
    if (!busy && btn) btn.textContent = t("sendEmail");
    var wa = document.getElementById("seminar-wa-btn");
    if (wa) wa.textContent = t("sendWa");
  }
  refreshNote();

  var widgetId = null;
  var renderedTheme = null;
  function render() {
    if (!window.turnstile || widgetId !== null) return;
    renderedTheme = theme();
    widgetId = window.turnstile.render(holder, {
      sitekey: SITE_KEY,
      theme: renderedTheme,
      language: lang() === "es" ? "es" : "en",
      callback: function () { box.classList.remove("is-missing"); },
      "expired-callback": function () { try { window.turnstile.reset(widgetId); } catch (e) {} },
      "error-callback": function () { return false; }
    });
  }
  window.jmSeminarTurnstileOnload = render;
  if (window.turnstile) render();
  var api = document.createElement("script");
  api.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=jmSeminarTurnstileOnload";
  api.async = true;
  api.defer = true;
  document.head.appendChild(api);

  function rerender() {
    if (!window.turnstile || widgetId === null) return;
    try { window.turnstile.remove(widgetId); } catch (e) {}
    widgetId = null;
    holder.innerHTML = "";
    render();
  }
  new MutationObserver(function () {
    refreshNote();
    if (renderedTheme !== null && renderedTheme !== theme()) rerender();
  }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "lang"] });

  function token() {
    var v = "";
    try { if (window.turnstile && widgetId !== null) v = window.turnstile.getResponse(widgetId) || ""; } catch (e) {}
    if (!v) {
      var input = form.querySelector('[name="cf-turnstile-response"]');
      v = input ? input.value : "";
    }
    return v;
  }
  function resetWidget() { try { if (window.turnstile && widgetId !== null) window.turnstile.reset(widgetId); } catch (e) {} }

  function showError(msg) {
    if (ok) ok.hidden = true;
    if (err) { err.hidden = false; err.textContent = msg; }
  }

  function phoneValue() {
    var input = form.querySelector('input[name="user_phone"]');
    if (input && window.jmPhone && typeof window.jmPhone.getE164 === "function") {
      return window.jmPhone.getE164(input) || (input.value || "").trim();
    }
    return input ? (input.value || "").trim() : "";
  }

  function collect() {
    var venueEl = form.querySelector('input[name="venue"]:checked');
    var incomeEl = form.querySelector('input[name="income"]:checked');
    var curEl = form.querySelector('input[name="currency"]');
    var incomeLabel = "";
    if (incomeEl) {
      var lab = incomeEl.closest("label");
      var span = lab && lab.querySelector("[data-income-label]");
      incomeLabel = ((span || lab || incomeEl).textContent || "").replace(/\s+/g, " ").trim();
    }
    return {
      user_name: (form.user_name && form.user_name.value || "").trim(),
      user_phone: phoneValue(),
      user_email: (form.user_email && form.user_email.value || "").trim(),
      venue: venueEl ? venueEl.value : "",
      income: incomeLabel || (incomeEl ? incomeEl.value : ""),
      currency: ((curEl && curEl.value) || "AED").toUpperCase(),
      lang: lang()
    };
  }

  function emailJs(templateId, params) {
    return fetch(EMAILJS_API, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ service_id: EMAILJS_SERVICE_ID, template_id: templateId, user_id: EMAILJS_PUBLIC_KEY, template_params: params })
    }).then(function (res) {
      if (!res.ok) { var e = new Error("EmailJS " + res.status); e.status = res.status; throw e; }
      return true;
    });
  }

  // Same notification + confirmation emails as before, sent only after the server verified the CAPTCHA.
  function sendEmailsFromBrowser(d) {
    var income = d.income;
    var summary = ["New seminar registration - jm-realtor.com", "Name: " + d.user_name, "Phone: " + d.user_phone,
      "Email: " + d.user_email, "Venue: " + d.venue, "Income: " + income, "Currency: " + d.currency].join("\n");
    return emailJs(EMAILJS_NOTIFY, {
      to_name: "Jesus", to_email: "jesus@jm-realtor.com", email: "jesus@jm-realtor.com",
      from_name: d.user_name, name: d.user_name, phone: d.user_phone, from_email: d.user_email,
      registrant_name: d.user_name, registrant_email: d.user_email, registrant_phone: d.user_phone, registrant_income: income,
      income: income, currency: d.currency,
      seminar_title: "How to make wealth through UAE Real Estate", seminar_date: "[Date & time TBC]", seminar_venue: d.venue,
      message: summary, reply_to: d.user_email || "jesus@jm-realtor.com"
    }).then(function () {
      return emailJs(EMAILJS_CONFIRM, {
        name: d.user_name, email: d.user_email, phone: d.user_phone, income: income, currency: d.currency,
        seminar_title: "How to make wealth through UAE Real Estate", seminar_date: "[Date & time TBC]", seminar_venue: d.venue,
        reply_to: "jesus@jm-realtor.com"
      }).catch(function () { return null; });
    });
  }

  function track(name) {
    try { if (typeof window.gtag === "function" && window.__jmGaAllowed) window.gtag("event", name); } catch (e) {}
  }

  var busy = false;
  form.addEventListener("submit", function (event) {
    event.preventDefault();
    event.stopImmediatePropagation(); // replaces the old direct-to-EmailJS handler in site.js
    if (busy) return;
    if (ok) ok.hidden = true;
    if (err) err.hidden = true;
    if (!form.checkValidity()) { form.reportValidity(); return; }
    var tk = token();
    if (!tk) {
      box.classList.add("is-missing");
      showError(t("needCaptcha"));
      try { box.scrollIntoView({ block: "center", behavior: "smooth" }); } catch (e) {}
      return;
    }
    var data = collect();
    data.turnstile_token = tk;
    busy = true;
    var label = btn ? btn.textContent : "";
    if (btn) { btn.disabled = true; btn.textContent = t("sending"); }

    fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data)
    }).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (body) { return { status: res.status, body: body }; });
    }).then(function (r) {
      if (r.status === 403) {
        resetWidget();
        box.classList.add("is-missing");
        showError(t("captchaFailed"));
        return;
      }
      if (r.status !== 200 || !r.body || r.body.ok !== true) throw new Error("register " + r.status);
      var after = r.body.email_sent ? Promise.resolve() : sendEmailsFromBrowser(data).catch(function (e) {
        if (window.console && console.warn) console.warn("Seminar email notification failed", e && e.status);
      });
      return after.then(function () {
        track("lead_form_submitted");
        if (ok) { ok.hidden = false; ok.textContent = t("thanks"); }
        form.reset();
        resetWidget();
      });
    }).catch(function () {
      resetWidget();
      showError(t("failed"));
    }).then(function () {
      busy = false;
      if (btn) { btn.disabled = false; btn.textContent = label; }
    });
  }, true);
})();
