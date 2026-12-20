/* Investment Affordability Calculator (tools.html#affordability).
   "How much investment can one salary safely carry?" Built from Jesus's Claude calculator spec.
   All money is stored in AED; shown in the visitor's currency (window.jmFx) plus the EUR equivalent.
   Model (P = price = salary x multiple, B = monthly investment budget = salary x share):
     Off-plan, plan A/(100-A): down payment D% from savings; construction instalments = (A - D)% of P over the construction months
       (0 if D >= A); handover balance = (100 - max(A, D))% of P, paid by a bank mortgage (EMI) or a 0% post-handover plan.
     Ready: down payment D% + fee from savings; bank lends (100 - D)%; mortgage EMI from day one; rent can start immediately.
     Safe multiple = largest whole multiple where BOTH the construction instalments and the handover payment are <= B. */
(function () {
  "use strict";
  var PLANS = [20, 30, 40, 50, 60, 70, 80];
  var DEF = { status: "offplan", salary: 20000, share: 50, mult: 75, down: 20, fee: 4, plan: 50, constr: 4, fin: "bank", post: 3, rate: 3.75, term: 8, rent: 0 };
  var EPS = 1e-6;

  function num(x) { x = parseFloat(x); return isFinite(x) ? x : 0; }
  function clamp(x, lo, hi) { return Math.min(hi, Math.max(lo, x)); }
  function emiFactor(ratePct, years) {
    var n = Math.round(years * 12), r = ratePct / 100 / 12;
    if (n <= 0) return 0;
    if (r === 0) return 1 / n;
    return r / (1 - Math.pow(1 + r, -n));
  }
  function split(i, plan) {
    var d = i.down / 100;
    if (i.status === "ready") return { down: d, constr: 0, hand: 1 - d };
    var a = plan / 100;
    return { down: d, constr: Math.max(0, a - d), hand: 1 - Math.max(a, d) };
  }
  function handoverMonths(i) { return i.status !== "ready" && i.fin === "post" ? Math.round(i.post * 12) : Math.round(i.term * 12); }
  function handoverFactor(i) {
    if (i.status !== "ready" && i.fin === "post") { var m = handoverMonths(i); return m > 0 ? 1 / m : 0; }
    return emiFactor(i.rate, i.term);
  }
  function payments(i, P, plan) {
    var s = split(i, plan), cm = Math.round(i.constr * 12);
    var constrAmt = s.constr * P, handAmt = s.hand * P;
    var constrMonthly = i.status === "ready" ? 0 : (cm > 0 ? constrAmt / cm : 0);
    var handMonthly = handAmt * handoverFactor(i);
    var hm = handoverMonths(i);
    var interest = (i.status !== "ready" && i.fin === "post") ? 0 : Math.max(0, handMonthly * hm - handAmt);
    return { downAmt: s.down * P, constrAmt: constrAmt, handAmt: handAmt, constrMonthly: constrMonthly, handMonthly: handMonthly, constrMonths: cm, handMonths: hm, interest: interest };
  }
  function safeMultiple(i, plan, B) {
    var s = split(i, plan), S = i.salary, cm = Math.round(i.constr * 12);
    var mc = Infinity, mh = Infinity;
    if (i.status !== "ready" && s.constr > 0 && S > 0) mc = B * cm / (s.constr * S);
    var f = handoverFactor(i);
    if (s.hand > 0 && f > 0 && S > 0) mh = B / (s.hand * S * f);
    var m = Math.min(mc, mh);
    if (!isFinite(m)) return { mult: null, limit: null };
    var k = Math.floor(m + 1e-9);
    function fits(x) { var p = payments(i, S * x, plan); return p.constrMonthly <= B + EPS && p.handMonthly <= B + EPS; }
    while (k > 0 && !fits(k)) k--;
    while (k < 100000 && fits(k + 1)) k++;
    return { mult: k, limit: mc < mh ? "construction" : "handover", mc: mc, mh: mh };
  }
  function calc(i) {
    var o = { status: i.status };
    o.budget = i.salary * i.share / 100;
    o.price = i.salary * i.mult;
    o.downAmt = o.price * i.down / 100;
    o.feeAmt = o.price * i.fee / 100;
    o.savings = o.downAmt + o.feeAmt;
    var p = payments(i, o.price, i.plan);
    o.constrAmt = p.constrAmt; o.handAmt = p.handAmt;
    o.constrMonthly = p.constrMonthly; o.handMonthly = p.handMonthly;
    o.constrMonths = p.constrMonths; o.handMonths = p.handMonths; o.interest = p.interest;
    o.constrFits = o.constrMonthly <= o.budget + EPS;
    o.handFits = o.handMonthly <= o.budget + EPS;
    o.fits = o.constrFits && o.handFits;
    o.shareHigh = i.share > 50;
    o.familyLeft = i.salary * (1 - i.share / 100);
    o.safe = safeMultiple(i, i.plan, o.budget);
    o.plans = PLANS.map(function (pl) { var s = safeMultiple(i, pl, o.budget); return { plan: pl, mult: s.mult, limit: s.limit, price: s.mult == null ? null : s.mult * i.salary }; });
    o.totalCost = o.price + o.feeAmt + o.interest;
    o.peakMonthly = Math.max(o.constrMonthly, o.handMonthly);
    return o;
  }
  window.jmAffordabilityCalc = { calc: calc, safeMultiple: safeMultiple, payments: payments, emiFactor: emiFactor, PLANS: PLANS, DEF: DEF };

  /* ---------------- UI ---------------- */
  var root = document.getElementById("affordability");
  if (!root) return;
  var fx = window.jmFx;
  var $ = function (id) { return document.getElementById(id); };
  var DASH = "\u2014";

  function es() { return document.documentElement.lang === "es"; }
  function L(en, s) { return es() ? s : en; }
  function loc() { return es() ? "es-ES" : "en-GB"; }
  function cur() { var c = document.documentElement.getAttribute("data-currency") || "AED"; return fx && fx.CURRENCIES && fx.CURRENCIES.indexOf(c) >= 0 ? c : "AED"; }
  function toC(a) { return fx ? fx.toCurrency(a, cur()) : a; }
  function toA(v) { return fx ? fx.fromCurrency(v, cur()) : v; }
  function toEur(a) { return fx ? fx.toCurrency(a, "EUR") : a / 4.02395825; }
  function fmtN(v) { return Math.round(v).toLocaleString(loc()); }
  function money(aed) { return cur() + " " + fmtN(toC(aed)); }
  function eqText(aed) { return cur() !== "EUR" ? "\u2248 EUR " + fmtN(toEur(aed)) : "\u2248 AED " + fmtN(aed); }
  function pair(aed) { return money(aed) + " " + eqText(aed); }
  /* HTML version: the EUR/AED equivalent sits in .currency-note so the site-wide price converter leaves it alone */
  function pairHtml(aed) { return esc(money(aed)) + ' <span data-income-label>' + esc(eqText(aed)) + "</span>"; }
  function pct(x) { return (Math.round(x * 100) / 100).toLocaleString(loc(), { maximumFractionDigits: 2 }) + "%"; }
  function multTxt(m) { return m == null ? DASH : "\u00d7" + m; }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function compact(aed) {
    var c = cur(), v = toC(aed);
    if (Math.abs(v) >= 1e6) return c + " " + (v / 1e6).toLocaleString(loc(), { maximumFractionDigits: 2 }) + "M";
    if (Math.abs(v) >= 1e3) return c + " " + Math.round(v / 1e3).toLocaleString(loc()) + "k";
    return c + " " + fmtN(v);
  }
  function parseMoney(inp) { return Math.max(0, toA(window.jmNum ? window.jmNum.parse(inp.value) : num(inp.value))); }

  var el = {};
  ["project", "client", "salary", "share", "mult", "down", "fee", "plan", "constr", "post", "rate", "term", "rent"].forEach(function (k) { el[k] = $("af-" + k); });
  var out = {
    shareVal: $("af-share-val"), shareNote: $("af-share-note"), multVal: $("af-mult-val"), multNote: $("af-mult-note"),
    downVal: $("af-down-val"), downNote: $("af-down-note"), rec: $("af-rec"), results: $("af-results"), verdict: $("af-verdict"),
    charts: $("af-charts"), summary: $("af-summary"), status: $("af-status"), wa: $("af-wa")
  };

  var S = { status: DEF.status, fin: DEF.fin, salaryAed: DEF.salary, rentAed: 0 };
  var neutral = false;

  function setSeg(name, val) {
    root.querySelectorAll('[data-af-seg="' + name + '"]').forEach(function (b) {
      var on = b.getAttribute("data-val") === String(val);
      b.classList.toggle("is-on", on); b.setAttribute("aria-pressed", on ? "true" : "false");
    });
  }

  function inputs() {
    var termRaw = el.term.value.trim() === "" ? DEF.term : num(el.term.value);
    return {
      status: S.status, fin: S.fin, salary: S.salaryAed,
      share: num(el.share.value), mult: num(el.mult.value), down: num(el.down.value), fee: num(el.fee.value),
      plan: num(el.plan.value), constr: num(el.constr.value), post: num(el.post.value),
      rate: Math.max(0, num(el.rate.value)), term: clamp(termRaw || DEF.term, 1, 30), rent: S.rentAed
    };
  }

  function planLabel(p) { return p + "/" + (100 - p); }
  function feeLabel(f) { return f === 2 ? "ADM 2%" : f === 4 ? "DLD 4%" : L("no fee", "sin tasa"); }
  function yearsTxt(y) { return y.toLocaleString(loc(), { maximumFractionDigits: 1 }) + " " + (y === 1 ? L("year", "año") : L("years", "años")); }
  function ready() { return S.status === "ready"; }
  function postPlan() { return !ready() && S.fin === "post"; }
  function handName() {
    if (ready()) return L("Monthly mortgage payment", "Cuota mensual de la hipoteca");
    return postPlan() ? L("Post-handover monthly payment", "Pago mensual tras la entrega") : L("Monthly mortgage payment at handover", "Cuota mensual de la hipoteca en la entrega");
  }
  function limitName(limit) {
    if (limit === "construction") return L("the construction instalments", "las cuotas durante la construcción");
    if (postPlan()) return L("the post-handover payments", "los pagos tras la entrega");
    return L("the mortgage payment", "la cuota de la hipoteca");
  }

  function verdictText(o) {
    if (o.fits) return L("\u2713 Fits the budget: every monthly payment stays within ", "\u2713 Cabe en el presupuesto: cada pago mensual se mantiene dentro de ") + money(o.budget) + L(" a month.", " al mes.");
    var parts = [];
    if (!o.constrFits) parts.push(L("construction instalments ", "las cuotas de construcción ") + money(o.constrMonthly) + L("/month", "/mes"));
    if (!o.handFits) parts.push((postPlan() ? L("post-handover payment ", "el pago tras la entrega ") : L("mortgage payment ", "la cuota de la hipoteca ")) + money(o.handMonthly) + L("/month", "/mes"));
    return L("\u2717 Over budget: ", "\u2717 Fuera de presupuesto: ") + parts.join(L(" and ", " y ")) + L(" above ", " por encima de ") + money(o.budget) + L(" a month.", " al mes.");
  }
  function shareWarn(o, i) {
    return L("Investment share ", "La parte para inversión del ") + pct(i.share) + L(" is above the recommended 50%. The family keeps ", " supera el 50% recomendado. La familia se queda con ") + money(o.familyLeft) + L(" a month, and UAE banks may refuse a mortgage above 50% of salary.", " al mes, y los bancos de EAU pueden rechazar una hipoteca que supere el 50% del salario.");
  }

  function summaryLines(o, i) {
    var lines = [];
    var proj = el.project.value.trim(), client = el.client.value.trim();
    lines.push("*" + L("Property affordability study", "Estudio de capacidad de inversión") + "* \u00b7 JM Realtor");
    if (proj) lines.push(L("Project: ", "Proyecto: ") + proj);
    if (client) lines.push(L("Prepared for: ", "Preparado para: ") + client);
    lines.push("");
    lines.push(L("Property: ", "Inmueble: ") + (ready() ? L("Ready (completed)", "Listo (entregado)") : L("Off-plan", "Sobre plano")));
    lines.push(L("Monthly salary: ", "Salario mensual: ") + money(i.salary));
    lines.push(L("Share for investment: ", "Parte para inversión: ") + pct(i.share) + " (" + money(o.budget) + L("/month)", "/mes)"));
    lines.push(L("Total property price: ", "Precio total del inmueble: ") + pair(o.price) + " (" + multTxt(i.mult) + L(" salary)", " salario)"));
    if (!ready()) {
      lines.push(L("Payment plan: ", "Plan de pago: ") + planLabel(i.plan) + L(", construction ", ", construcción ") + yearsTxt(i.constr));
      lines.push(L("Handover balance: ", "Saldo en la entrega: ") + (postPlan() ? L("post-handover plan, 0% interest, ", "plan tras la entrega, 0% de interés, ") + yearsTxt(i.post) : L("bank mortgage, ", "hipoteca bancaria, ") + pct(i.rate) + ", " + yearsTxt(i.term)));
    } else {
      lines.push(L("Mortgage: ", "Hipoteca: ") + pct(100 - i.down) + L(" of the price, ", " del precio, ") + pct(i.rate) + ", " + yearsTxt(i.term));
    }
    lines.push(L("Down payment: ", "Entrada: ") + pct(i.down));
    lines.push(L("Savings needed now: ", "Ahorro necesario ahora: ") + money(o.savings) + " (" + L("down payment ", "entrada ") + money(o.downAmt) + " + " + feeLabel(i.fee) + " " + money(o.feeAmt) + ")");
    if (!ready()) lines.push(L("Construction instalment: ", "Cuota durante la construcción: ") + money(o.constrMonthly) + L("/month for ", "/mes durante ") + o.constrMonths + L(" months", " meses"));
    lines.push(handName() + ": " + money(o.handMonthly) + L("/month for ", "/mes durante ") + o.handMonths + L(" months", " meses"));
    if (i.rent > 0) lines.push(L("Expected monthly rent (illustrative): ", "Alquiler mensual esperado (ilustrativo): ") + money(i.rent));
    if (o.safe.mult != null) lines.push(L("Recommended max: ", "Máximo recomendado: ") + multTxt(o.safe.mult) + " (" + money(o.safe.mult * i.salary) + ")");
    lines.push("");
    lines.push(L("Result: ", "Resultado: ") + verdictText(o));
    if (o.shareHigh) lines.push(L("Note: ", "Nota: ") + shareWarn(o, i));
    lines.push("");
    lines.push(L("Illustrative figures, not a quote. No return is guaranteed.", "Cifras ilustrativas, no un presupuesto. No se garantiza ninguna rentabilidad."));
    lines.push("Jes\u00fas M \u00b7 JM Realtor");
    lines.push("WhatsApp: +971 52 625 9218");
    lines.push("https://www.jm-realtor.com");
    lines.push("Instagram: https://www.instagram.com/jesusmrealtor/");
    return lines;
  }

  /* ---------- render ---------- */
  var last = null, lastI = null;
  function render() {
    var i = inputs();
    neutral = el.salary.value.trim() === "" || i.salary <= 0;
    var o = calc(i);
    last = o; lastI = i;
    var readyMode = ready();
    root.classList.toggle("af-ready", readyMode);
    root.querySelectorAll("[data-af-offplan]").forEach(function (n) { n.hidden = readyMode; });
    root.querySelectorAll("[data-af-bank]").forEach(function (n) { n.hidden = postPlan(); });
    root.querySelectorAll("[data-af-post]").forEach(function (n) { n.hidden = !postPlan(); });
    root.querySelectorAll("[data-cur-label]").forEach(function (n) { n.textContent = cur(); });

    out.shareVal.textContent = pct(i.share) + " \u00b7 " + (neutral ? DASH : money(o.budget) + L("/month", "/mes"));
    if (o.shareHigh) {
      out.shareNote.className = "af-note af-note--bad";
      out.shareNote.textContent = L("Above the recommended 50%. The family keeps ", "Por encima del 50% recomendado. La familia se queda con ") + (neutral ? DASH : money(o.familyLeft)) + L(" a month (", " al mes (") + pct(100 - i.share) + L(" of the salary). During construction this can work if you really have that cash each month, but UAE banks may refuse a mortgage above 50% of salary.", " del salario). Durante la construcción puede funcionar si realmente dispones de ese dinero cada mes, pero los bancos de EAU pueden rechazar una hipoteca que supere el 50% del salario.");
    } else {
      out.shareNote.className = "af-note af-note--ok";
      out.shareNote.textContent = L("Recommended: do not exceed 50%. Banks cap total debt payments at 50% of income.", "Recomendado: no superar el 50%. Los bancos limitan el total de pagos de deuda al 50% de los ingresos.");
    }
    out.multVal.textContent = multTxt(i.mult);
    out.downVal.textContent = pct(i.down);

    root.setAttribute("data-af-state", neutral ? "none" : (o.fits && !o.shareHigh ? "good" : "bad"));

    if (neutral) {
      out.multNote.className = "af-note"; out.multNote.textContent = DASH;
      out.downNote.className = "af-note"; out.downNote.textContent = L("Savings needed now: ", "Ahorro necesario ahora: ") + DASH;
    } else {
      out.multNote.className = "af-note " + (o.fits ? "af-note--ok" : "af-note--bad");
      out.multNote.innerHTML = pairHtml(o.price) + " \u00b7 " + (o.fits ? L("\u2713 fits", "\u2713 cabe") : L("\u2717 over budget", "\u2717 fuera de presupuesto")) +
        (o.safe.mult != null ? " \u00b7 " + L("safe up to ", "seguro hasta ") + multTxt(o.safe.mult) + " (" + money(o.safe.mult * i.salary) + ")" : "");
      out.downNote.className = "af-note";
      out.downNote.innerHTML = esc(L("Savings needed now: ", "Ahorro necesario ahora: ")) + " " + pairHtml(o.savings) + " \u00b7 " + L("down payment ", "entrada ") + money(o.downAmt) + " + " + feeLabel(i.fee) + " " + money(o.feeAmt);
    }

    renderRec(o, i);
    renderResults(o, i);
    renderCharts(o, i);
    var txt = neutral ? "" : summaryLines(o, i).join("\n");
    out.summary.value = txt;
    out.wa.href = "https://wa.me/971526259218" + (txt ? "?text=" + encodeURIComponent(txt) : "");
  }

  function renderRec(o, i) {
    var title = '<h3 class="af-h">' + L("Recommended salary multiple", "Múltiplo de salario recomendado") + (ready() ? " \u00b7 " + L("Ready", "Listo") : " \u00b7 " + L("plan ", "plan ") + planLabel(i.plan)) + "</h3>";
    if (neutral || o.safe.mult == null) { out.rec.innerHTML = title + '<p class="af-rec-big">' + DASH + "</p>"; return; }
    var within = i.mult <= o.safe.mult;
    var h = title + '<div class="af-rec-row"><p class="af-rec-big">' + multTxt(o.safe.mult) + ' <small>' + pairHtml(o.safe.mult * i.salary) + "</small></p>" +
      '<button type="button" class="btn btn-gold af-use" id="af-use">' + L("Use this multiple", "Usar este múltiplo") + "</button></div>";
    h += '<p class="af-rec-limit">' + L("Limited by ", "Limitado por ") + limitName(o.safe.limit) + ". " +
      (within ? '<span class="af-ok">' + L("Your ", "Tu ") + multTxt(i.mult) + L(" is inside the safe range.", " está dentro del rango seguro.") + "</span>" : '<span class="af-bad">' + L("Your ", "Tu ") + multTxt(i.mult) + L(" is above the safe range.", " está por encima del rango seguro.") + "</span>") + "</p>";
    if (!ready()) {
      h += '<div class="af-planrow" role="list" aria-label="' + L("Safe multiple for each payment plan", "Múltiplo seguro para cada plan de pago") + '">';
      o.plans.forEach(function (p) {
        h += '<button type="button" role="listitem" class="af-planchip' + (p.plan === i.plan ? " is-on" : "") + '" data-af-plan="' + p.plan + '"><span>' + planLabel(p.plan) + "</span><strong>" + multTxt(p.mult) + "</strong></button>";
      });
      h += "</div>";
    }
    out.rec.innerHTML = h;
  }

  function card(label, value, sub, cls) {
    return '<div class="af-card' + (cls ? " " + cls : "") + '"><span>' + label + "</span><strong>" + value + "</strong>" + (sub ? "<small>" + sub + "</small>" : "") + "</div>";
  }
  function renderResults(o, i) {
    var D = DASH, h = "";
    var eq = cur() !== "EUR" ? "\u2248 EUR " + fmtN(toEur(o.price)) : "\u2248 AED " + fmtN(o.price);
    h += card(L("Total property price", "Precio total del inmueble"), neutral ? D : money(o.price), neutral ? "" : '<span data-income-label>' + eq + "</span>" + " \u00b7 " + multTxt(i.mult) + L(" salary", " salario"), "af-card--main");
    h += card(L("Savings needed now", "Ahorro necesario ahora"), neutral ? D : money(o.savings), neutral ? "" : L("down payment ", "entrada ") + money(o.downAmt) + " + " + feeLabel(i.fee) + " " + money(o.feeAmt));
    if (ready()) h += card(handName(), neutral ? D : money(o.handMonthly) + L("/month", "/mes"), neutral ? "" : pct(100 - i.down) + L(" mortgage, ", " de hipoteca, ") + pct(i.rate) + ", " + yearsTxt(i.term), !neutral && !o.handFits ? "af-card--bad" : "");
    else h += card(L("Construction monthly instalment", "Cuota mensual durante la construcción"), neutral ? D : money(o.constrMonthly) + L("/month", "/mes"), neutral ? "" : handName() + ": " + money(o.handMonthly) + L("/month", "/mes"), !neutral && (!o.constrFits || !o.handFits) ? "af-card--bad" : "");
    h += card(L("Recommended max safe price", "Precio máximo seguro recomendado"), neutral || o.safe.mult == null ? D : money(o.safe.mult * i.salary), neutral || o.safe.mult == null ? "" : multTxt(o.safe.mult) + L(" salary \u00b7 limited by ", " salario \u00b7 limitado por ") + limitName(o.safe.limit));
    out.results.innerHTML = h;

    if (neutral) { out.verdict.className = "af-verdict"; out.verdict.innerHTML = "<p>" + D + "</p>"; return; }
    out.verdict.className = "af-verdict " + (o.fits ? "af-verdict--ok" : "af-verdict--bad");
    var v = "<p>" + esc(verdictText(o)) + "</p>";
    if (o.shareHigh) v += '<p class="af-verdict-warn">' + esc(L("Warning: ", "Aviso: ") + shareWarn(o, i)) + "</p>";
    out.verdict.innerHTML = v;
  }

  /* ---------- charts (inline SVG) ---------- */
  function niceMax(v) {
    if (!(v > 0)) return 1;
    var p = Math.pow(10, Math.floor(Math.log10(v))), f = v / p;
    var m = f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10;
    return m * p;
  }
  function timeline(o) {
    var arr = [], m;
    if (!ready()) for (m = 1; m <= o.constrMonths; m++) arr.push({ m: m, v: o.constrMonthly, phase: "constr" });
    var start = arr.length;
    for (m = 1; m <= o.handMonths; m++) arr.push({ m: start + m, v: o.handMonthly, phase: "hand" });
    return arr;
  }
  function chartTimeline(o, i, forPrint) {
    var W = 640, H = 300, pl = 70, pr = 16, pt = 18, pb = 40;
    var data = timeline(o), n = data.length || 1;
    var rent = i.rent > 0 ? i.rent : 0;
    var maxV = niceMax(Math.max(o.budget, o.peakMonthly, rent) * 1.1);
    var iw = W - pl - pr, ih = H - pt - pb;
    var y = function (v) { return pt + ih - v / maxV * ih; };
    var bw = Math.max(0.6, iw / n - (n > 120 ? 0.2 : 0.8));
    var s = '<svg viewBox="0 0 ' + W + " " + H + '" class="af-svg" role="img" aria-label="' + L("Monthly payment over time", "Pago mensual a lo largo del tiempo") + '">';
    for (var t = 0; t <= 4; t++) {
      var v = maxV * t / 4, yy = y(v);
      s += '<line class="af-grid" x1="' + pl + '" x2="' + (W - pr) + '" y1="' + yy + '" y2="' + yy + '"/><text class="af-axis" x="' + (pl - 6) + '" y="' + (yy + 4) + '" text-anchor="end">' + esc(compact(v)) + "</text>";
    }
    data.forEach(function (d, k) {
      var yv = y(d.v), over = d.v > o.budget + EPS;
      s += '<rect class="af-bar af-bar--' + d.phase + (over ? " af-bar--over" : "") + '" data-k="' + k + '" x="' + (pl + k / n * iw + (iw / n - bw) / 2).toFixed(2) + '" y="' + yv.toFixed(2) + '" width="' + bw.toFixed(2) + '" height="' + Math.max(0, pt + ih - yv).toFixed(2) + '"/>';
    });
    var totalYears = n / 12, step = totalYears > 16 ? 4 : totalYears > 8 ? 2 : 1;
    for (var yr = 0; yr <= totalYears + 1e-9; yr += step) {
      var xx = pl + yr * 12 / n * iw;
      s += '<text class="af-axis" x="' + xx.toFixed(1) + '" y="' + (H - pb + 18) + '" text-anchor="middle">' + yr + "</text>";
    }
    s += '<text class="af-axis" x="' + (pl + iw / 2) + '" y="' + (H - 6) + '" text-anchor="middle">' + L("Years", "Años") + "</text>";
    if (!ready() && o.constrMonths > 0) {
      var hx = pl + o.constrMonths / n * iw;
      s += '<line class="af-handover" x1="' + hx.toFixed(1) + '" x2="' + hx.toFixed(1) + '" y1="' + pt + '" y2="' + (pt + ih) + '"/><text class="af-lbl" x="' + (hx + 4).toFixed(1) + '" y="' + (pt + 12) + '">' + L("Handover", "Entrega") + "</text>";
    } else if (ready()) {
      s += '<text class="af-lbl" x="' + (pl + 4) + '" y="' + (pt + 12) + '">' + L("Ready: mortgage from day one", "Listo: hipoteca desde el primer día") + "</text>";
    }
    var by = y(o.budget);
    s += '<line class="af-budget" x1="' + pl + '" x2="' + (W - pr) + '" y1="' + by.toFixed(1) + '" y2="' + by.toFixed(1) + '"/><text class="af-lbl af-lbl--budget" x="' + (W - pr - 2) + '" y="' + (by - 5).toFixed(1) + '" text-anchor="end">' + L("Budget ", "Presupuesto ") + esc(compact(o.budget)) + "</text>";
    if (rent) {
      var ry = y(rent);
      s += '<line class="af-rent" x1="' + pl + '" x2="' + (W - pr) + '" y1="' + ry.toFixed(1) + '" y2="' + ry.toFixed(1) + '"/><text class="af-lbl af-lbl--rent" x="' + (pl + 4) + '" y="' + (ry + 14).toFixed(1) + '">' + L("Expected rent ", "Alquiler esperado ") + esc(compact(rent)) + "</text>";
    }
    if (!forPrint) s += '<rect class="af-hover" x="' + pl + '" y="' + pt + '" width="' + iw + '" height="' + ih + '" fill="transparent" data-af-tl="1" data-pl="' + pl + '" data-iw="' + iw + '" data-n="' + n + '"/>';
    s += "</svg>";
    var legend = '<div class="af-legend">' + (ready() ? "" : '<span><i class="af-sw af-sw--constr"></i>' + L("Construction instalments", "Cuotas de construcción") + "</span>") +
      '<span><i class="af-sw af-sw--hand"></i>' + (postPlan() ? L("Post-handover payments", "Pagos tras la entrega") : L("Mortgage payments", "Cuotas de la hipoteca")) + "</span>" +
      '<span><i class="af-sw af-sw--budget"></i>' + L("Monthly investment budget", "Presupuesto mensual de inversión") + "</span>" +
      (rent ? '<span><i class="af-sw af-sw--rent"></i>' + L("Expected rent (illustrative)", "Alquiler esperado (ilustrativo)") + "</span>" : "") +
      '<span><i class="af-sw af-sw--over"></i>' + L("Above budget", "Por encima del presupuesto") + "</span></div>";
    return { svg: s, legend: legend, data: data };
  }

  function chartPlans(o, i, forPrint) {
    var W = 640, H = 300, pl = 64, pr = 16, pt = 26, pb = 44;
    var vals = o.plans.map(function (p) { return p.price || 0; });
    var maxV = niceMax(Math.max.apply(null, vals.concat([o.price])) * 1.12);
    var iw = W - pl - pr, ih = H - pt - pb, n = o.plans.length, slot = iw / n, bw = slot * 0.62;
    var y = function (v) { return pt + ih - v / maxV * ih; };
    var s = '<svg viewBox="0 0 ' + W + " " + H + '" class="af-svg" role="img" aria-label="' + L("Safe price for each payment plan", "Precio seguro para cada plan de pago") + '">';
    for (var t = 0; t <= 4; t++) {
      var v = maxV * t / 4, yy = y(v);
      s += '<line class="af-grid" x1="' + pl + '" x2="' + (W - pr) + '" y1="' + yy + '" y2="' + yy + '"/><text class="af-axis" x="' + (pl - 6) + '" y="' + (yy + 4) + '" text-anchor="end">' + esc(compact(v)) + "</text>";
    }
    o.plans.forEach(function (p, k) {
      var price = p.price || 0, yv = y(price), cx = pl + k * slot + slot / 2;
      var cls = "af-bar af-bar--plan" + (p.plan === i.plan ? " is-sel" : "");
      s += '<rect class="' + cls + '"' + (forPrint ? "" : ' data-af-planbar="' + k + '"') + ' x="' + (cx - bw / 2).toFixed(1) + '" y="' + yv.toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + Math.max(0, pt + ih - yv).toFixed(1) + '" rx="3"/>';
      s += '<text class="af-axis af-barval" x="' + cx.toFixed(1) + '" y="' + (yv - 6).toFixed(1) + '" text-anchor="middle">' + multTxt(p.mult) + "</text>";
      s += '<text class="af-axis' + (p.plan === i.plan ? " af-axis--sel" : "") + '" x="' + cx.toFixed(1) + '" y="' + (H - pb + 18) + '" text-anchor="middle">' + planLabel(p.plan) + "</text>";
    });
    var py = y(Math.min(o.price, maxV));
    // price marker: dashed line with its label on the right, on a small backing plate so bar labels stay readable
    var pl1 = L("Your price ", "Tu precio ") + compact(o.price), pw = pl1.length * 6.6 + 10;
    var ly = py > pt + 20 ? py - 18 : py + 4;
    s += '<line class="af-price" x1="' + pl + '" x2="' + (W - pr) + '" y1="' + py.toFixed(1) + '" y2="' + py.toFixed(1) + '"/>' +
      '<rect class="af-plate" x="' + (W - pr - pw).toFixed(1) + '" y="' + ly.toFixed(1) + '" width="' + pw.toFixed(1) + '" height="16" rx="4"/>' +
      '<text class="af-lbl af-lbl--price" x="' + (W - pr - 5) + '" y="' + (ly + 12).toFixed(1) + '" text-anchor="end">' + esc(pl1) + "</text>";
    s += "</svg>";
    var legend = '<div class="af-legend"><span><i class="af-sw af-sw--plan"></i>' + L("Safe price (bar label = salary multiple)", "Precio seguro (etiqueta = múltiplo de salario)") + '</span><span><i class="af-sw af-sw--sel"></i>' + L("Selected plan", "Plan seleccionado") + '</span><span><i class="af-sw af-sw--price"></i>' + L("Your property price", "Precio de tu inmueble") + "</span></div>";
    return { svg: s, legend: legend };
  }

  function costParts(o, i) {
    return [
      { k: "down", label: L("Down payment", "Entrada"), v: o.downAmt },
      { k: "fee", label: L("Registration fee (", "Tasa de registro (") + feeLabel(i.fee) + ")", v: o.feeAmt },
      { k: "constr", label: L("Construction instalments", "Cuotas de construcción"), v: ready() ? 0 : o.constrAmt },
      { k: "hand", label: postPlan() ? L("Handover balance (post-handover plan)", "Saldo en la entrega (plan tras la entrega)") : L("Handover principal (mortgage)", "Capital en la entrega (hipoteca)"), v: o.handAmt },
      { k: "int", label: L("Bank interest", "Intereses bancarios"), v: o.interest }
    ].filter(function (p) { return !(ready() && p.k === "constr") && !(p.k === "fee" && i.fee === 0) && !(p.k === "int" && postPlan()); });
  }
  function chartCost(o, i, forPrint) {
    var parts = costParts(o, i), total = parts.reduce(function (a, p) { return a + p.v; }, 0) || 1;
    var W = 640, x = 0;
    var s = '<svg viewBox="0 0 ' + W + ' 64" class="af-svg af-svg--stack" role="img" aria-label="' + L("Where the total cost goes", "Adónde va el coste total") + '">';
    parts.forEach(function (p, k) {
      var w = p.v / total * W;
      s += '<rect class="af-seg af-seg--' + p.k + '"' + (forPrint ? "" : ' data-af-costk="' + k + '"') + ' x="' + x.toFixed(1) + '" y="10" width="' + Math.max(0, w).toFixed(1) + '" height="42"/>';
      if (w > 50) s += '<text class="af-seglbl" x="' + (x + w / 2).toFixed(1) + '" y="36" text-anchor="middle">' + Math.round(p.v / total * 100) + "%</text>";
      x += w;
    });
    s += "</svg>";
    var legend = '<ul class="af-costlegend">' + parts.map(function (p) {
      return '<li><i class="af-sw af-seg--' + p.k + '"></i><span>' + esc(p.label) + "</span><strong>" + money(p.v) + "</strong><em>" + (Math.round(p.v / total * 1000) / 10).toLocaleString(loc()) + "%</em></li>";
    }).join("") + '<li class="af-costtotal"><span>' + L("Total paid", "Total pagado") + "</span><strong>" + money(total) + "</strong></li></ul>";
    return { svg: s, legend: legend, parts: parts };
  }

  var tlData = [], costData = [];
  function renderCharts(o, i) {
    if (neutral) { out.charts.innerHTML = '<p class="af-empty">' + DASH + "</p>"; tlData = []; return; }
    var a = chartTimeline(o, i), c = chartCost(o, i);
    tlData = a.data; costData = c.parts;
    var h = '<figure class="af-chart" id="af-chart-time"><figcaption>' + L("Monthly payment over time", "Pago mensual a lo largo del tiempo") + "</figcaption>" + a.svg + a.legend + '<div class="af-tip" hidden></div></figure>';
    if (!ready()) { var b = chartPlans(o, i); h += '<figure class="af-chart" id="af-chart-plans"><figcaption>' + L("Safe price for each payment plan", "Precio seguro para cada plan de pago") + "</figcaption>" + b.svg + b.legend + '<div class="af-tip" hidden></div></figure>'; }
    h += '<figure class="af-chart" id="af-chart-cost"><figcaption>' + L("Where the total cost goes", "Adónde va el coste total") + "</figcaption>" + c.svg + c.legend + '<div class="af-tip" hidden></div></figure>';
    out.charts.innerHTML = h;
  }

  function showTip(fig, html, ev) {
    var tip = fig.querySelector(".af-tip"); if (!tip) return;
    tip.innerHTML = html; tip.hidden = false;
    var r = fig.getBoundingClientRect();
    var x = ev.clientX - r.left, y = ev.clientY - r.top;
    tip.style.left = Math.max(4, Math.min(r.width - tip.offsetWidth - 4, x + 12)) + "px";
    tip.style.top = Math.max(4, y - tip.offsetHeight - 10) + "px";
  }
  out.charts.addEventListener("pointermove", function (ev) {
    var t = ev.target, fig = t.closest ? t.closest(".af-chart") : null; if (!fig || !last) return;
    var o = last, i = lastI;
    if (t.hasAttribute && t.hasAttribute("data-af-tl")) {
      var svg = t.ownerSVGElement, box = svg.getBoundingClientRect(), vb = svg.viewBox.baseVal;
      var sx = (ev.clientX - box.left) / box.width * vb.width;
      var pl = num(t.getAttribute("data-pl")), iw = num(t.getAttribute("data-iw")), n = num(t.getAttribute("data-n"));
      var k = Math.floor((sx - pl) / iw * n); k = clamp(k, 0, tlData.length - 1);
      var d = tlData[k]; if (!d) return;
      var phase = d.phase === "constr" ? L("Construction instalment", "Cuota de construcción") : (postPlan() ? L("Post-handover payment", "Pago tras la entrega") : L("Mortgage payment", "Cuota de la hipoteca"));
      showTip(fig, "<strong>" + L("Month ", "Mes ") + d.m + "</strong><br>" + phase + ": " + money(d.v) + "<br>" + L("Budget: ", "Presupuesto: ") + money(o.budget) + (i.rent > 0 ? "<br>" + L("Expected rent: ", "Alquiler esperado: ") + money(i.rent) : "") + (d.v > o.budget + EPS ? '<br><span class="af-bad">' + L("Above budget", "Por encima del presupuesto") + "</span>" : ""), ev);
    } else if (t.hasAttribute && t.hasAttribute("data-af-planbar")) {
      var p = o.plans[+t.getAttribute("data-af-planbar")];
      showTip(fig, "<strong>" + L("Plan ", "Plan ") + planLabel(p.plan) + "</strong><br>" + L("Safe up to ", "Seguro hasta ") + multTxt(p.mult) + " \u00b7 " + (p.price == null ? DASH : money(p.price)) + "<br>" + L("Limited by ", "Limitado por ") + limitName(p.limit), ev);
    } else if (t.hasAttribute && t.hasAttribute("data-af-costk")) {
      var q = costData[+t.getAttribute("data-af-costk")]; if (!q) return;
      showTip(fig, "<strong>" + esc(q.label) + "</strong><br>" + money(q.v), ev);
    } else { var tip = fig.querySelector(".af-tip"); if (tip) tip.hidden = true; }
  });
  out.charts.addEventListener("pointerleave", function () { out.charts.querySelectorAll(".af-tip").forEach(function (t) { t.hidden = true; }); });

  /* ---------- events ---------- */
  el.salary.addEventListener("input", function () { S.salaryAed = parseMoney(el.salary); render(); });
  el.rent.addEventListener("input", function () { S.rentAed = parseMoney(el.rent); render(); });
  ["share", "mult", "down", "fee", "plan", "constr", "post", "rate", "term"].forEach(function (k) {
    el[k].addEventListener("input", render); el[k].addEventListener("change", render);
  });
  root.querySelectorAll("[data-af-seg]").forEach(function (b) {
    b.addEventListener("click", function () {
      var name = b.getAttribute("data-af-seg"), val = b.getAttribute("data-val");
      S[name] = val; setSeg(name, val); render();
    });
  });
  out.rec.addEventListener("click", function (ev) {
    var t = ev.target.closest ? ev.target.closest("button") : null; if (!t || !last) return;
    if (t.id === "af-use" && last.safe.mult != null) {
      el.mult.value = String(clamp(last.safe.mult, num(el.mult.min), num(el.mult.max))); render();
    } else if (t.hasAttribute("data-af-plan")) {
      el.plan.value = t.getAttribute("data-af-plan"); render();
    }
  });

  function showMoney(inp, aed) { inp.value = window.jmNum ? window.jmNum.fmt(toC(aed), 2) : String(Math.round(toC(aed))); }

  function loadExample() {
    S.status = DEF.status; S.fin = DEF.fin; S.salaryAed = DEF.salary; S.rentAed = 0;
    setSeg("status", S.status); setSeg("fin", S.fin);
    el.share.value = DEF.share; el.mult.value = DEF.mult; el.down.value = DEF.down; el.fee.value = String(DEF.fee);
    el.plan.value = String(DEF.plan); el.constr.value = String(DEF.constr); el.post.value = String(DEF.post);
    el.rate.value = String(DEF.rate); el.term.value = String(DEF.term);
    el.project.value = ""; el.client.value = "";
    showMoney(el.salary, DEF.salary); showMoney(el.rent, 0);
    render();
  }
  // Reset: empty the number fields (blank), put sliders, selects and toggles back to their defaults; outputs show a dash. Currency, language and theme stay.
  $("af-reset").addEventListener("click", function () {
    S.salaryAed = 0; S.rentAed = 0; S.status = DEF.status; S.fin = DEF.fin;
    setSeg("status", S.status); setSeg("fin", S.fin);
    el.salary.value = ""; el.rent.value = ""; el.rate.value = ""; el.term.value = ""; el.project.value = ""; el.client.value = "";
    el.share.value = DEF.share; el.mult.value = DEF.mult; el.down.value = DEF.down; el.fee.value = String(DEF.fee);
    el.plan.value = String(DEF.plan); el.constr.value = String(DEF.constr); el.post.value = String(DEF.post);
    render();
  });
  $("af-example").addEventListener("click", loadExample);

  function status(t) { out.status.textContent = t; setTimeout(function () { if (out.status.textContent === t) out.status.textContent = ""; }, 3500); }
  $("af-copy").addEventListener("click", function () {
    var text = out.summary.value;
    if (!text) { status(L("Enter a salary first", "Introduce primero un salario")); return; }
    function fallback() {
      out.summary.focus(); out.summary.select();
      var ok = false; try { ok = document.execCommand("copy"); } catch (e) {}
      status(ok ? L("Summary copied", "Resumen copiado") : L("Select the text and copy it", "Selecciona el texto y cópialo"));
    }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { status(L("Summary copied", "Resumen copiado")); }, fallback);
    else fallback();
  });

  /* ---------- PDF report: drawn in the browser (canvas -> one-page A4 PDF with clickable links), no print dialog ----------
     The site's visitor protection hides the page when printing, so the report is built as a real PDF file instead. */
  var PDF_CSS = 'svg{font-family:Arial,Helvetica,sans-serif}.af-grid{stroke:#d9cdbd;stroke-width:1}.af-axis{fill:#3a322a;font-size:12px}.af-axis--sel{fill:#5c3a12;font-weight:700}.af-barval{fill:#16110e;font-weight:700}.af-lbl{fill:#3a322a;font-size:12px;font-weight:600}' +
    '.af-bar--constr{fill:#c8925a}.af-bar--hand{fill:#5b8def}.af-bar--over{fill:#e0524f}.af-bar--plan{fill:#e2c39f}.af-bar--plan.is-sel{fill:#c8925a}.af-budget{stroke:#16110e;stroke-width:1.6;stroke-dasharray:6 4}.af-price{stroke:#16110e;stroke-width:2;stroke-dasharray:7 5}.af-rent{stroke:#7a45b8;stroke-width:2;stroke-dasharray:2 3}.af-handover{stroke:#7a6f62;stroke-width:1.2;stroke-dasharray:3 3}' +
    '.af-seg--down{fill:#c8925a}.af-seg--fee{fill:#e0b07a}.af-seg--constr{fill:#5b8def}.af-seg--hand{fill:#2fbf71}.af-seg--int{fill:#b07ce8}.af-seglbl{fill:#0e1116;font-size:13px;font-weight:700}.af-plate{fill:#fff;opacity:.92}.af-hover{fill:transparent}';
  function svgImage(svg) {
    return new Promise(function (resolve) {
      var s = svg.replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" ').replace(">", "><style>" + PDF_CSS + "</style>");
      var img = new Image();
      img.onload = function () { resolve(img); };
      img.onerror = function () { resolve(null); };
      img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(s);
    });
  }
  function loadImg(src) {
    return new Promise(function (resolve) { var im = new Image(); im.onload = function () { resolve(im); }; im.onerror = function () { resolve(null); }; im.src = src; });
  }
  function wrapText(c, text, maxW) {
    var words = String(text).split(/\s+/), lines = [], cur = "";
    words.forEach(function (w) { var t = cur ? cur + " " + w : w; if (c.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; });
    if (cur) lines.push(cur);
    return lines;
  }
  function roundRect(c, x, y, w, h, r) {
    c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  }
  var SERIF = 'Georgia, "Times New Roman", serif', SANS = 'Arial, Helvetica, sans-serif';

  function buildReportCanvas(photo, imgs) {
    var o = last, i = lastI, SC = 2, W = 794, H = 1123;
    var cv = document.createElement("canvas"); cv.width = W * SC; cv.height = H * SC;
    var c = cv.getContext("2d"); c.scale(SC, SC);
    c.fillStyle = "#ffffff"; c.fillRect(0, 0, W, H);
    var M = 40, RW = W - 2 * M, links = [], y = 36;
    var proj = el.project.value.trim(), client = el.client.value.trim();
    var date = new Date().toLocaleDateString(es() ? "es-ES" : "en-GB", { day: "numeric", month: "long", year: "numeric" });
    function link(text, url, x, yy, align, font, color) {
      c.font = font; c.fillStyle = color; c.textAlign = align || "left"; c.fillText(text, x, yy);
      var w = c.measureText(text).width, x0 = align === "right" ? x - w : x;
      links.push({ x: x0, y: yy - 11, w: w, h: 15, url: url });
      c.textAlign = "left";
    }
    // header
    if (photo) {
      c.save(); c.beginPath(); c.arc(M + 32, y + 32, 32, 0, Math.PI * 2); c.clip();
      var sw = photo.width, sh = sw * 1.0, sy = photo.height * 0.02;
      c.drawImage(photo, 0, sy, sw, Math.min(sh, photo.height - sy), M, y, 64, 64); c.restore();
      c.beginPath(); c.arc(M + 32, y + 32, 32, 0, Math.PI * 2); c.strokeStyle = "#c8925a"; c.lineWidth = 2; c.stroke();
    }
    c.fillStyle = "#16110e"; c.font = "bold 20px " + SERIF; c.fillText("Jes\u00fas M", M + 78, y + 28);
    c.fillStyle = "#5c3a12"; c.font = "13px " + SANS; c.fillText(L("Real Estate Investment Advisor", "Asesor de Inversiones Inmobiliarias"), M + 78, y + 48);
    link("WhatsApp +971 52 625 9218", "https://wa.me/971526259218", W - M, y + 18, "right", "12px " + SANS, "#5c3a12");
    link("www.jm-realtor.com", "https://www.jm-realtor.com", W - M, y + 36, "right", "12px " + SANS, "#5c3a12");
    link("Instagram @jesusmrealtor", "https://www.instagram.com/jesusmrealtor/", W - M, y + 54, "right", "12px " + SANS, "#5c3a12");
    y += 76; c.strokeStyle = "#c8925a"; c.lineWidth = 2; c.beginPath(); c.moveTo(M, y); c.lineTo(W - M, y); c.stroke();
    y += 34;
    c.fillStyle = "#16110e"; c.font = "26px " + SERIF; c.fillText(L("Property affordability study", "Estudio de capacidad de inversi\u00f3n"), M, y);
    y += 20; c.font = "12px " + SANS; c.fillStyle = "#3a322a";
    var meta = (proj ? proj + " \u00b7 " : "") + (client ? L("Prepared for ", "Preparado para ") + client + " \u00b7 " : "") + date;
    c.fillText(meta, M, y);
    // verdict
    y += 14;
    var good = o.fits && !o.shareHigh;
    var vt = verdictText(o) + (o.shareHigh ? " " + L("Warning: ", "Aviso: ") + shareWarn(o, i) : "");
    c.font = "bold 12.5px " + SANS;
    var vl = wrapText(c, vt, RW - 24), vh = vl.length * 17 + 12;
    roundRect(c, M, y, RW, vh, 8); c.fillStyle = good ? "#e3f6ea" : "#fbe6e5"; c.fill(); c.strokeStyle = good ? "#2fbf71" : "#e0524f"; c.lineWidth = 1; c.stroke();
    c.fillStyle = good ? "#0e5a30" : "#8a1f1c";
    vl.forEach(function (ln, k) { c.fillText(ln, M + 12, y + 21 + k * 17); });
    y += vh + 12;
    // six figures
    var figs = [
      [L("Total property price", "Precio total del inmueble"), money(o.price) + " (" + multTxt(i.mult) + ")"],
      [L("Savings needed now", "Ahorro necesario ahora"), money(o.savings)],
      ready() ? [handName(), money(o.handMonthly) + L("/month", "/mes")] : [L("Construction instalment", "Cuota de construcci\u00f3n"), money(o.constrMonthly) + L("/month", "/mes")],
      ready() ? [L("Mortgage amount", "Importe de la hipoteca"), money(o.handAmt)] : [handName(), money(o.handMonthly) + L("/month", "/mes")],
      [L("Recommended max safe price", "Precio m\u00e1ximo seguro recomendado"), o.safe.mult == null ? DASH : money(o.safe.mult * i.salary) + " (" + multTxt(o.safe.mult) + ")"],
      [L("Expected monthly rent", "Alquiler mensual esperado"), i.rent > 0 ? money(i.rent) : DASH]
    ];
    var fw = (RW - 16) / 3, fh = 50;
    figs.forEach(function (f, k) {
      var fx0 = M + (k % 3) * (fw + 8), fy0 = y + Math.floor(k / 3) * (fh + 8);
      roundRect(c, fx0, fy0, fw, fh, 8); c.strokeStyle = "#c6b8a6"; c.lineWidth = 1; c.stroke();
      c.fillStyle = "#3a322a"; c.font = "11px " + SANS; c.fillText(f[0], fx0 + 10, fy0 + 18, fw - 20);
      c.fillStyle = "#16110e"; c.font = "bold 16px " + SANS; c.fillText(f[1], fx0 + 10, fy0 + 40, fw - 20);
    });
    y += 2 * fh + 8 + 24;
    // assumptions + phases
    var colW = (RW - 24) / 2;
    var asm = [
      L("Property: ", "Inmueble: ") + (ready() ? L("Ready (completed)", "Listo (entregado)") : L("Off-plan", "Sobre plano")),
      L("Monthly salary: ", "Salario mensual: ") + money(i.salary),
      L("Share for investment: ", "Parte para inversi\u00f3n: ") + pct(i.share) + " (" + money(o.budget) + L("/month)", "/mes)"),
      L("Down payment: ", "Entrada: ") + pct(i.down) + " \u00b7 " + L("Registration fee: ", "Tasa de registro: ") + feeLabel(i.fee)
    ];
    if (!ready()) asm.push(L("Payment plan: ", "Plan de pago: ") + planLabel(i.plan) + " \u00b7 " + L("Construction: ", "Construcci\u00f3n: ") + yearsTxt(i.constr));
    asm.push(postPlan() ? L("Handover balance: post-handover plan, 0% interest, ", "Saldo en la entrega: plan tras la entrega, 0% de inter\u00e9s, ") + yearsTxt(i.post) : L("Bank mortgage: ", "Hipoteca bancaria: ") + pct(i.rate) + ", " + yearsTxt(i.term));
    var ph = [L("Savings now: ", "Ahorro ahora: ") + money(o.downAmt) + " + " + money(o.feeAmt) + " = " + money(o.savings)];
    if (!ready()) ph.push(L("During construction: ", "Durante la construcci\u00f3n: ") + money(o.constrAmt) + " \u00b7 " + money(o.constrMonthly) + L("/month \u00d7 ", "/mes \u00d7 ") + o.constrMonths);
    ph.push((ready() ? L("Mortgage: ", "Hipoteca: ") : L("At and after handover: ", "En la entrega y despu\u00e9s: ")) + money(o.handAmt) + " \u00b7 " + money(o.handMonthly) + L("/month \u00d7 ", "/mes \u00d7 ") + o.handMonths);
    if (o.interest > 0) ph.push(L("Bank interest (total): ", "Intereses bancarios (total): ") + money(o.interest));
    if (o.safe.mult != null) ph.push(L("Safe up to ", "Seguro hasta ") + multTxt(o.safe.mult) + ", " + L("limited by ", "limitado por ") + limitName(o.safe.limit));
    [[L("Assumptions", "Supuestos"), asm, M], [L("Payment phases", "Fases de pago"), ph, M + colW + 24]].forEach(function (col) {
      c.fillStyle = "#5c3a12"; c.font = "bold 14px " + SERIF; c.fillText(col[0], col[2], y);
      c.fillStyle = "#16110e"; c.font = "12px " + SANS;
      col[1].forEach(function (t, k) { c.fillText("\u2022 " + t, col[2], y + 19 + k * 17, colW); });
    });
    y += 19 + Math.max(asm.length, ph.length) * 17 + 14;
    // charts
    function chartBox(img, title, x, yy, w, h) {
      roundRect(c, x, yy, w, h, 8); c.strokeStyle = "#c6b8a6"; c.lineWidth = 1; c.stroke();
      c.fillStyle = "#5c3a12"; c.font = "bold 12.5px " + SANS; c.fillText(title, x + 10, yy + 17);
      if (img) {
        var aw = w - 16, ah = h - 28, r = Math.min(aw / img.width, ah / img.height);
        c.drawImage(img, x + 8 + (aw - img.width * r) / 2, yy + 22, img.width * r, img.height * r);
      }
    }
    var bottom = H - 62;
    var avail = bottom - y;
    var h1 = Math.min(avail * 0.52, RW * 300 / 640 + 28);
    chartBox(imgs.time, L("Monthly payment over time", "Pago mensual a lo largo del tiempo"), M, y, RW, h1);
    y += h1 + 10;
    var h2 = bottom - y, cw = (RW - 10) / 2;
    if (!ready()) {
      chartBox(imgs.plans, L("Safe price for each payment plan", "Precio seguro para cada plan de pago"), M, y, cw, h2);
    }
    var cx0 = ready() ? M : M + cw + 10, cwid = ready() ? RW : cw;
    roundRect(c, cx0, y, cwid, h2, 8); c.strokeStyle = "#c6b8a6"; c.stroke();
    c.fillStyle = "#5c3a12"; c.font = "bold 12.5px " + SANS; c.fillText(L("Where the total cost goes", "Ad\u00f3nde va el coste total"), cx0 + 10, y + 17);
    if (imgs.cost) {
      var sw2 = cwid - 20, sh2 = Math.min(sw2 * 64 / 640, h2 * 0.3);
      c.drawImage(imgs.cost, cx0 + 10, y + 24, sw2, sh2);
      var parts = costParts(o, i), total = parts.reduce(function (a, p) { return a + p.v; }, 0) || 1;
      var cols = { down: "#c8925a", fee: "#e0b07a", constr: "#5b8def", hand: "#2fbf71", int: "#b07ce8" };
      var ly = y + 24 + sh2 + 20;
      parts.forEach(function (p) {
        c.fillStyle = cols[p.k]; c.fillRect(cx0 + 10, ly - 9, 10, 10);
        c.fillStyle = "#16110e"; c.font = "11.5px " + SANS; c.fillText(p.label, cx0 + 26, ly, cwid - 150);
        c.font = "bold 11.5px " + SANS; c.textAlign = "right"; c.fillText(money(p.v), cx0 + cwid - 52, ly);
        c.font = "11.5px " + SANS; c.fillStyle = "#3a322a"; c.fillText((Math.round(p.v / total * 1000) / 10).toLocaleString(loc()) + "%", cx0 + cwid - 10, ly);
        c.textAlign = "left"; ly += 17;
      });
      c.strokeStyle = "#c6b8a6"; c.beginPath(); c.moveTo(cx0 + 10, ly - 11); c.lineTo(cx0 + cwid - 10, ly - 11); c.stroke();
      c.fillStyle = "#16110e"; c.font = "bold 11.5px " + SANS; c.fillText(L("Total paid", "Total pagado"), cx0 + 26, ly + 2);
      c.textAlign = "right"; c.fillText(money(total), cx0 + cwid - 52, ly + 2); c.textAlign = "left";
    }
    // footer
    var fy = H - 50;
    c.strokeStyle = "#c6b8a6"; c.beginPath(); c.moveTo(M, fy); c.lineTo(W - M, fy); c.stroke();
    var f1 = "WhatsApp +971 52 625 9218", f2 = "www.jm-realtor.com", f3 = "instagram.com/jesusmrealtor";
    c.font = "11px " + SANS;
    var w1 = c.measureText(f1).width, w2 = c.measureText(f2).width, w3 = c.measureText(f3).width, sep = c.measureText("  \u00b7  ").width;
    sep = Math.max(sep, 18);
    var sx = (W - (w1 + w2 + w3 + 2 * sep)) / 2;
    link(f1, "https://wa.me/971526259218", sx, fy + 16, "left", "11px " + SANS, "#5c3a12");
    c.fillStyle = "#3a322a"; c.font = "11px " + SANS; c.fillText("  \u00b7  ", sx + w1, fy + 16);
    link(f2, "https://www.jm-realtor.com", sx + w1 + sep, fy + 16, "left", "11px " + SANS, "#5c3a12");
    c.fillStyle = "#3a322a"; c.font = "11px " + SANS; c.fillText("  \u00b7  ", sx + w1 + sep + w2, fy + 16);
    link(f3, "https://www.instagram.com/jesusmrealtor/", sx + w1 + 2 * sep + w2, fy + 16, "left", "11px " + SANS, "#5c3a12");
    c.fillStyle = "#3a322a"; c.font = "9px " + SANS;
    var dl = wrapText(c, L("Illustrative figures for planning only, not a quote or an offer. Interest rates, fees and bank approval depend on the lender and the project. Rent is an estimate, not guaranteed. No return is guaranteed.", "Cifras ilustrativas solo para planificar, no un presupuesto ni una oferta. Los tipos de inter\u00e9s, las tasas y la aprobaci\u00f3n bancaria dependen del banco y del proyecto. El alquiler es una estimaci\u00f3n, no est\u00e1 garantizado. No se garantiza ninguna rentabilidad."), RW);
    dl.forEach(function (ln, k) { c.textAlign = "center"; c.fillText(ln, W / 2, fy + 30 + k * 11); });
    c.textAlign = "left";
    return { canvas: cv, links: links, W: W, H: H };
  }

  /* minimal PDF writer: one A4 page with the report as a JPEG image plus link annotations */
  function makePdf(rep) {
    var dataUrl = rep.canvas.toDataURL("image/jpeg", 0.92);
    var bin = atob(dataUrl.split(",")[1]);
    var PW = 595.28, PH = 841.89, kx = PW / rep.W, ky = PH / rep.H;
    var objs = [];
    var annotRefs = rep.links.map(function (_, k) { return (6 + k) + " 0 R"; }).join(" ");
    objs[1] = "<< /Type /Catalog /Pages 2 0 R >>";
    objs[2] = "<< /Type /Pages /Kids [3 0 R] /Count 1 >>";
    objs[3] = "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 " + PW + " " + PH + "] /Resources << /XObject << /Im0 4 0 R >> /ProcSet [/PDF /ImageC] >> /Contents 5 0 R" + (rep.links.length ? " /Annots [" + annotRefs + "]" : "") + " >>";
    objs[4] = { dict: "<< /Type /XObject /Subtype /Image /Width " + rep.canvas.width + " /Height " + rep.canvas.height + " /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length " + bin.length + " >>", stream: bin };
    var content = "q " + PW + " 0 0 " + PH + " 0 0 cm /Im0 Do Q";
    objs[5] = { dict: "<< /Length " + content.length + " >>", stream: content };
    rep.links.forEach(function (l, k) {
      var x1 = (l.x * kx).toFixed(2), y2 = (PH - l.y * ky).toFixed(2), x2 = ((l.x + l.w) * kx).toFixed(2), y1 = (PH - (l.y + l.h) * ky).toFixed(2);
      objs[6 + k] = "<< /Type /Annot /Subtype /Link /Rect [" + x1 + " " + y1 + " " + x2 + " " + y2 + "] /Border [0 0 0] /A << /Type /Action /S /URI /URI (" + l.url + ") >> >>";
    });
    var out = "%PDF-1.4\n%\u00e2\u00e3\u00cf\u00d3\n", offs = [];
    for (var n = 1; n < objs.length; n++) {
      offs[n] = out.length;
      var ob = objs[n];
      out += n + " 0 obj\n" + (typeof ob === "string" ? ob : ob.dict + "\nstream\n" + ob.stream + "\nendstream") + "\nendobj\n";
    }
    var xref = out.length;
    out += "xref\n0 " + objs.length + "\n0000000000 65535 f \n";
    for (var m = 1; m < objs.length; m++) out += ("0000000000" + offs[m]).slice(-10) + " 00000 n \n";
    out += "trailer\n<< /Size " + objs.length + " /Root 1 0 R >>\nstartxref\n" + xref + "\n%%EOF\n";
    var bytes = new Uint8Array(out.length);
    for (var q = 0; q < out.length; q++) bytes[q] = out.charCodeAt(q) & 255;
    return new Blob([bytes], { type: "application/pdf" });
  }

  function downloadReport() {
    if (neutral || !last) { status(L("Enter a salary first", "Introduce primero un salario")); return; }
    status(L("Preparing the PDF\u2026", "Preparando el PDF\u2026"));
    var o = last, i = lastI;
    return Promise.all([
      loadImg("/img/jesus.jpg"),
      svgImage(chartTimeline(o, i, true).svg),
      ready() ? Promise.resolve(null) : svgImage(chartPlans(o, i, true).svg),
      svgImage(chartCost(o, i, true).svg)
    ]).then(function (r) {
      var rep = buildReportCanvas(r[0], { time: r[1], plans: r[2], cost: r[3] });
      var blob = makePdf(rep);
      window.jmAffordabilityCalc.lastReport = { links: rep.links };
      var name = "JM-Realtor-affordability-study" + (el.project.value.trim() ? "-" + el.project.value.trim().replace(/[^\w\-]+/g, "-") : "") + (es() ? "-ES" : "") + ".pdf";
      var url = URL.createObjectURL(blob), a = document.createElement("a");
      a.href = url; a.download = name; a.rel = "noopener"; a.style.display = "none";
      document.body.appendChild(a); a.click();
      setTimeout(function () { document.body.removeChild(a); URL.revokeObjectURL(url); }, 4000);
      status(L("PDF report downloaded", "Informe PDF descargado"));
    }).catch(function () { status(L("The PDF could not be created", "No se pudo crear el PDF")); });
  }
  $("af-pdf").addEventListener("click", function () { requestPdf(); });

  /* ---------- PDF lead gate: ask for name + WhatsApp once per tab, store the lead via the
     "calculator-lead" Edge Function, then download the PDF. If the lead cannot be saved
     (offline, timeout), the PDF is still downloaded so the visitor is never blocked. ---------- */
  var LEAD_ENDPOINT = "https://olvqaqixypuasommmzbo.supabase.co/functions/v1/calculator-lead";
  var LEAD_KEY = "jm-af-pdf-lead";
  var LEAD_TIMEOUT = 5000;
  var gate = $("af-gate"), gateForm = $("af-gate-form"), gateName = $("af-gate-name"), gateWa = $("af-gate-wa"),
      gateHp = $("af-gate-hp"), gateSubmit = $("af-gate-submit"), gateStatus = $("af-gate-status");
  var gateOpener = null, gateBusy = false;

  function savedLead() {
    try { var v = JSON.parse(sessionStorage.getItem(LEAD_KEY) || "null"); return v && v.name && v.whatsapp ? v : null; } catch (e) { return null; }
  }
  function saveLead(v) { try { sessionStorage.setItem(LEAD_KEY, JSON.stringify({ name: v.name, whatsapp: v.whatsapp })); } catch (e) {} }
  function digits(s) { return String(s || "").replace(/\D/g, "").length; }
  function waValue() {
    var v = gateWa.value.trim();
    if (window.jmPhone && typeof window.jmPhone.getE164 === "function") { var e = window.jmPhone.getE164(gateWa); if (e) return e; }
    return v;
  }
  function setErr(input, id, msg) {
    var box = $(id);
    if (msg) { box.textContent = msg; box.hidden = false; input.setAttribute("aria-invalid", "true"); }
    else { box.textContent = ""; box.hidden = true; input.removeAttribute("aria-invalid"); }
  }
  function validateGate() {
    var ok = true, first = null;
    var name = gateName.value.trim();
    if (!name) { setErr(gateName, "af-gate-name-err", L("Please enter your name.", "Indica tu nombre, por favor.")); ok = false; first = gateName; }
    else setErr(gateName, "af-gate-name-err", "");
    var wa = waValue();
    if (!wa) { setErr(gateWa, "af-gate-wa-err", L("Please enter your WhatsApp number.", "Indica tu n\u00famero de WhatsApp, por favor.")); ok = false; first = first || gateWa; }
    else if (digits(wa) < 7 || wa.length > 30) { setErr(gateWa, "af-gate-wa-err", L("Please enter a valid WhatsApp number with country code, e.g. +971 50 123 4567.", "Introduce un n\u00famero de WhatsApp v\u00e1lido con prefijo de pa\u00eds, p. ej. +971 50 123 4567.")); ok = false; first = first || gateWa; }
    else setErr(gateWa, "af-gate-wa-err", "");
    if (first) first.focus();
    return ok;
  }
  function leadPayload(lead, hp) {
    var i = lastI || inputs(), o = last;
    return {
      name: lead.name, whatsapp: lead.whatsapp, _hp: hp || "",
      project_name: el.project.value.trim(),
      property_status: i.status,
      salary_aed: Math.round(i.salary),
      property_price_aed: o ? Math.round(o.price) : null,
      payment_plan: i.status === "ready" ? "ready" : planLabel(i.plan),
      savings_needed_aed: o ? Math.round(o.savings) : null,
      lang: es() ? "es" : "en",
      page_url: location.origin + location.pathname
    };
  }
  function sendLead(lead, hp) {
    var ctrl = typeof AbortController === "function" ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, LEAD_TIMEOUT);
    var opts = { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(leadPayload(lead, hp)), keepalive: true };
    if (ctrl) opts.signal = ctrl.signal;
    return fetch(LEAD_ENDPOINT, opts).then(function (r) { clearTimeout(timer); return r.ok; }, function () { clearTimeout(timer); return false; });
  }
  function personalize(name) {
    if (el.client && !el.client.value.trim() && name) {
      el.client.value = name.slice(0, el.client.maxLength > 0 ? el.client.maxLength : 80);
      render();
    }
  }
  function openGate() {
    if (!gate || typeof gate.showModal !== "function") { downloadReport(); return; }
    gateOpener = document.activeElement;
    var prepared = el.client ? el.client.value.trim() : "";
    if (prepared && !gateName.value.trim()) gateName.value = prepared;
    setErr(gateName, "af-gate-name-err", ""); setErr(gateWa, "af-gate-wa-err", "");
    gateStatus.textContent = "";
    gateSubmit.disabled = false; gateSubmit.textContent = L("Download PDF", "Descargar PDF");
    gate.showModal();
    setTimeout(function () { (gateName.value.trim() ? gateWa : gateName).focus(); }, 30);
  }
  function closeGate() { if (gate && gate.open) gate.close(); }
  function finishDownload(saved) {
    return Promise.resolve(downloadReport()).then(function () {
      status(saved === false ? L("PDF report downloaded", "Informe PDF descargado") : L("Thank you! Your PDF study is downloading.", "\u00a1Gracias! Tu estudio en PDF se est\u00e1 descargando."));
    });
  }
  function requestPdf() {
    if (neutral || !last) { status(L("Enter a salary first", "Introduce primero un salario")); return; }
    var prev = savedLead();
    if (prev) {
      personalize(prev.name);
      sendLead(prev, "");
      finishDownload(true);
      return;
    }
    openGate();
  }
  if (gate && gateForm) {
    gateForm.addEventListener("submit", function (ev) {
      ev.preventDefault();
      if (gateBusy) return;
      if (!validateGate()) return;
      var lead = { name: gateName.value.trim().slice(0, 120), whatsapp: waValue().slice(0, 30) };
      var hp = gateHp ? gateHp.value : "";
      gateBusy = true;
      gateSubmit.disabled = true;
      gateSubmit.textContent = L("Preparing your PDF\u2026", "Preparando tu PDF\u2026");
      gateStatus.textContent = L("Preparing your PDF\u2026", "Preparando tu PDF\u2026");
      personalize(lead.name);
      if (!hp) saveLead(lead);
      sendLead(lead, hp).then(function (saved) {
        closeGate();
        gateBusy = false;
        gateSubmit.disabled = false;
        gateSubmit.textContent = L("Download PDF", "Descargar PDF");
        gateStatus.textContent = "";
        return finishDownload(saved);
      });
    });
    $("af-gate-close").addEventListener("click", closeGate);
    gate.addEventListener("click", function (ev) {
      if (ev.target !== gate) return;
      var r = gate.getBoundingClientRect();
      if (ev.clientX < r.left || ev.clientX > r.right || ev.clientY < r.top || ev.clientY > r.bottom) closeGate();
    });
    gate.addEventListener("close", function () { if (gateOpener && gateOpener.focus) { try { gateOpener.focus(); } catch (e) {} } });
    [gateName, gateWa].forEach(function (inp) {
      inp.addEventListener("input", function () { if (inp.getAttribute("aria-invalid") === "true") validateGateSoft(inp); });
    });
  }
  function validateGateSoft(inp) {
    if (inp === gateName && gateName.value.trim()) setErr(gateName, "af-gate-name-err", "");
    if (inp === gateWa && digits(waValue()) >= 7) setErr(gateWa, "af-gate-wa-err", "");
  }

  var lastCur = cur();
  new MutationObserver(function (m) {
    m.forEach(function (x) {
      if (x.attributeName === "data-currency" && cur() !== lastCur) {
        lastCur = cur();
        if (el.salary.value !== "") showMoney(el.salary, S.salaryAed);
        if (el.rent.value !== "") showMoney(el.rent, S.rentAed);
        render();
      }
      if (x.attributeName === "lang") render();
    });
  }).observe(document.documentElement, { attributes: true });

  setSeg("status", S.status); setSeg("fin", S.fin);
  showMoney(el.salary, S.salaryAed);
  if (el.rent.value === "") showMoney(el.rent, 0);
  render();
})();
