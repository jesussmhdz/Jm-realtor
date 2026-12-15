/* Resale cost calculator (tools.html#resale). Off-plan resale in Abu Dhabi, Dubai and Ras Al Khaimah.
   All money is stored in AED and shown in the visitor's chosen currency (window.jmFx, same as the other tools).
   Formulas (percentages on the stated base):
     refund = paid% x original            premium = selling - original          owner = refund + premium
     top-up = max(0, threshold% - paid%) x original                             to be paid = owner + top-up
     gov = gov% x selling   agency = agency% x selling   VAT = vat% x agency   fees = gov + agency + VAT + admin + NOC
     upfront = to be paid + fees          total cost = selling + fees            remaining = (100 - threshold)% x original */
(function () {
  "use strict";
  var WA = "971526259218";
  var EMIRATES = {
    ad: { pct: 2, en: "Abu Dhabi, ADREC", es: "Abu Dabi, ADREC" },
    dubai: { pct: 4, en: "Dubai, DLD", es: "Dubái, DLD" },
    rak: { pct: 2, en: "Ras Al Khaimah, RAK Land Department", es: "Ras Al Khaimah, Departamento de Tierras de RAK" }
  };

  function clamp(x, lo, hi) { return Math.min(hi, Math.max(lo, x)); }
  function num(x) { x = parseFloat(x); return isFinite(x) ? x : 0; }

  /* Pure calculation. All amounts in AED, all rates in percent. */
  function calc(i) {
    var orig = Math.max(0, num(i.orig)), sell = Math.max(0, num(i.sell));
    var paid = clamp(num(i.paidPct), 0, 100), thr = clamp(num(i.thrPct), 0, 100);
    var o = { orig: orig, sell: sell, paidPct: paid, thrPct: thr };
    o.refund = paid / 100 * orig;
    o.premium = sell - orig;
    o.premiumPct = orig ? o.premium / orig * 100 : 0;
    o.owner = o.refund + o.premium;
    o.topUpPct = Math.max(0, thr - paid);
    o.topUp = o.topUpPct / 100 * orig;
    o.toBePaid = o.owner + o.topUp;
    o.gov = Math.max(0, num(i.govPct)) / 100 * sell;
    o.agency = Math.max(0, num(i.agencyPct)) / 100 * sell;
    o.vat = Math.max(0, num(i.vatPct)) / 100 * o.agency;
    o.admin = Math.max(0, num(i.admin));
    o.noc = Math.max(0, num(i.noc));
    o.fees = o.gov + o.agency + o.vat + o.admin + o.noc;
    o.upfront = o.toBePaid + o.fees;
    o.totalCost = sell + o.fees;
    o.remainingPct = 100 - thr;
    o.remaining = o.remainingPct / 100 * orig;
    return o;
  }
  window.jmResaleCalc = { calc: calc };

  var root = document.getElementById("resale");
  if (!root) return;
  var fx = window.jmFx;
  var $ = function (id) { return document.getElementById(id); };
  var el = {};
  ["orig", "sell", "prempct", "prem", "paid", "thr", "emirate", "gov", "agency", "vat", "admin", "noc", "eur", "out", "premnote", "msg", "copy", "wa", "status"].forEach(function (k) { el[k] = $("rc-" + k); });

  function es() { return document.documentElement.lang === "es"; }
  function L(en, s) { return es() ? s : en; }
  function loc() { return es() ? "es-ES" : "en-GB"; }
  function cur() { var c = document.documentElement.getAttribute("data-currency") || "AED"; return fx && fx.CURRENCIES && fx.CURRENCIES.indexOf(c) >= 0 ? c : "AED"; }
  function toC(a) { return fx ? fx.toCurrency(a, cur()) : a; }
  function toA(v) { return fx ? fx.fromCurrency(v, cur()) : v; }
  function fmt(v, aedCents) {
    var d = aedCents && Math.abs(v - Math.round(v)) > 0.004 ? 2 : 0;
    return v.toLocaleString(loc(), { minimumFractionDigits: d, maximumFractionDigits: d });
  }
  var neutral = false; // true while the price fields are blank (after Reset): amounts show a dash
  var DASH = "\u2014";
  function money(aed) { if (neutral) return DASH; var c = cur(); return c + " " + fmt(toC(aed), c === "AED"); }
  function pct(x) { return (Math.round(x * 100) / 100).toLocaleString(loc(), { maximumFractionDigits: 2 }); }
  function inputVal(aed) { return window.jmNum.fmt(toC(aed), 2); }

  /* state: money in AED, premium % kept as a number */
  var S = { orig: 820000, sell: 836400, pct: 2, admin: 820, noc: 5250 };

  function eurRate() { var r = num(el.eur.value); return r > 0 ? r : 0; }
  function inputs() {
    return { orig: S.orig, sell: S.sell, paidPct: el.paid.value, thrPct: el.thr.value, govPct: el.gov.value, agencyPct: el.agency.value, vatPct: el.vat.value, admin: S.admin, noc: S.noc };
  }
  function paintMoneyInputs(skip) {
    var map = { orig: S.orig, sell: S.sell, prem: S.sell - S.orig, admin: S.admin, noc: S.noc };
    // a blank field whose value is 0 stays blank (so Reset leaves empty fields empty)
    Object.keys(map).forEach(function (k) { if (k !== skip && !(el[k].value === "" && map[k] === 0)) el[k].value = inputVal(map[k]); });
    if (skip !== "prempct" && !(el.prempct.value === "" && S.pct === 0)) el.prempct.value = String(Math.round(S.pct * 100) / 100);
  }
  function paintLabels() {
    var c = cur();
    root.querySelectorAll("[data-cur-label]").forEach(function (s) { s.textContent = c; });
  }

  function row(dt, dd, cls, key, aed) {
    return '<div' + (cls ? ' class="' + cls + '"' : "") + "><dt>" + dt + "</dt><dd" + (key ? ' data-k="' + key + '" data-v="' + aed + '"' : "") + ">" + dd + "</dd></div>";
  }
  function group(title, rows) { return '<dl class="tool-out rc-group"><h4>' + title + "</h4>" + rows + "</dl>"; }

  /* WhatsApp summary: Jesus's format, English, whole numbers with thousands commas. Amounts follow the selected site currency (same fx rates as the page outputs); AED text is unchanged. */
  function wn(x) { return Math.round(toC(x)).toLocaleString("en-US"); }
  function wp(x) { return (Math.round(x * 100) / 100).toLocaleString("en-US", { maximumFractionDigits: 2 }); }
  function message(o) {
    var C = " " + cur();
    var E = { tag: "\u{1F3F7}\uFE0F", up: "\u{1F4C8}", bag: "\u{1F4B0}", bld: "\u{1F3E2}", blue: "\u{1F537}", doc: "\u{1F4C4}", ok: "\u2705", cal: "\u{1F4C6}", phone: "\u{1F4F2}" };
    var sign = o.premiumPct >= 0 ? "+" : "";
    return [
      "*Resale Breakdown*",
      "",
      E.tag + " *Original price:* " + wn(o.orig) + C,
      E.up + " *Resale price (" + sign + wp(o.premiumPct) + "%):* " + wn(o.sell) + C,
      "",
      E.bag + " *To owner:* " + wn(o.owner) + C + " (" + wp(o.paidPct) + "% paid " + (o.premiumPct < 0 ? "- " + wp(-o.premiumPct) : "+ " + wp(o.premiumPct)) + "% premium)",
      E.bld + " *To developer (" + wp(o.topUpPct) + "% + resale policy " + wp(o.thrPct) + "%):* " + wn(o.topUp) + C,
      "",
      E.blue + " *Total to be paid (owner + developer):* " + wn(o.toBePaid) + C,
      "",
      E.doc + " *Fees:* " + wn(o.fees) + C,
      "\u2022 Government " + wp(num(el.gov.value)) + "%: " + wn(o.gov),
      "\u2022 Agency " + wp(num(el.agency.value)) + "% + VAT: " + wn(o.agency + o.vat),
      "\u2022 Admin: " + wn(o.admin),
      "\u2022 NOC: " + wn(o.noc),
      "",
      E.ok + " *Total upfront:* " + wn(o.upfront) + C,
      E.cal + " *Remaining " + wp(o.remainingPct) + "% to developer:* " + wn(o.remaining) + C + " (per payment plan)",
      "",
      "*Total cost:* " + wn(o.totalCost) + C,
      "",
      "Jes\u00FAs M \u2013 Real Estate Advisor",
      E.phone + " +971 52 625 9218"
    ].join("\n");
  }

  function render() {
    neutral = el.orig.value === "" && el.sell.value === "";
    var o = calc(inputs()), em = el.emirate.value, e = EMIRATES[em], rate = eurRate();
    var govLabel = L("Government fee (", "Tasa del gobierno (") + L(e.en, e.es) + ") " + pct(num(el.gov.value)) + L("% on selling price", "% sobre el precio de venta");
    // premium note
    var pn;
    if (neutral) pn = "";
    else if (Math.abs(o.premium) < 0.005) pn = L("No premium: selling at the original price", "Sin prima: se vende al precio original");
    else if (o.premium > 0) pn = L("Premium to owner: ", "Prima para el propietario: ") + money(o.premium) + " (" + pct(o.premiumPct) + L("% over original price)", "% sobre el precio original)");
    else pn = L("Discount to owner: ", "Descuento al propietario: ") + money(-o.premium) + " (" + pct(-o.premiumPct) + L("% under original price)", "% por debajo del precio original)");
    el.premnote.textContent = pn;

    var hero = '<div class="rc-hero"><div class="rc-card rc-card--pink"><span>' + L("Total upfront at transfer", "Total a pagar en la transferencia") + '</span><strong data-k="upfront" data-v="' + o.upfront + '">' + money(o.upfront) + "</strong><small>" + L("Owner + developer top-up + fees", "Propietario + complemento al promotor + tasas") + '</small></div>' +
      '<div class="rc-card"><span>' + L("Total cost to buyer", "Coste total para el comprador") + '</span><strong data-k="totalCost" data-v="' + o.totalCost + '">' + money(o.totalCost) + "</strong><small>" + L("Selling price + fees", "Precio de venta + tasas") + "</small></div></div>";
    var g1 = group(L("To owner (seller)", "Al propietario (vendedor)"),
      row(L("Refund of amount paid to developer (", "Reembolso de lo pagado al promotor (") + pct(o.paidPct) + "%)", money(o.refund), "", "refund", o.refund).replace('<div>', "<div>") +
      row(L("Premium (", "Prima (") + pct(o.premiumPct) + "%)", money(o.premium), "", "premium", o.premium) +
      row(L("Total to owner", "Total al propietario"), money(o.owner), "rc-total", "owner", o.owner));
    var g2 = group(L("To developer at transfer", "Al promotor en la transferencia"),
      row(L("Top-up to reach resale threshold (", "Complemento hasta el umbral de reventa (") + pct(o.thrPct) + "%)", money(o.topUp), "", "topUp", o.topUp) +
      row(L("Total to be paid (owner + developer)", "Total a pagar (propietario + promotor)"), money(o.toBePaid), "rc-total", "toBePaid", o.toBePaid));
    var g3 = group(L("Fees", "Tasas"),
      row(govLabel, money(o.gov), "", "gov", o.gov) +
      row(L("Agency fee ", "Comisión de agencia ") + pct(num(el.agency.value)) + L("% on selling price", "% sobre el precio de venta"), money(o.agency), "", "agency", o.agency) +
      row(L("VAT ", "IVA ") + pct(num(el.vat.value)) + L("% on agency fee", "% sobre la comisión de agencia"), money(o.vat), "", "vat", o.vat) +
      row(L("Admin fee", "Tasa administrativa"), money(o.admin), "", "admin", o.admin) +
      row(L("NOC fee", "Tasa NOC"), money(o.noc), "", "noc", o.noc) +
      row(L("Total fees", "Total de tasas"), money(o.fees), "rc-total", "fees", o.fees));
    var sum = row(L("Total upfront at transfer", "Total a pagar en la transferencia"), money(o.upfront), "", "upfront2", o.upfront) +
      row(neutral ? L("Remaining to developer per payment plan", "Pendiente al promotor según el plan de pago") : L("Remaining to developer (", "Pendiente al promotor (") + pct(o.remainingPct) + L("%) per payment plan", "%) según el plan de pago"), money(o.remaining), "", "remaining", o.remaining) +
      row(L("Total cost (selling price + fees)", "Coste total (precio de venta + tasas)"), money(o.totalCost), "rc-total", "totalCost2", o.totalCost);
    if (rate) sum += row(L("Upfront in EUR at ", "A pagar en EUR a ") + pct(rate), neutral ? DASH : "EUR " + fmt(o.upfront / rate, false), "", "upfrontEur", o.upfront / rate) +
      row(L("Total cost in EUR at ", "Coste total en EUR a ") + pct(rate), neutral ? DASH : "EUR " + fmt(o.totalCost / rate, false), "", "totalCostEur", o.totalCost / rate);
    var warn = "";
    if (o.paidPct > o.thrPct) warn = '<p class="rc-msg-note">' + L("The amount already paid is above the threshold, so no top-up is needed.", "Lo ya pagado supera el umbral, así que no hace falta complemento.") + "</p>";
    el.out.innerHTML = hero + g1 + g2 + g3 + group(L("Summary", "Resumen"), sum) + warn;

    var msg = neutral ? "" : message(o);
    el.msg.value = msg;
    el.wa.href = "https://wa.me/" + WA + (msg ? "?text=" + encodeURIComponent(msg) : "");
  }

  // Reset: empty every number field (blank, not the example values); the emirate goes back to its default option. Currency and language stay as they are.
  var resetBtn = $("rc-reset");
  if (resetBtn) resetBtn.addEventListener("click", function () {
    S.orig = 0; S.sell = 0; S.pct = 0; S.admin = 0; S.noc = 0;
    ["orig", "sell", "prempct", "prem", "paid", "thr", "gov", "agency", "vat", "admin", "noc", "eur"].forEach(function (k) { el[k].value = ""; });
    var d = 0; [].forEach.call(el.emirate.options, function (o, k) { if (o.defaultSelected) d = k; });
    el.emirate.selectedIndex = d;
    render();
  });

  function setPremiumFromSell() { S.pct = S.orig ? (S.sell - S.orig) / S.orig * 100 : 0; }
  function onMoney(key) {
    var v = Math.max(0, toA(window.jmNum.parse(el[key].value)));
    if (key === "orig") { S.orig = v; S.sell = S.orig * (1 + S.pct / 100); paintMoneyInputs("orig"); }
    else if (key === "sell") { S.sell = v; setPremiumFromSell(); paintMoneyInputs("sell"); }
    else if (key === "prem") { S.sell = Math.max(0, S.orig + toA(window.jmNum.parse(el.prem.value))); setPremiumFromSell(); paintMoneyInputs("prem"); }
    else if (key === "prempct") { S.pct = Math.max(-100, num(el.prempct.value)); S.sell = S.orig * (1 + S.pct / 100); paintMoneyInputs("prempct"); }
    else if (key === "admin") S.admin = v;
    else if (key === "noc") S.noc = v;
    render();
  }
  ["orig", "sell", "prem", "prempct", "admin", "noc"].forEach(function (k) { el[k].addEventListener("input", function () { onMoney(k); }); });
  ["paid", "thr", "gov", "agency", "vat", "eur"].forEach(function (k) { el[k].addEventListener("input", render); });
  el.emirate.addEventListener("change", function () { el.gov.value = String(EMIRATES[el.emirate.value].pct); render(); });

  function status(t) { el.status.textContent = t; setTimeout(function () { if (el.status.textContent === t) el.status.textContent = ""; }, 3500); }
  el.copy.addEventListener("click", function () {
    var text = el.msg.value;
    if (!text) { status(L("Enter the prices first", "Introduce primero los precios")); return; }
    function fallback() {
      el.msg.focus(); el.msg.select();
      var ok = false; try { ok = document.execCommand("copy"); } catch (e) {}
      status(ok ? L("Message copied", "Mensaje copiado") : L("Select the text and copy it", "Selecciona el texto y cópialo"));
    }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { status(L("Message copied", "Mensaje copiado")); }, fallback);
    else fallback();
  });

  new MutationObserver(function (m) {
    m.forEach(function (x) {
      if (x.attributeName === "data-currency") { paintLabels(); paintMoneyInputs(); render(); }
      if (x.attributeName === "lang") render();
    });
  }).observe(document.documentElement, { attributes: true });

  paintLabels(); paintMoneyInputs(); render();
})();
