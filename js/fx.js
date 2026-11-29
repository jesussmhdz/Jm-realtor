/* Site-wide currency conversion.
   USD uses the UAE dirham peg (AED 3.6725 = USD 1).
   EUR and GBP use fixed rates from the ECB euro reference rates of 27 November 2026
   (latest published figures as of 29 November 2026, a Sunday):
   EUR 1 = USD 1.0957, so AED per EUR = 3.6725 * 1.0957.
   EUR 1 = GBP 0.83504, so AED per GBP = AED per EUR / 0.83504.
   GBP is labelled approximate, like EUR. */
(function (root) {
  "use strict";

  var AED_PER_USD = 3.6725;
  var USD_PER_EUR = 1.0957;
  var GBP_PER_EUR = 0.83504;
  var AED_PER_EUR = AED_PER_USD * USD_PER_EUR; // 4.02395825
  var AED_PER_GBP = AED_PER_EUR / GBP_PER_EUR; // 4.818880832...
  var EUR_RATE_DATE_EN = "27 November 2026";
  var EUR_RATE_DATE_ES = "27 de noviembre de 2026";
  var STORAGE_KEY = "jm-currency";
  var CURRENCIES = { AED: true, USD: true, EUR: true, GBP: true };
  var SQFT_PER_SQM = 10.7639;

  function rateToAed(currency) {
    if (currency === "USD") return AED_PER_USD;
    if (currency === "EUR") return AED_PER_EUR;
    if (currency === "GBP") return AED_PER_GBP;
    return 1;
  }

  function toCurrency(aed, currency) {
    return aed / rateToAed(currency);
  }

  function fromCurrency(amount, currency) {
    return amount * rateToAed(currency);
  }

  function storedCurrency() {
    try {
      var v = root.localStorage && root.localStorage.getItem(STORAGE_KEY);
      if (v && CURRENCIES[v]) return v;
    } catch (e) {}
    return "AED";
  }

  function saveCurrency(currency) {
    if (!CURRENCIES[currency]) currency = "AED";
    try {
      if (root.localStorage) root.localStorage.setItem(STORAGE_KEY, currency);
    } catch (e) {}
    return currency;
  }

  function groupInt(intStr, lang) {
    var sep = lang === "es" ? "." : ",";
    return intStr.replace(/\B(?=(\d{3})+(?!\d))/g, sep);
  }

  function formatFixed(n, decimals, lang, keepZeros) {
    var sign = n < 0 ? "-" : "";
    var abs = Math.abs(n);
    var parts = abs.toFixed(decimals).split(".");
    var out = sign + groupInt(parts[0], lang);
    if (decimals > 0) {
      var dec = parts[1] || "";
      if (!keepZeros) dec = dec.replace(/0+$/, "");
      if (dec) out += (lang === "es" ? "," : ".") + dec;
    }
    return out;
  }

  function prettyDecimals(n, max) {
    var d = max;
    var s = Math.abs(n).toFixed(max);
    while (d > 0 && s.slice(-1) === "0") {
      s = s.slice(0, -1);
      d -= 1;
    }
    return d;
  }

  function formatCompact(amount, lang) {
    var abs = Math.abs(amount);
    if (abs >= 1e9) {
      var bn = amount / 1e9;
      return formatFixed(bn, prettyDecimals(bn, 1) || (Math.abs(bn) < 10 ? 1 : 0), lang) + "bn";
    }
    if (abs >= 1e6) {
      var m = amount / 1e6;
      return formatFixed(m, prettyDecimals(m, 2), lang) + "M";
    }
    if (abs >= 1000) {
      var k = Math.round(amount / 1000);
      return formatFixed(k, 0, lang) + "K";
    }
    return formatFixed(Math.round(amount), 0, lang);
  }

  function wordMillion(lang) {
    return lang === "es" ? "millones" : "million";
  }
  function wordBillion(lang) {
    return lang === "es" ? "mil millones" : "billion";
  }

  function formatStyled(amount, style, currency, lang, unit) {
    var abs = Math.abs(amount);
    var code = currency + " ";
    var body;
    if (style === "bn" || style === "billion") {
      var bn = amount / 1e9;
      var bnDec = prettyDecimals(bn, 1);
      if (bnDec === 0 && Math.abs(bn) < 10) bnDec = 1;
      var bnStr = formatFixed(bn, bnDec, lang);
      body = style === "billion" ? bnStr + " " + wordBillion(lang) : bnStr + "bn";
    } else if (style === "million") {
      if (abs >= 1e6) {
        var m = amount / 1e6;
        body = formatFixed(m, prettyDecimals(m, 2), lang) + " " + wordMillion(lang);
      } else {
        body = formatFixed(Math.round(amount / 1000) * 1000, 0, lang);
      }
    } else if (style === "m") {
      if (abs >= 1e6) {
        var mm = amount / 1e6;
        body = formatFixed(mm, prettyDecimals(mm, 2), lang) + "M";
      } else {
        body = formatCompact(amount, lang);
      }
    } else if (style === "k") {
      body = formatCompact(amount, lang);
    } else if (style === "per" || unit) {
      var rounded;
      if (abs >= 100) rounded = Math.round(amount);
      else if (abs >= 10) rounded = Math.round(amount * 10) / 10;
      else rounded = Math.round(amount * 100) / 100;
      var dec = abs >= 100 ? 0 : prettyDecimals(rounded, abs >= 10 ? 1 : 2);
      body = formatFixed(rounded, dec, lang);
    } else {
      // plain
      if (abs >= 10000) body = formatFixed(Math.round(amount / 1000) * 1000, 0, lang);
      else if (abs >= 100) body = formatFixed(Math.round(amount), 0, lang);
      else body = formatFixed(Math.round(amount * 100) / 100, prettyDecimals(amount, 2), lang);
    }
    var unitStr = "";
    if (unit) {
      var u = unit;
      if (lang === "es" && /^\/?\s*sq\.?\s*ft$/i.test(u.replace(/^\s*\/\s*/, ""))) {
        unitStr = "/pie²";
      } else {
        if (u.charAt(0) !== "/" && u.charAt(0) !== " ") u = "/" + u;
        if (u.charAt(0) !== "/") u = " " + u;
        unitStr = u.replace(/\s*\/\s*/g, "/").replace(/sq\.?\s*ft/i, "sq ft");
      }
    }
    return (code + body + unitStr).replace(/\s+/g, " ").trim();
  }

  function formatAedOriginalStyle(aed, style, lang, unit) {
    return formatStyled(aed, style, "AED", lang, unit);
  }

  function formatConverted(aed, style, currency, lang, unit, areaUnit) {
    var adj = adjustPerArea(aed, unit, areaUnit);
    var u = adj.unit ? displayPerUnit(adj.unit, lang) : adj.unit;
    if (currency === "AED") return formatAedOriginalStyle(adj.aed, style, lang, u);
    return formatStyled(toCurrency(adj.aed, currency), style, currency, lang, u);
  }

  function formatRange(minAed, maxAed, style, currency, lang, unit, areaUnit) {
    var adjA = adjustPerArea(minAed, unit, areaUnit);
    var adjB = adjustPerArea(maxAed, unit, areaUnit);
    var a = currency === "AED" ? adjA.aed : toCurrency(adjA.aed, currency);
    var b = currency === "AED" ? adjB.aed : toCurrency(adjB.aed, currency);
    if ((style === "million" || style === "m") && a >= 1e6 && b >= 1e6) {
      var fa = formatFixed(a / 1e6, prettyDecimals(a / 1e6, 2), lang);
      var fb = formatFixed(b / 1e6, prettyDecimals(b / 1e6, 2), lang);
      var word = style === "million" ? " " + wordMillion(lang) : "M";
      return currency + " " + fa + "–" + fb + word;
    }
    var left = formatConverted(adjA.aed, style, currency, lang, adjA.unit);
    var right = formatConverted(adjB.aed, style, currency, lang, adjB.unit);
    var stripped = right.replace(/^(AED|USD|EUR|GBP)\s+/, "");
    return left + "–" + stripped;
  }

  function formatBudget(kind, minAed, maxAed, aed, currency, lang) {
    var style = "million";
    function underOver(prefixEn, prefixEs, amount) {
      var label = lang === "es" ? prefixEs : prefixEn;
      // Prefer compact K/M for foreign currencies under a few million.
      var st = currency === "AED" ? "million" : (amount < 1e6 || currency !== "AED" ? "k" : "million");
      if (currency === "AED") st = "million";
      else st = toCurrency(amount, currency) >= 1e6 ? "m" : "k";
      return label + " " + formatConverted(amount, st, currency, lang);
    }
    if (kind === "under") return underOver("Under", "Menos de", aed);
    if (kind === "over") return underOver("Over", "Más de", aed);
    if (currency === "AED") {
      return formatRange(minAed, maxAed, "million", currency, lang);
    }
    var stL = toCurrency(minAed, currency) >= 1e6 ? "m" : "k";
    var stR = toCurrency(maxAed, currency) >= 1e6 ? "m" : "k";
    var left = formatConverted(minAed, stL, currency, lang);
    var right = formatConverted(maxAed, stR, currency, lang).replace(/^(AED|USD|EUR|GBP)\s+/, "");
    return left + "–" + right;
  }

  function formatIncome(kind, aed, currency, lang) {
    var prefix = kind === "over"
      ? (lang === "es" ? "Más de" : "Over")
      : (lang === "es" ? "Menos de" : "Under");
    var style = "plain";
    var amount = toCurrency(aed, currency);
    // Canonical USD 100,000 threshold should stay exact in USD.
    if (currency === "USD") {
      var usd = toCurrency(aed, "USD");
      if (Math.abs(usd - 100000) < 1) amount = 100000;
      return prefix + " " + currency + " " + formatFixed(amount, 0, lang);
    }
    if (currency === "EUR" || currency === "GBP") {
      return prefix + " " + currency + " " + formatFixed(Math.round(amount / 100) * 100, 0, lang);
    }
    return prefix + " " + currency + " " + formatFixed(Math.round(amount / 1000) * 1000, 0, lang);
  }

  function eurNote(lang) {
    var date = lang === "es" ? EUR_RATE_DATE_ES : EUR_RATE_DATE_EN;
    return lang === "es"
      ? "EUR aproximado, tipo de cambio del " + date
      : "EUR approximate, rate as of " + date;
  }

  function gbpNote(lang) {
    var date = lang === "es" ? EUR_RATE_DATE_ES : EUR_RATE_DATE_EN;
    return lang === "es"
      ? "GBP aproximado, tipo de cambio del " + date
      : "GBP approximate, rate as of " + date;
  }

  function usdNote(lang) {
    return lang === "es"
      ? "USD al tipo fijo del dírham de 3,6725"
      : "USD at the UAE dirham peg of 3.6725";
  }

  // ---- parse prices in a text string (English or Spanish) ----
  var SUFFIX = "(?:\\s*(million|millones|billion|bn|M|K))?";
  var UNIT = "(?:\\s*/\\s*(sq\\.?\\s*ft|sqft|m²|ft²|pie²))?";
  var NUM_EN = "(\\d{1,3}(?:,\\d{3})+|\\d+)(?:\\.(\\d+))?";
  var NUM_ES = "(\\d{1,3}(?:\\.\\d{3})+|\\d+)(?:\\,(\\d+))?";
  var CUR = "(AED|USD|EUR|GBP)";

  function parseNum(intPart, decPart, suffix, es) {
    var whole = String(intPart || "0");
    if (es) whole = whole.replace(/\./g, "");
    else whole = whole.replace(/,/g, "");
    var n = parseFloat(whole + (decPart ? "." + decPart : ""));
    if (!isFinite(n)) return null;
    var s = (suffix || "");
    if (s === "million" || s === "millones" || s === "M") n *= 1e6;
    else if (s === "billion" || s === "bn") n *= 1e9;
    else if (s === "K") n *= 1e3;
    return n;
  }

  function styleFromSuffix(suffix, unit) {
    if (unit) return "per";
    if (suffix === "million" || suffix === "millones") return "million";
    if (suffix === "billion") return "billion";
    if (suffix === "bn") return "bn";
    if (suffix === "M") return "m";
    if (suffix === "K") return "k";
    return "plain";
  }

  function normalizeUnit(unit) {
    if (!unit) return "";
    var u = unit.replace(/\s+/g, " ").trim().replace(/^\//, "");
    if (/^(sq\.?\s*ft|sqft|ft²|pies?²|pies?\s*cuadrados?)$/i.test(u)) return "/sq ft";
    if (/^(m²|m2|sq\.?\s*m|sqm|metros?\s*cuadrados?)$/i.test(u)) return "/m²";
    return "/" + u;
  }

  function areaKind(unit) {
    if (!unit) return null;
    var u = String(unit);
    if (/(m²|m2|sqm|sq\.?\s*m|metros?\s*cuadrados?)/i.test(u) && !/sq\.?\s*ft|sqft|ft²|pie/i.test(u)) return "sqm";
    if (/(sq\.?\s*ft|sqft|ft²|pies?²|pies?\s*cuadrados?)/i.test(u)) return "sqft";
    return null;
  }

  function displayPerUnit(unit, lang) {
    var kind = areaKind(unit);
    if (kind === "sqm") return "/m²";
    if (kind === "sqft") return lang === "es" ? "/pie²" : "/sq ft";
    return unit || "";
  }

  /* Convert a price-per-area figure into the visitor's chosen area unit. */
  function adjustPerArea(aed, unit, areaUnit) {
    var from = areaKind(unit);
    if (!areaUnit || !from) return { aed: aed, unit: unit || "" };
    if (from === areaUnit) return { aed: aed, unit: areaUnit === "sqm" ? "/m²" : "/sq ft" };
    if (from === "sqft" && areaUnit === "sqm") return { aed: aed * SQFT_PER_SQM, unit: "/m²" };
    if (from === "sqm" && areaUnit === "sqft") return { aed: aed / SQFT_PER_SQM, unit: "/sq ft" };
    return { aed: aed, unit: unit || "" };
  }

  function extractPrices(text) {
    if (!text) return [];
    var out = [];
    // Skip chart axis labels like "(AED, bn)" or "performance (AED, bn)"
    // Require a digit in the number group.

    function push(m, cur, intPart, decPart, suffix, unit, es, rawStart, rawEnd, trailingRange) {
      var amount = parseNum(intPart, decPart, suffix, es);
      if (amount == null) return;
      var aed = fromCurrency(amount, cur);
      var item = {
        start: rawStart,
        end: rawEnd,
        raw: text.slice(rawStart, rawEnd),
        currency: cur,
        amount: amount,
        aed: aed,
        style: styleFromSuffix(suffix, unit),
        unit: normalizeUnit(unit),
        suffix: suffix || "",
        maxAed: null
      };
      if (trailingRange) {
        item.maxAed = trailingRange;
        if (!item.style || item.style === "plain") item.style = styleFromSuffix(trailingRange.suffix, unit);
      }
      out.push(item);
    }

    // Currency-first, optional range: AED 1.19M – 1.77M, AED 3.7 million, AED 42,000/m²
    var re1 = new RegExp(
      CUR + "\\s*" + NUM_EN + SUFFIX + UNIT +
      "(?:\\s*[\\u2013\\-–]\\s*(?:" + CUR + "\\s*)?" + NUM_EN + SUFFIX + ")?",
      "g"
    );
    var m;
    var used = [];
    function overlaps(a, b) {
      return a < b.end && b.start < arguments[0] ? true : (a < b.end && b.start < (arguments.length > 2 ? arguments[2] : a));
    }
    function taken(s, e) {
      for (var i = 0; i < used.length; i++) {
        if (s < used[i][1] && used[i][0] < e) return true;
      }
      return false;
    }

    function scan(re, es) {
      re.lastIndex = 0;
      var match;
      while ((match = re.exec(text)) !== null) {
        var s = match.index;
        var e = s + match[0].length;
        if (taken(s, e)) continue;
        // Reject if this is only a currency code with no digits — the regex requires digits.
        // Reject "[from AED …]" already has no digits.
        // Reject "AED, bn"
        if (/^AED\s*,/i.test(match[0])) continue;
        var cur = match[1];
        var intPart = match[2];
        var decPart = match[3];
        var suffix = match[4];
        var unit = match[5];
        var range = null;
        // range groups depend on pattern; for re1: 6=cur?, 7=int, 8=dec, 9=suffix
        if (match[7] != null || match[6] != null && /\d/.test(match[0].split(/[\u2013\-–]/).pop() || "")) {
          if (match[7] != null) {
            var rCur = match[6] || cur;
            var rAmt = parseNum(match[7], match[8], match[9], es);
            if (rAmt != null) range = fromCurrency(rAmt, rCur);
          }
        }
        used.push([s, e]);
        var itemAmount = parseNum(intPart, decPart, suffix, es);
        if (itemAmount == null) continue;
        var item = {
          start: s,
          end: e,
          raw: match[0],
          currency: cur,
          amount: itemAmount,
          aed: fromCurrency(itemAmount, cur),
          style: styleFromSuffix(suffix, unit),
          unit: normalizeUnit(unit),
          suffix: suffix || "",
          maxAed: range
        };
        if (range != null && item.style === "plain") {
          // "AED 1–2 million" — suffix may have been on the right side only; handled below if needed
        }
        out.push(item);
      }
    }

    scan(re1, false);

    // Spanish currency-first with . thousands and , decimals: AED 3,7 millones, AED 117.000 millones, AED 13.300 M
    var re1es = new RegExp(
      CUR + "\\s*" + NUM_ES + SUFFIX + UNIT +
      "(?:\\s*[\\u2013\\-–]\\s*(?:" + CUR + "\\s*)?" + NUM_ES + SUFFIX + ")?",
      "g"
    );
    // Only use ES parser on tokens not already taken; but EN regex already matches "AED 117.000" as 117 with dec 000
    // That's a problem for Spanish text. We'll prefer ES parse when lang is es, done by caller choosing extractPricesEs.
    // For snapshot we only parse English originals.

    // Amount then currency: 2 million AED, 805,000 AED, 6,450 USD/m², 545,000 USD
    var re2 = new RegExp(
      NUM_EN + "\\s*(million|billion)?" + "\\s*" + CUR + UNIT,
      "g"
    );
    re2.lastIndex = 0;
    while ((m = re2.exec(text)) !== null) {
      var s2 = m.index;
      var e2 = s2 + m[0].length;
      if (taken(s2, e2)) continue;
      used.push([s2, e2]);
      var amt2 = parseNum(m[1], m[2], m[3], false);
      if (amt2 == null) continue;
      out.push({
        start: s2,
        end: e2,
        raw: m[0],
        currency: m[4],
        amount: amt2,
        aed: fromCurrency(amt2, m[4]),
        style: styleFromSuffix(m[3], m[5]),
        unit: normalizeUnit(m[5]),
        suffix: m[3] || "",
        maxAed: null
      });
    }

    // "11,5 mln AED" (comma decimal, mln)
    var reMln = /(\d+),(\d+)\s*mln\s*(AED|USD|EUR)/gi;
    while ((m = reMln.exec(text)) !== null) {
      var s3 = m.index;
      var e3 = s3 + m[0].length;
      if (taken(s3, e3)) continue;
      used.push([s3, e3]);
      var amt3 = parseFloat(m[1] + "." + m[2]) * 1e6;
      out.push({
        start: s3,
        end: e3,
        raw: m[0],
        currency: m[3],
        amount: amt3,
        aed: fromCurrency(amt3, m[3]),
        style: "million",
        unit: "",
        suffix: "million",
        maxAed: null
      });
    }

    // Follow-on compact amounts in the same sentence: "AED 7.9M, ... 9.3M, ... 10.5M"
    if (out.length) {
      var lastCur = out[0].currency;
      var reBare = /(?<!\w)(\d+(?:\.\d+)?)\s*(million|billion|bn|M|K)\b/g;
      var bm;
      while ((bm = reBare.exec(text)) !== null) {
        var sB = bm.index;
        var eB = sB + bm[0].length;
        if (taken(sB, eB)) continue;
        // Don't catch if immediately preceded by a currency code + space (already consumed)
        var prev = text.slice(Math.max(0, sB - 4), sB);
        if (/(AED|USD|EUR)\s*$/i.test(prev)) continue;
        used.push([sB, eB]);
        var amtB = parseNum(bm[1].split(".")[0], bm[1].indexOf(".") >= 0 ? bm[1].split(".")[1] : "", bm[2], false);
        // parseNum with int/dec: handle 7.9 properly
        var nB = parseFloat(bm[1]);
        if (bm[2] === "million" || bm[2] === "M") nB *= 1e6;
        else if (bm[2] === "billion" || bm[2] === "bn") nB *= 1e9;
        else if (bm[2] === "K") nB *= 1e3;
        out.push({
          start: sB,
          end: eB,
          raw: bm[0],
          currency: lastCur,
          amount: nB,
          aed: fromCurrency(nB, lastCur),
          style: styleFromSuffix(bm[2], ""),
          unit: "",
          suffix: bm[2],
          maxAed: null,
          bare: true
        });
      }
    }

    // Parenthetical unit conversions: (≈ 3,900/sq ft) after an AED/m² figure.
    var reApprox = /\(≈\s*(\d{1,3}(?:,\d{3})+|\d+)(?:\.(\d+))?\s*\/\s*(sq\.?\s*ft|sqft|m²|ft²|pie²)\)/g;
    while ((m = reApprox.exec(text)) !== null) {
      var sA = m.index;
      var eA = sA + m[0].length;
      if (taken(sA, eA)) continue;
      used.push([sA, eA]);
      var amtA = parseNum(m[1], m[2], "", false);
      if (amtA == null) continue;
      out.push({
        start: sA,
        end: eA,
        raw: m[0],
        currency: "AED",
        amount: amtA,
        aed: amtA,
        style: "per",
        unit: normalizeUnit(m[3]),
        suffix: "",
        maxAed: null,
        approx: true
      });
    }

    out.sort(function (a, b) { return a.start - b.start; });

    // Merge "2 million AED (545,000 USD)" when the paren amount matches the peg
    var merged = [];
    for (var i = 0; i < out.length; i++) {
      var curItem = out[i];
      var next = out[i + 1];
      if (next) {
        var between = text.slice(curItem.end, next.start);
        if (/^\s*\(\s*$/.test(between) && /^\s*\)/.test(text.slice(next.end, next.end + 2))) {
          var ratio = curItem.aed && next.aed ? Math.abs(curItem.aed - next.aed) / Math.max(curItem.aed, next.aed) : 1;
          if (ratio < 0.05) {
            var close = text.charAt(next.end) === ")" ? next.end + 1 : next.end;
            curItem.end = close;
            curItem.raw = text.slice(curItem.start, curItem.end);
            curItem.maxAed = null;
            merged.push(curItem);
            i += 1;
            continue;
          }
        }
      }
      merged.push(curItem);
    }
    return merged;
  }

  function extractPricesEs(text) {
    // Parse Spanish-formatted strings when we cannot align with an English snapshot.
    if (!text) return [];
    var out = [];
    var used = [];
    function taken(s, e) {
      for (var i = 0; i < used.length; i++) {
        if (s < used[i][1] && used[i][0] < e) return true;
      }
      return false;
    }
    var re = new RegExp(
      CUR + "\\s*" + NUM_ES + SUFFIX + UNIT +
      "(?:\\s*[\\u2013\\-–]\\s*(?:" + CUR + "\\s*)?" + NUM_ES + SUFFIX + ")?",
      "g"
    );
    var m;
    while ((m = re.exec(text)) !== null) {
      var s = m.index;
      var e = s + m[0].length;
      if (taken(s, e)) continue;
      used.push([s, e]);
      var amt = parseNum(m[2], m[3], m[4], true);
      if (amt == null) continue;
      var range = null;
      if (m[7] != null) {
        var rAmt = parseNum(m[7], m[8], m[9], true);
        if (rAmt != null) range = fromCurrency(rAmt, m[6] || m[1]);
      }
      out.push({
        start: s,
        end: e,
        raw: m[0],
        currency: m[1],
        amount: amt,
        aed: fromCurrency(amt, m[1]),
        style: styleFromSuffix(m[4], m[5]),
        unit: normalizeUnit(m[5]),
        suffix: m[4] || "",
        maxAed: range
      });
    }
    var re2 = new RegExp(NUM_ES + "\\s*(millones|million|billion)?" + "\\s*" + CUR + UNIT, "g");
    while ((m = re2.exec(text)) !== null) {
      var s2 = m.index;
      var e2 = s2 + m[0].length;
      if (taken(s2, e2)) continue;
      used.push([s2, e2]);
      var amt2 = parseNum(m[1], m[2], m[3], true);
      if (amt2 == null) continue;
      out.push({
        start: s2,
        end: e2,
        raw: m[0],
        currency: m[4],
        amount: amt2,
        aed: fromCurrency(amt2, m[4]),
        style: styleFromSuffix(m[3], m[5]),
        unit: normalizeUnit(m[5]),
        suffix: m[3] || "",
        maxAed: null
      });
    }
    out.sort(function (a, b) { return a.start - b.start; });
    return out;
  }

  function replacePrices(text, prices, currency, lang, areaUnit) {
    if (!prices || !prices.length) return text;
    var loc = lang === "es" ? extractPricesEs(text) : extractPrices(text);
    // If counts differ, try the other parser
    if (loc.length !== prices.length) {
      var alt = lang === "es" ? extractPrices(text) : extractPricesEs(text);
      if (alt.length === prices.length) loc = alt;
    }
    if (loc.length !== prices.length) {
      // Fall back: if the text is still the English original, use original spans
      loc = prices;
    }
    if (loc.length !== prices.length) return text;
    var out = text;
    for (var i = prices.length - 1; i >= 0; i--) {
      var src = prices[i];
      var at = loc[i];
      var fromKind = areaKind(src.unit);
      var areaChanges = !!(areaUnit && fromKind && fromKind !== areaUnit);
      if (currency === "AED" && !areaChanges) {
        // Leave the localized AED token as-is when the area unit is unchanged.
        continue;
      }
      var formatted;
      if (src.maxAed != null) {
        formatted = formatRange(src.aed, src.maxAed, src.style || "m", currency, lang, src.unit, areaUnit);
      } else {
        formatted = formatConverted(src.aed, src.style || "plain", currency, lang, src.unit, areaUnit);
      }
      if (src.approx) formatted = "(≈ " + formatted + ")";
      out = out.slice(0, at.start) + formatted + out.slice(at.end);
    }
    return out;
  }

  function isTbcOrPlaceholder(text) {
    if (!text) return true;
    var t = String(text).trim();
    if (!t) return true;
    if (/^\[from AED/i.test(t) && /[…\.]{1}|…/.test(t) && !/\d/.test(t)) return true;
    if (/^(TBC|Sold out|Price on request|POA)$/i.test(t)) return true;
    return false;
  }

  var api = {
    AED_PER_USD: AED_PER_USD,
    USD_PER_EUR: USD_PER_EUR,
    AED_PER_EUR: AED_PER_EUR,
    GBP_PER_EUR: GBP_PER_EUR,
    AED_PER_GBP: AED_PER_GBP,
    SQFT_PER_SQM: SQFT_PER_SQM,
    EUR_RATE_DATE_EN: EUR_RATE_DATE_EN,
    EUR_RATE_DATE_ES: EUR_RATE_DATE_ES,
    STORAGE_KEY: STORAGE_KEY,
    storedCurrency: storedCurrency,
    saveCurrency: saveCurrency,
    toCurrency: toCurrency,
    fromCurrency: fromCurrency,
    formatConverted: formatConverted,
    formatRange: formatRange,
    formatBudget: formatBudget,
    formatIncome: formatIncome,
    formatCompact: formatCompact,
    eurNote: eurNote,
    gbpNote: gbpNote,
    usdNote: usdNote,
    adjustPerArea: adjustPerArea,
    areaKind: areaKind,
    extractPrices: extractPrices,
    extractPricesEs: extractPricesEs,
    replacePrices: replacePrices,
    isTbcOrPlaceholder: isTbcOrPlaceholder,
    CURRENCIES: ["AED", "USD", "EUR", "GBP"]
  };

  if (typeof module === "object" && module.exports) module.exports = api;
  root.jmFx = api;
})(typeof window !== "undefined" ? window : typeof global !== "undefined" ? global : this);
