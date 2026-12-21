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
  var DEF = { status: "offplan", salary: 20000, share: 50, mult: 75, down: 20, fee: 4, plan: 50, constr: 4, fin: "bank", post: 3, rate: 3.75, term: 8, rent: 0, age: 35 };
  /* Client age and the UAE bank rule: a mortgage must be repaid by age 65. Bank maximum term 25 years. */
  var BANK_MAX_YEARS = 25, AGE_LIMIT = 65, AGE_MIN = 18, AGE_MAX = 100, TERM_MIN = 1;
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
  ["project", "client", "salary", "share", "mult", "down", "fee", "plan", "constr", "post", "rate", "term", "rent", "age"].forEach(function (k) { el[k] = $("af-" + k); });
  el.ageRange = $("af-age-range"); el.termRange = $("af-term-range");
  var out = {
    shareVal: $("af-share-val"), shareNote: $("af-share-note"), multVal: $("af-mult-val"), multNote: $("af-mult-note"),
    downVal: $("af-down-val"), downNote: $("af-down-note"), rec: $("af-rec"), results: $("af-results"), verdict: $("af-verdict"),
    charts: $("af-charts"), summary: $("af-summary"), status: $("af-status"), wa: $("af-wa")
  };

  var S = { status: DEF.status, fin: DEF.fin, salaryAed: DEF.salary, rentAed: 0, age: DEF.age, term: DEF.term };
  var neutral = false;

  function setSeg(name, val) {
    root.querySelectorAll('[data-af-seg="' + name + '"]').forEach(function (b) {
      var on = b.getAttribute("data-val") === String(val);
      b.classList.toggle("is-on", on); b.setAttribute("aria-pressed", on ? "true" : "false");
    });
  }

  /* Age used for the cap: blank -> default; out-of-range typing is held inside 18..100 so the maths never breaks. */
  function ageNow() {
    var a = S.age;
    if (typeof a !== "number" || !isFinite(a)) a = DEF.age;
    return clamp(Math.round(a), AGE_MIN, AGE_MAX);
  }
  function yearsToAgeLimit(age) { return AGE_LIMIT - age; }
  function maxTermFor(age) { return Math.max(TERM_MIN, Math.min(BANK_MAX_YEARS, yearsToAgeLimit(age))); }
  function setTermMax(maxT) {
    [el.term, el.termRange].forEach(function (n) { if (n) n.max = String(maxT); });
    var lbl = $("af-term-maxlbl"); if (lbl) lbl.textContent = String(maxT);
  }
  /* Keep the chosen term within [1, maxTerm]; returns the effective term. */
  function effectiveTerm(maxT) {
    var t = S.term;
    if (typeof t !== "number" || !isFinite(t) || t <= 0) t = DEF.term;
    t = clamp(Math.round(t), TERM_MIN, maxT);
    return t;
  }
  function paintRange(r) {
    if (!r) return;
    var lo = num(r.min), hi = num(r.max), v = num(r.value);
    var p = hi > lo ? (v - lo) / (hi - lo) * 100 : 100;
    r.style.setProperty("--af-p", clamp(p, 0, 100).toFixed(2) + "%");
  }

  function inputs() {
    var age = ageNow(), maxT = maxTermFor(age);
    return {
      age: age, maxTerm: maxT,
      status: S.status, fin: S.fin, salary: S.salaryAed,
      share: num(el.share.value), mult: num(el.mult.value), down: num(el.down.value), fee: num(el.fee.value),
      plan: num(el.plan.value), constr: num(el.constr.value), post: num(el.post.value),
      rate: Math.max(0, num(el.rate.value)), term: effectiveTerm(maxT), rent: S.rentAed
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
    lines.push(ageSummary(i));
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

  function yrsWord(y) { return y === 1 ? L("yr", "año") : L("yrs", "años"); }
  function capText(i) {
    var y = yearsToAgeLimit(i.age);
    if (y <= 0) return L("Age " + i.age + ": at or above the UAE mortgage age limit of 65, so a bank mortgage is normally not available (term shown: 1 yr).",
                         "Edad " + i.age + ": igual o superior al límite de 65 años para hipotecas en EAU, por lo que normalmente no hay hipoteca bancaria (plazo mostrado: 1 año).");
    if (y <= BANK_MAX_YEARS) return L("Age cap (65 − " + i.age + "): max " + y + " " + yrsWord(y), "Tope por edad (65 − " + i.age + "): máx. " + y + " " + (y === 1 ? "año" : "años"));
    return L("To age 65: " + y + " yrs (bank max: " + BANK_MAX_YEARS + " yrs)", "Hasta 65 años: " + y + " años (máx. banco: " + BANK_MAX_YEARS + " años)");
  }
  function ageSummary(i) {
    var t = L("Client age: ", "Edad del cliente: ") + i.age + " " + L("years", "años");
    if (postPlan()) return t;
    return t + " · " + L("Max mortgage term: ", "Plazo máximo de hipoteca: ") + i.maxTerm + " " + L("years", "años") + " (" + capText(i) + ")";
  }

  function syncAgeTermUI(i) {
    var ageBlank = el.age.value.trim() === "" && document.activeElement !== el.age;
    // age slider + output
    if (el.ageRange) { el.ageRange.value = String(clamp(i.age, AGE_MIN, 64)); paintRange(el.ageRange); }
    var av = $("af-age-val"); if (av) av.textContent = ageBlank ? DASH : String(i.age);
    var an = $("af-age-note");
    if (an) {
      if (i.age >= AGE_LIMIT) {
        an.className = "af-note af-note--bad";
        an.textContent = L("UAE bank mortgages must be repaid by age 65, so from age 65 a bank mortgage is normally not available.", "Las hipotecas bancarias en EAU deben estar pagadas antes de los 65 años; a partir de los 65 normalmente no hay hipoteca bancaria.");
      } else {
        an.className = "af-note";
        an.textContent = L("UAE bank mortgages must be repaid by age 65.", "Las hipotecas bancarias en EAU deben estar pagadas antes de los 65 años.") +
          (S.ageRaw != null && S.ageRaw < AGE_MIN ? " " + L("Minimum age used: 18.", "Edad mínima utilizada: 18.") : "");
      }
    }
    // term: dynamic max + clamp
    setTermMax(i.maxTerm);
    var termBlank = el.term.value.trim() === "" && document.activeElement !== el.term;
    if (!termBlank && document.activeElement !== el.term && el.term.value !== String(i.term)) el.term.value = String(i.term);
    if (el.termRange) { el.termRange.value = String(i.term); paintRange(el.termRange); }
    var tv = $("af-term-val"); if (tv) tv.textContent = termBlank ? DASH : yearsTxt(i.term);
    var cn = $("af-term-cap");
    if (cn) {
      var txt = capText(i);
      if (S.termClamped) txt += " " + L("Term reduced to " + i.term + " " + yrsWord(i.term) + " to fit the age cap.", "Plazo reducido a " + i.term + " " + (i.term === 1 ? "año" : "años") + " para respetar el tope por edad.");
      cn.className = "af-note af-capnote" + (yearsToAgeLimit(i.age) <= BANK_MAX_YEARS ? " af-capnote--active" : "");
      cn.textContent = txt;
    }
  }

  /* ---------- render ---------- */
  var last = null, lastI = null;
  function render() {
    var i = inputs();
    syncAgeTermUI(i);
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
  ["share", "mult", "down", "fee", "plan", "constr", "post", "rate"].forEach(function (k) {
    el[k].addEventListener("input", render); el[k].addEventListener("change", render);
  });

  /* ---------- client age + mortgage term: slider ("barra") and typed number ("a dedo"), two-way ---------- */
  function parseIntSafe(v) { v = String(v).trim().replace(",", "."); if (v === "") return null; var x = parseFloat(v); return isFinite(x) ? Math.round(x) : null; }
  function applyAge(a, fromTyping) {
    S.ageRaw = a;
    if (a == null) { S.age = DEF.age; }
    else if (fromTyping) { S.age = a; }            // ageNow() clamps to 18..100 for the maths
    else { S.age = clamp(a, AGE_MIN, 64); }
    // clamp the term down if the new cap is lower
    var maxT = maxTermFor(ageNow());
    if (S.term > maxT) { S.term = maxT; S.termClamped = true; if (el.term.value.trim() !== "") el.term.value = String(maxT); }
    else { S.termClamped = false; }
    if (!fromTyping && el.age) el.age.value = String(S.age);
    if (fromTyping && el.ageRange) el.ageRange.value = String(clamp(ageNow(), AGE_MIN, 64));
    render();
  }
  function applyTerm(t, fromTyping) {
    var maxT = maxTermFor(ageNow());
    S.termClamped = false;
    if (t == null) { S.term = DEF.term; }
    else if (t > maxT) { S.term = maxT; S.termClamped = true; if (fromTyping && document.activeElement !== el.term) el.term.value = String(maxT); if (!fromTyping) el.term.value = String(maxT); }
    else { S.term = Math.max(TERM_MIN, t); }
    if (!fromTyping) el.term.value = String(S.term);
    render();
  }
  if (el.ageRange) el.ageRange.addEventListener("input", function () { applyAge(parseIntSafe(el.ageRange.value), false); });
  if (el.age) {
    el.age.addEventListener("input", function () { applyAge(parseIntSafe(el.age.value), true); });
    el.age.addEventListener("blur", function () {
      var a = parseIntSafe(el.age.value);
      if (a == null) { if (el.age.value.trim() !== "") el.age.value = ""; render(); return; }
      a = clamp(a, AGE_MIN, AGE_MAX); S.age = a; S.ageRaw = a; el.age.value = String(a);
      var maxT = maxTermFor(ageNow());
      if (S.term > maxT) { S.term = maxT; S.termClamped = true; if (el.term.value.trim() !== "") el.term.value = String(maxT); }
      render();
    });
  }
  if (el.termRange) el.termRange.addEventListener("input", function () { applyTerm(parseIntSafe(el.termRange.value), false); });
  el.term.addEventListener("input", function () { applyTerm(parseIntSafe(el.term.value), true); });
  el.term.addEventListener("change", function () {
    var t = parseIntSafe(el.term.value);
    if (t != null) { var maxT = maxTermFor(ageNow()); el.term.value = String(clamp(t > maxT ? maxT : t, TERM_MIN, maxT)); }
    render();
  });
  el.term.addEventListener("blur", function () {
    var t = parseIntSafe(el.term.value);
    if (t == null) { render(); return; }
    var maxT = maxTermFor(ageNow());
    if (t > maxT) S.termClamped = true;
    S.term = clamp(t, TERM_MIN, maxT); el.term.value = String(S.term); render();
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
    S.age = DEF.age; S.term = DEF.term; S.ageRaw = null; S.termClamped = false;
    el.age.value = String(DEF.age);
    el.project.value = ""; el.client.value = "";
    showMoney(el.salary, DEF.salary); showMoney(el.rent, 0);
    render();
  }
  // Reset: empty the number fields (blank), put sliders, selects and toggles back to their defaults; outputs show a dash. Currency, language and theme stay.
  $("af-reset").addEventListener("click", function () {
    S.salaryAed = 0; S.rentAed = 0; S.status = DEF.status; S.fin = DEF.fin;
    setSeg("status", S.status); setSeg("fin", S.fin);
    el.salary.value = ""; el.rent.value = ""; el.rate.value = ""; el.term.value = ""; el.project.value = ""; el.client.value = "";
    el.age.value = ""; S.age = DEF.age; S.term = DEF.term; S.ageRaw = null; S.termClamped = false;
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
    asm.push(postPlan() ? L("Client age: ", "Edad del cliente: ") + i.age + " " + L("years", "a\u00f1os") : L("Client age: ", "Edad del cliente: ") + i.age + " " + L("years", "a\u00f1os") + " \u00b7 " + L("Max mortgage term: ", "Plazo m\u00e1ximo de hipoteca: ") + i.maxTerm + " " + L("years", "a\u00f1os"));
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
      loadImg("/img/jesus.jpg?v=20261221"),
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
  /* ---------- WhatsApp number: strict per-country mobile validation + fake-number blocking ----------
     Keyed by dial code (shared codes such as +1, +7, +44 use the same rule). Each rule: local length,
     mobile pattern, example for the placeholder, and the EN/ES description used in the error message. */
  var WA_RULES = {
    "971": { min: 9, max: 9, re: /^5[024568]\d{7}$/, ph: "50 123 4567", en: "9 digits starting with 5", es: "9 dígitos empezando por 5", ex: "50 482 1930", cen: "UAE", ces: "de EAU" },
    "34": { min: 9, max: 9, re: /^[67]\d{8}$/, ph: "612 345 678", en: "9 digits starting with 6 or 7", es: "9 dígitos empezando por 6 o 7", ex: "648 291 034", cen: "Spanish", ces: "de España" },
    "351": { min: 9, max: 9, re: /^9\d{8}$/, ph: "912 345 678", en: "9 digits starting with 9", es: "9 dígitos empezando por 9", ex: "932 481 706", cen: "Portuguese", ces: "de Portugal" },
    "44": { min: 10, max: 10, re: /^7\d{9}$/, ph: "7700 900123", en: "10 digits starting with 7", es: "10 dígitos empezando por 7", ex: "7700 900412", cen: "UK", ces: "del Reino Unido" },
    "1": { min: 10, max: 10, re: /^[2-9]\d{2}[2-9]\d{6}$/, ph: "555 234 5678", en: "10 digits", es: "10 dígitos", ex: "415 867 5309", cen: "US/Canada", ces: "de EE. UU./Canadá" },
    "33": { min: 9, max: 9, re: /^[67]\d{8}$/, ph: "6 12 34 56 78", en: "9 digits starting with 6 or 7", es: "9 dígitos empezando por 6 o 7", ex: "6 48 29 10 34", cen: "French", ces: "de Francia" },
    "49": { min: 10, max: 11, re: /^1[5-7]\d{8,9}$/, ph: "1512 3456789", en: "10–11 digits starting with 15, 16 or 17", es: "10–11 dígitos empezando por 15, 16 o 17", ex: "1512 8730496", cen: "German", ces: "de Alemania" },
    "39": { min: 9, max: 10, re: /^3\d{8,9}$/, ph: "312 345 6789", en: "9–10 digits starting with 3", es: "9–10 dígitos empezando por 3", ex: "347 291 8034", cen: "Italian", ces: "de Italia" },
    "41": { min: 9, max: 9, re: /^7\d{8}$/, ph: "78 123 45 67", en: "9 digits starting with 7", es: "9 dígitos empezando por 7", ex: "78 419 2036", cen: "Swiss", ces: "de Suiza" },
    "966": { min: 9, max: 9, re: /^5\d{8}$/, ph: "50 123 4567", en: "9 digits starting with 5", es: "9 dígitos empezando por 5", ex: "53 482 1907", cen: "Saudi", ces: "de Arabia Saudí" },
    "974": { min: 8, max: 8, re: /^[3567]\d{7}$/, ph: "3312 3456", en: "8 digits starting with 3, 5, 6 or 7", es: "8 dígitos empezando por 3, 5, 6 o 7", ex: "5512 8473", cen: "Qatari", ces: "de Catar" },
    "973": { min: 8, max: 8, re: /^[36]\d{7}$/, ph: "3612 3456", en: "8 digits starting with 3 or 6", es: "8 dígitos empezando por 3 o 6", ex: "3612 8473", cen: "Bahraini", ces: "de Baréin" },
    "965": { min: 8, max: 8, re: /^[569]\d{7}$/, ph: "5123 4567", en: "8 digits starting with 5, 6 or 9", es: "8 dígitos empezando por 5, 6 o 9", ex: "6512 8473", cen: "Kuwaiti", ces: "de Kuwait" },
    "968": { min: 8, max: 8, re: /^[79]\d{7}$/, ph: "9123 4567", en: "8 digits starting with 7 or 9", es: "8 dígitos empezando por 7 o 9", ex: "9212 8473", cen: "Omani", ces: "de Omán" },
    "91": { min: 10, max: 10, re: /^[6-9]\d{9}$/, ph: "98123 45670", en: "10 digits starting with 6, 7, 8 or 9", es: "10 dígitos empezando por 6, 7, 8 o 9", ex: "98204 71536", cen: "Indian", ces: "de India" },
    "92": { min: 10, max: 10, re: /^3\d{9}$/, ph: "301 2345678", en: "10 digits starting with 3", es: "10 dígitos empezando por 3", ex: "301 4829173", cen: "Pakistani", ces: "de Pakistán" },
    "20": { min: 10, max: 10, re: /^1\d{9}$/, ph: "100 123 4567", en: "10 digits starting with 1", es: "10 dígitos empezando por 1", ex: "101 482 9173", cen: "Egyptian", ces: "de Egipto" },
    "7": { min: 10, max: 10, re: /^[79]\d{9}$/, ph: "912 345 67 89", en: "10 digits starting with 9 or 7", es: "10 dígitos empezando por 9 o 7", ex: "916 482 9173", cen: "Russian/Kazakh", ces: "de Rusia/Kazajistán" },
    "52": { min: 10, max: 10, re: /^[1-9]\d{9}$/, ph: "55 1234 5678", en: "10 digits", es: "10 dígitos", ex: "55 4821 9073", cen: "Mexican", ces: "de México" },
    "55": { min: 11, max: 11, re: /^[1-9][1-9]9\d{8}$/, ph: "11 91234 5678", en: "11 digits: area code + 9 + 8 digits", es: "11 dígitos: código de área + 9 + 8 dígitos", ex: "11 98421 9073", cen: "Brazilian", ces: "de Brasil" },
    "57": { min: 10, max: 10, re: /^3\d{9}$/, ph: "301 2345678", en: "10 digits starting with 3", es: "10 dígitos empezando por 3", ex: "301 4829173", cen: "Colombian", ces: "de Colombia" },
    "54": { min: 10, max: 11, re: /^\d{10,11}$/, ph: "11 2345 6789", en: "10–11 digits", es: "10–11 dígitos", ex: "11 4821 9073", cen: "Argentine", ces: "de Argentina" },
    "61": { min: 9, max: 9, re: /^4\d{8}$/, ph: "412 345 678", en: "9 digits starting with 4", es: "9 dígitos empezando por 4", ex: "412 873 906", cen: "Australian", ces: "de Australia" },
    "86": { min: 11, max: 11, re: /^1[3-9]\d{9}$/, ph: "131 2345 6789", en: "11 digits starting with 1", es: "11 dígitos empezando por 1", ex: "138 4821 9073", cen: "Chinese", ces: "de China" }
  };
  var WA_FALLBACK = { min: 6, max: 12, re: null, ph: "712 480 396", en: "", es: "" };
  var WA_COUNTRIES = (window.jmPhone && window.jmPhone.countries) || [];
  var WA_DIALS = WA_COUNTRIES.map(function (c) { return c.dial; }).filter(function (d, i, a) { return a.indexOf(d) === i; })
    .sort(function (a, b) { return b.length - a.length; });

  function waDialOfIso(iso) {
    for (var i = 0; i < WA_COUNTRIES.length; i++) if (WA_COUNTRIES[i].iso === iso) return WA_COUNTRIES[i].dial;
    return "971";
  }
  function waSelectedDial() {
    var wrap = gateWa && gateWa.closest && gateWa.closest(".phone-prefix");
    return waDialOfIso((wrap && wrap.getAttribute("data-iso")) || "AE");
  }
  function waRule(dial) { return WA_RULES[dial] || WA_FALLBACK; }
  function waCountryNames(dial) {
    var en = [], esn = [];
    WA_COUNTRIES.forEach(function (c) { if (c.dial === dial) { en.push(c.en); esn.push(c.es); } });
    return { en: en.join(" / "), es: esn.join(" / ") };
  }
  function waLocalOk(rule, dial, n) {
    if (!/^\d+$/.test(n) || n.length < rule.min || n.length > rule.max) return false;
    if (rule.re && !rule.re.test(n)) return false;
    var total = dial.length + n.length;
    return total >= 7 && total <= 15;
  }
  function waFake(n, dial) {
    if (/^(\d)\1+$/.test(n)) return true;                       // all same digit
    if (/(\d)\1{5,}/.test(n)) return true;                      // 6+ identical digits in a row
    var up = 1, down = 1;
    for (var i = 1; i < n.length; i++) {
      var a = +n.charAt(i - 1), b = +n.charAt(i);
      up = b === (a + 1) % 10 ? up + 1 : 1;
      down = b === (a + 9) % 10 ? down + 1 : 1;
      if (up >= 6 || down >= 6) return true;                    // 123456..., 987654..., wrapping 901234 / 109876
    }
    if (n.length >= 4 && n.charAt(0) !== n.charAt(1)) {
      var rep = true;
      for (var j = 2; j < n.length; j++) if (n.charAt(j) !== n.charAt(j % 2)) { rep = false; break; }
      if (rep) return true;                                     // 505050505, 525252525
    }
    if (dial === "1" && n.length === 10 && n.slice(3, 6) === "555" && n.slice(6, 8) === "01") return true; // 555-01xx fiction block
    return false;
  }
  /* Normalise what the visitor typed into { dial, local } and validate it.
     Returns { ok, e164, reason: "empty" | "invalid" | "fake" }. */
  function checkWhatsApp() {
    var dial = waSelectedDial();
    var raw = String(gateWa.value || "").replace(/[\s\-().\/ ‐-―]/g, "");
    if (!raw.replace(/\D/g, "")) return { ok: false, e164: "", reason: "empty", dial: dial };
    if (/[^\d+]/.test(raw) || raw.indexOf("+", 1) !== -1) return { ok: false, e164: "", reason: "invalid", dial: dial };
    var intl = false;
    if (raw.indexOf("00") === 0) { raw = raw.slice(2); intl = true; }
    else if (raw.charAt(0) === "+") { raw = raw.slice(1); intl = true; }
    var n = raw;
    if (intl) {
      if (n.indexOf(dial) === 0) n = n.slice(dial.length);
      else {
        var other = null;
        for (var k = 0; k < WA_DIALS.length; k++) if (n.indexOf(WA_DIALS[k]) === 0) { other = WA_DIALS[k]; break; }
        if (other) { dial = other; n = n.slice(other.length); }
      }
    } else if (n.indexOf(dial) === 0 && n.length > dial.length) {
      // country code typed again without "+": only strip it when the rest looks like the local number
      var rule0 = waRule(dial), rest = n.slice(dial.length), rest0 = rest.replace(/^0/, "");
      if (!waLocalOk(rule0, dial, n) && (waLocalOk(rule0, dial, rest) || waLocalOk(rule0, dial, rest0) || n.length - dial.length >= rule0.min)) n = rest;
    }
    var rule = waRule(dial);
    if (n.charAt(0) === "0" && n.length > 1 && dial !== "39") {
      // national trunk "0" (050..., 07700..., 06..., 0151..., 05...): drop it. Italy (+39) keeps its leading 0.
      n = n.slice(1);
    }
    if (!waLocalOk(rule, dial, n)) return { ok: false, e164: "", reason: "invalid", dial: dial };
    if (waFake(n, dial)) return { ok: false, e164: "+" + dial + n, reason: "fake", dial: dial };
    return { ok: true, e164: "+" + dial + n, reason: "", dial: dial };
  }
  function waErrorMessage(res) {
    if (res.reason === "empty") return L("Please enter your WhatsApp number.", "Indica tu número de WhatsApp, por favor.");
    if (res.reason === "fake") return L("Please enter a real WhatsApp number.", "Introduce un número de WhatsApp real.");
    var rule = waRule(res.dial);
    if (rule !== WA_FALLBACK) {
      return es()
        ? "Introduce un móvil válido " + rule.ces + " (" + rule.es + ", ej. " + rule.ex + ")."
        : "Enter a valid " + rule.cen + " mobile number (" + rule.en + ", e.g. " + rule.ex + ").";
    }
    var nm = waCountryNames(res.dial);
    return es()
      ? "Introduce un móvil válido de " + (nm.es || ("+" + res.dial)) + " (" + rule.min + "–" + rule.max + " dígitos, sin el prefijo +" + res.dial + ")."
      : "Enter a valid " + (nm.en || ("+" + res.dial)) + " mobile number (" + rule.min + "–" + rule.max + " digits, without the +" + res.dial + " prefix).";
  }
  function updateWaPlaceholder() {
    if (!gateWa) return;
    var ph = waRule(waSelectedDial()).ph;
    gateWa.setAttribute("placeholder", ph);
  }
  function waValue() {
    var res = checkWhatsApp();
    if (res.ok) return res.e164;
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
    var waRes = checkWhatsApp();
    if (!waRes.ok) { setErr(gateWa, "af-gate-wa-err", waErrorMessage(waRes)); ok = false; first = first || gateWa; }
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
  /* ---------- PDF request (approval flow): validate name + WhatsApp, save the lead in the background,
     then open WhatsApp to Jesús with the request and a 1-click PDF review link (?aff_pdf=...).
     The PDF is NOT downloaded on the visitor's device. ---------- */
  var REVIEW_BASE = "https://www.jm-realtor.com/tools.html";
  var JESUS_WA = "971526259218";
  var reviewMode = false;

  function b64urlEncode(obj) {
    var bytes = new TextEncoder().encode(JSON.stringify(obj)), bin = "";
    for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  function b64urlDecode(s) {
    s = String(s || "").replace(/-/g, "+").replace(/_/g, "/");
    while (s.length % 4) s += "=";
    var bin = atob(s), bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return JSON.parse(new TextDecoder().decode(bytes));
  }
  function snapshotInputs(lead) {
    var i = inputs();
    return {
      v: 1, p: el.project.value.trim().slice(0, 80), c: (el.client.value.trim() || (lead && lead.name) || "").slice(0, 80),
      n: lead ? lead.name : "", w: lead ? lead.whatsapp : "",
      st: i.status, fi: i.fin, s: Math.round(i.salary * 100) / 100, re: Math.round(i.rent * 100) / 100,
      sh: i.share, m: i.mult, d: i.down, f: i.fee, pl: i.plan, co: i.constr, po: i.post, r: i.rate, t: i.term, ag: i.age, mt: i.maxTerm,
      cur: cur(), lg: es() ? "es" : "en"
    };
  }
  function reviewLink(lead) { return REVIEW_BASE + "?aff_pdf=" + encodeURIComponent(b64urlEncode(snapshotInputs(lead))) + "#affordability"; }
  function waRequestText(lead) {
    var i = lastI || inputs(), o = last, lines = [];
    var proj = el.project.value.trim();
    lines.push(L("Hello Jes\u00fas, I would like to request my PDF study from the Investment Affordability Calculator.",
                 "Hola Jes\u00fas, me gustar\u00eda solicitar mi estudio en PDF de la Calculadora de capacidad de inversi\u00f3n."));
    lines.push("");
    lines.push(L("Name: ", "Nombre: ") + lead.name);
    lines.push("WhatsApp: " + lead.whatsapp);
    if (proj) lines.push(L("Project: ", "Proyecto: ") + proj);
    lines.push(L("Property: ", "Inmueble: ") + (i.status === "ready" ? L("Ready", "Listo") : L("Off-plan", "Sobre plano")));
    if (o) {
      lines.push(L("Property price: ", "Precio del inmueble: ") + pair(o.price) + " (" + multTxt(i.mult) + L(" salary)", " salario)"));
      if (i.status !== "ready") lines.push(L("Payment plan: ", "Plan de pago: ") + planLabel(i.plan) + (postPlan() ? L(", post-handover ", ", tras la entrega ") + yearsTxt(i.post) : L(", bank mortgage", ", hipoteca bancaria")));
      else lines.push(L("Financing: ", "Financiaci\u00f3n: ") + L("bank mortgage, ", "hipoteca bancaria, ") + pct(100 - i.down) + L(" of the price", " del precio"));
      lines.push(L("Savings needed now: ", "Ahorro necesario ahora: ") + money(o.savings));
      var mp = [];
      if (i.status !== "ready" && o.constrMonthly > 0) mp.push(L("construction ", "construcci\u00f3n ") + money(o.constrMonthly) + L("/month", "/mes"));
      mp.push((i.status !== "ready" && postPlan() ? L("post-handover ", "tras la entrega ") : L("mortgage ", "hipoteca ")) + money(o.handMonthly) + L("/month", "/mes"));
      lines.push(L("Monthly payments: ", "Pagos mensuales: ") + mp.join(" + "));
    }
    lines.push("");
    lines.push(L("PDF link for Jes\u00fas: ", "Enlace del PDF para Jes\u00fas: ") + reviewLink(lead));
    return lines.join("\n");
  }
  function waRequestUrl(lead) { return "https://wa.me/" + JESUS_WA + "?text=" + encodeURIComponent(waRequestText(lead)); }

  var gateDone = $("af-gate-done"), gateOpenWa = $("af-gate-openwa");
  function showGateForm() {
    if (gateForm) gateForm.hidden = false;
    if (gateDone) gateDone.hidden = true;
  }
  function showGateDone(url) {
    if (gateOpenWa) gateOpenWa.href = url;
    if (gateForm) gateForm.hidden = true;
    if (gateDone) {
      gateDone.hidden = false;
      setTimeout(function () { if (gateOpenWa) gateOpenWa.focus(); }, 30);
    }
  }
  function openWhatsApp(url) {
    var w = null;
    try { w = window.open(url, "_blank"); } catch (e) { w = null; }
    if (w) { try { w.opener = null; } catch (e) {} }
    return !!w;
  }
  function openGate() {
    if (!gate || typeof gate.showModal !== "function") { status(L("Please contact Jesús on WhatsApp to request your PDF study.", "Contacta con Jesús por WhatsApp para solicitar tu estudio en PDF.")); return; }
    gateOpener = document.activeElement;
    showGateForm();
    var prepared = el.client ? el.client.value.trim() : "";
    if (prepared && !gateName.value.trim()) gateName.value = prepared;
    setErr(gateName, "af-gate-name-err", ""); setErr(gateWa, "af-gate-wa-err", "");
    gateStatus.textContent = "";
    gateSubmit.disabled = false; gateSubmit.textContent = L("Send request on WhatsApp", "Enviar solicitud por WhatsApp");
    gate.showModal();
    setTimeout(function () { (gateName.value.trim() ? gateWa : gateName).focus(); }, 30);
  }
  function closeGate() { if (gate && gate.open) gate.close(); }
  function requestPdf() {
    if (neutral || !last) { status(L("Enter a salary first", "Introduce primero un salario")); return; }
    openGate();
  }
  if (gate && gateForm) {
    gateForm.addEventListener("submit", function (ev) {
      ev.preventDefault();
      if (gateBusy) return;
      if (!validateGate()) return;
      var lead = { name: gateName.value.trim().slice(0, 120), whatsapp: checkWhatsApp().e164.slice(0, 30) };
      var hp = gateHp ? gateHp.value : "";
      personalize(lead.name);
      if (!hp) saveLead(lead);
      sendLead(lead, hp); // background, 5 s timeout, never blocks the WhatsApp request
      var url = waRequestUrl(lead);
      window.jmAffordabilityCalc.lastRequestUrl = url;
      openWhatsApp(url);
      showGateDone(url);
      status(L("Your PDF study request is ready to send on WhatsApp.", "Tu solicitud del estudio en PDF está lista para enviar por WhatsApp."));
    });
    if ($("af-gate-done-close")) $("af-gate-done-close").addEventListener("click", closeGate);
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
  function refreshWaError() {
    var res = checkWhatsApp();
    if (res.ok) setErr(gateWa, "af-gate-wa-err", "");
    else if (gateWa.value.trim()) setErr(gateWa, "af-gate-wa-err", waErrorMessage(res));
    else setErr(gateWa, "af-gate-wa-err", "");
  }
  function validateGateSoft(inp) {
    if (inp === gateName && gateName.value.trim()) setErr(gateName, "af-gate-name-err", "");
    if (inp === gateWa && checkWhatsApp().ok) setErr(gateWa, "af-gate-wa-err", "");
  }

  if (gate && gateWa) {
    updateWaPlaceholder();
    var waWrap = gateWa.closest && gateWa.closest(".phone-prefix");
    if (waWrap) {
      new MutationObserver(function () {
        updateWaPlaceholder();
        if (gateWa.getAttribute("aria-invalid") === "true") refreshWaError();
      }).observe(waWrap, { attributes: true, attributeFilter: ["data-iso"] });
    }
    // site.js restores the original placeholder when the language changes: re-apply the country example afterwards
    new MutationObserver(function () {
      setTimeout(function () {
        updateWaPlaceholder();
        if (gateWa.getAttribute("aria-invalid") === "true") refreshWaError();
      }, 0);
    }).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  }

  /* ---------- Jesús's 1-click PDF review mode: tools.html?aff_pdf=<base64url JSON>#affordability ---------- */
  function reviewParam() {
    try { return new URLSearchParams(location.search).get("aff_pdf"); } catch (e) { return null; }
  }
  function setOption(sel, v) {
    if (v == null || !isFinite(+v)) return;
    var want = String(+v), found = false;
    for (var i = 0; i < sel.options.length; i++) if (+sel.options[i].value === +v) { want = sel.options[i].value; found = true; break; }
    if (found) sel.value = want;
  }
  function reviewTitle(name) {
    return name ? L("PDF Study Ready for ", "Estudio PDF listo para ") + name : L("PDF Study Ready", "Estudio PDF listo");
  }
  function applyReview() {
    var raw = reviewParam();
    if (!raw) return;
    var d;
    try { d = b64urlDecode(raw); } catch (e) { return; }
    if (!d || typeof d !== "object") return;
    var numOk = function (x) { return typeof x === "number" && isFinite(x); };
    S.status = d.st === "ready" ? "ready" : "offplan";
    S.fin = d.fi === "post" ? "post" : "bank";
    if (numOk(d.s)) S.salaryAed = Math.max(0, d.s);
    if (numOk(d.re)) S.rentAed = Math.max(0, d.re);
    if (numOk(d.sh)) el.share.value = String(d.sh);
    if (numOk(d.m)) el.mult.value = String(d.m);
    if (numOk(d.d)) el.down.value = String(d.d);
    setOption(el.fee, d.f); setOption(el.plan, d.pl); setOption(el.constr, d.co); setOption(el.post, d.po);
    if (numOk(d.r)) el.rate.value = String(d.r);
    // client age (added later): links without "ag" keep the default age, so older links still open exactly as before
    S.age = numOk(d.ag) ? clamp(Math.round(d.ag), AGE_MIN, AGE_MAX) : DEF.age; S.ageRaw = null; S.termClamped = false;
    el.age.value = String(S.age);
    if (numOk(d.t)) { el.term.value = String(d.t); S.term = d.t; } else { S.term = DEF.term; }
    el.project.value = typeof d.p === "string" ? d.p.slice(0, 80) : "";
    var clientName = (typeof d.c === "string" && d.c.trim()) || (typeof d.n === "string" && d.n.trim()) || "";
    el.client.value = clientName.slice(0, 80);
    setSeg("status", S.status); setSeg("fin", S.fin);
    showMoney(el.salary, S.salaryAed); showMoney(el.rent, S.rentAed);
    render();
    // currency + language switches are wired by site.js, which loads after this script: apply them once the page has finished loading
    var applyUi = function () {
      if (d.cur && fx && fx.CURRENCIES && fx.CURRENCIES.indexOf(d.cur) >= 0 && d.cur !== cur()) {
        var cb = document.querySelector('[data-set-currency="' + d.cur + '"]');
        if (cb) cb.click();
      }
      if ((d.lg === "es" || d.lg === "en") && (d.lg === "es") !== es()) {
        var lb = document.querySelector('button[data-set-lang="' + d.lg + '"]');
        if (lb) lb.click();
      }
      showMoney(el.salary, S.salaryAed); showMoney(el.rent, S.rentAed);
      render();
    };
    if (document.readyState === "complete") setTimeout(applyUi, 0);
    else window.addEventListener("load", function () { setTimeout(applyUi, 0); });
    reviewMode = true;
    var banner = $("af-review"), title = $("af-review-title");
    if (banner) {
      banner.hidden = false;
      var refresh = function () { if (title) title.textContent = reviewTitle(clientName); };
      refresh();
      new MutationObserver(function () { setTimeout(refresh, 0); }).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
      $("af-review-dl").addEventListener("click", function () {
        var st = $("af-review-status");
        Promise.resolve(downloadReport()).then(function () { if (st) st.textContent = L("PDF downloaded", "PDF descargado"); });
      });
      if (location.hash !== "#affordability") { try { location.hash = "#affordability"; } catch (e) {} }
      setTimeout(function () { try { banner.scrollIntoView({ block: "start" }); } catch (e) {} }, 400);
    }
  }
  applyReview();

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
