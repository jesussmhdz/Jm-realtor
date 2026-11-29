/* Site-wide surface-area conversion.
   Default display unit is square feet. Visitors can switch to square metres.
   1 square metre = 10.7639 square feet. The original figure stays in the tooltip.
   Choice is stored in localStorage under jm-area-unit. */
(function (root) {
  "use strict";

  var SQFT_PER_SQM = (root.jmFx && root.jmFx.SQFT_PER_SQM) || 10.7639;
  var STORAGE_KEY = "jm-area-unit";
  var UNITS = { sqft: true, sqm: true };

  var UNIT_SQFT = "(?:sq\\.?\\s*ft|sqft|ft²|pies?\\s*cuadrados?|pies²|pie²)";
  var UNIT_SQM = "(?:m²|m2|sq\\.?\\s*m|sqm|metros?\\s*cuadrados?|metro\\s*cuadrado|square\\s+met(?:re|er)s?)";
  var UNIT = "(" + UNIT_SQFT + "|" + UNIT_SQM + ")";
  var SUFFIX = "(?:\\s*(million|millones|billion|bn|M))?";
  var NUM_EN = "(\\d{1,3}(?:,\\d{3})+|\\d+)(?:\\.(\\d+))?";
  var NUM_ES = "(\\d{1,3}(?:\\.\\d{3})+|\\d+)(?:\\,(\\d+))?";

  function storedUnit() {
    try {
      var v = root.localStorage && root.localStorage.getItem(STORAGE_KEY);
      if (v && UNITS[v]) return v;
    } catch (e) {}
    return "sqft";
  }

  function saveUnit(unit) {
    if (!UNITS[unit]) unit = "sqft";
    try {
      if (root.localStorage) root.localStorage.setItem(STORAGE_KEY, unit);
    } catch (e) {}
    return unit;
  }

  function kindFromUnit(unit) {
    if (!unit) return null;
    var u = String(unit);
    if (new RegExp("^\\s*(?:/\\s*)?(?:" + UNIT_SQM + ")\\s*$", "i").test(u)) return "sqm";
    if (new RegExp("^\\s*(?:/\\s*)?(?:" + UNIT_SQFT + ")\\s*$", "i").test(u)) return "sqft";
    if (root.jmFx && root.jmFx.areaKind) return root.jmFx.areaKind(u);
    return null;
  }

  function toSqm(value, from) {
    if (from === "sqm") return value;
    return value / SQFT_PER_SQM;
  }

  function fromSqm(sqm, to) {
    if (to === "sqm") return sqm;
    return sqm * SQFT_PER_SQM;
  }

  function groupInt(intStr, lang) {
    var sep = lang === "es" ? "." : ",";
    return String(intStr).replace(/\B(?=(\d{3})+(?!\d))/g, sep);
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

  function unitLabel(unit, lang, per) {
    if (unit === "sqm") return per ? (lang === "es" ? "por m²" : "per m²") : "m²";
    if (lang === "es") return per ? "por pie²" : "pies²";
    return per ? "per sq ft" : "sq ft";
  }

  function compactLabel(unit, lang) {
    if (unit === "sqm") return "m²";
    return lang === "es" ? "pies²" : "sq ft";
  }

  function formatArea(sqm, unit, lang, style) {
    var n = fromSqm(sqm, unit);
    var abs = Math.abs(n);
    var body;
    if (abs >= 1e6 && (style === "million" || style === "billion" || style !== "plain")) {
      var m = n / 1e6;
      var word = lang === "es" ? "millones de " : "million ";
      body = formatFixed(m, prettyDecimals(m, 2) || (Math.abs(m) < 10 ? 1 : 0), lang) + " " + word + unitLabel(unit, lang, false);
      return body.replace(/\s+/g, " ").trim();
    }
    var decimals;
    if (abs >= 100) decimals = 0;
    else if (abs >= 10) decimals = prettyDecimals(n, 1);
    else decimals = prettyDecimals(n, 2) || 1;
    if (decimals === 0) n = Math.round(n);
    else n = Math.round(n * Math.pow(10, decimals)) / Math.pow(10, decimals);
    return formatFixed(n, decimals, lang) + " " + unitLabel(unit, lang, false);
  }

  function formatRange(minSqm, maxSqm, unit, lang, style) {
    if (fromSqm(minSqm, unit) >= 1e6 && fromSqm(maxSqm, unit) >= 1e6) {
      var a = fromSqm(minSqm, unit) / 1e6;
      var b = fromSqm(maxSqm, unit) / 1e6;
      var word = lang === "es" ? "millones de " : "million ";
      return formatFixed(a, prettyDecimals(a, 2) || 1, lang) + "–" + formatFixed(b, prettyDecimals(b, 2) || 1, lang) + " " + word + unitLabel(unit, lang, false);
    }
    var left = formatArea(minSqm, unit, lang, style || "plain");
    var right = formatArea(maxSqm, unit, lang, style || "plain");
    var stripped = right.replace(new RegExp("\\s*(?:" + UNIT_SQFT + "|" + UNIT_SQM + "|millones de pies²|millones de m²|million sq ft|million m²)$", "i"), "").trim();
    var unitPart = left.match(new RegExp("\\s*(?:" + UNIT_SQFT + "|" + UNIT_SQM + "|millones de pies²|millones de m²|million sq ft|million m²)$", "i"));
    stripped = right.replace(/\s+(pies²|m²|sq ft|million sq ft|million m²|millones de pies²|millones de m²)$/i, "").trim();
    var keepUnit = (left.match(/\s+(pies²|m²|sq ft|million sq ft|million m²|millones de pies²|millones de m²)$/i) || [" " + unitLabel(unit, lang, false)])[0];
    return left.replace(/\s+(pies²|m²|sq ft|million sq ft|million m²|millones de pies²|millones de m²)$/i, "") + "–" + stripped + keepUnit;
  }

  function parseNum(intPart, decPart, suffix, es) {
    var whole = String(intPart || "0");
    if (es) whole = whole.replace(/\./g, "");
    else whole = whole.replace(/,/g, "");
    var n = parseFloat(whole + (decPart ? "." + decPart : ""));
    if (!isFinite(n)) return null;
    var s = suffix || "";
    if (s === "million" || s === "millones" || s === "M") n *= 1e6;
    else if (s === "billion" || s === "bn") n *= 1e9;
    return n;
  }

  function styleFromSuffix(suffix) {
    if (suffix === "million" || suffix === "millones") return "million";
    if (suffix === "billion" || suffix === "bn") return "billion";
    if (suffix === "M") return "million";
    return "plain";
  }

  function pushHit(out, used, start, end, item) {
    for (var i = 0; i < used.length; i++) {
      if (start < used[i][1] && used[i][0] < end) return;
    }
    used.push([start, end]);
    item.start = start;
    item.end = end;
    out.push(item);
  }

  function extractAreas(text, es) {
    if (!text) return [];
    var out = [];
    var used = [];
    var NUM = es ? NUM_ES : NUM_EN;
    // Skip currency-prefixed per-area prices; fx.js handles those (AED 25/sq ft).
    var currencyPrefix = /(?:AED|USD|EUR|GBP)\s*$/;

    var re = new RegExp(
      NUM + SUFFIX +
      "(?:\\s*[\\u2013\\-–]\\s*" + NUM + SUFFIX + ")?" +
      "\\s*" + UNIT,
      "gi"
    );
    var m;
    while ((m = re.exec(text)) !== null) {
      var start = m.index;
      var end = start + m[0].length;
      // If a currency code sits immediately before, this is a price-per-area token.
      var before = text.slice(Math.max(0, start - 5), start);
      if (currencyPrefix.test(before) || /\/\s*$/.test(before)) continue;
      var amt = parseNum(m[1], m[2], m[3], es);
      if (amt == null) continue;
      // Groups: 1 int, 2 dec, 3 suffix, 4 int2, 5 dec2, 6 suffix2, 7 unit
      var unitRaw = m[7];
      if (!unitRaw) continue;
      var kind = kindFromUnit(unitRaw);
      if (!kind) continue;
      var max = null;
      if (m[4] != null) {
        var amt2 = parseNum(m[4], m[5], m[6] || m[3], es);
        if (amt2 != null) max = toSqm(amt2, kind);
      }
      pushHit(out, used, start, end, {
        raw: m[0],
        kind: kind,
        sqm: toSqm(amt, kind),
        maxSqm: max,
        style: styleFromSuffix(m[3] || m[6] || ""),
        type: "measure"
      });
    }

    // "per sq ft" / "por m²" / "price per sq ft" labels with no adjacent number already captured
    var rePer = new RegExp(
      "(?:precio\\s+)?(?:per|por|price\\s+per)\\s+" + UNIT,
      "gi"
    );
    while ((m = rePer.exec(text)) !== null) {
      var s2 = m.index;
      var e2 = s2 + m[0].length;
      var kind2 = kindFromUnit(m[1]);
      if (!kind2) continue;
      pushHit(out, used, s2, e2, {
        raw: m[0],
        kind: kind2,
        sqm: null,
        maxSqm: null,
        style: "label",
        type: "label"
      });
    }
    attachInheritedUnits(text, out, used, es);
    out.sort(function (a, b) { return a.start - b.start; });
    return out;
  }

  /* "98–112, 169–173, 209–229, 273–275 sqm" — only the last range carries the unit.
     Also "437–609 m² built, plots 711–1,086" when a later range in the same
     clause has no unit of its own. */
  function attachInheritedUnits(text, out, used, es) {
    var num = es ? NUM_ES : NUM_EN;
    var rangeRe = new RegExp(num + "\\s*[\\u2013\\-–]\\s*" + num, "g");
    function isUsed(s, e) {
      for (var i = 0; i < used.length; i++) {
        if (s < used[i][1] && used[i][0] < e) return true;
      }
      return false;
    }
    var ranges = [];
    var m;
    while ((m = rangeRe.exec(text)) !== null) {
      ranges.push({
        start: m.index,
        end: m.index + m[0].length,
        raw: m[0],
        a: parseNum(m[1], m[2], "", es),
        b: parseNum(m[3], m[4], "", es)
      });
    }
    function unitAt(pos) {
      var tail = text.slice(pos, pos + 24);
      var um = tail.match(new RegExp("^\\s*" + UNIT, "i"));
      if (!um) return null;
      var kind = kindFromUnit(um[1]);
      return kind ? kind : null;
    }
    function linked(a, b) {
      if (b.start < a.end) return false;
      var mid = text.slice(a.end, b.start);
      // comma / slash list, optional short label ("2BR", "plots")
      return /^\s*[,;\/]\s*(?:[A-Za-zÁÉÍÓÚáéíóúñÑ0-9+./°-]{1,16}\s+){0,3}$/.test(mid) ||
        /^\s+(?:[A-Za-záéíóúñÑ.'’]{1,16}\s+){0,3}[,;]?\s*(?:[A-Za-záéíóúñÑ.'’]{1,16}\s+)?$/.test(mid);
    }
    var i, j;
    for (i = 0; i < ranges.length; i++) {
      if (ranges[i].a == null || ranges[i].b == null) continue;
      if (isUsed(ranges[i].start, ranges[i].end) && !unitAt(ranges[i].end)) continue;
    }
    // Build chains of linked ranges
    var seen = [];
    for (i = 0; i < ranges.length; i++) {
      if (ranges[i].a == null) continue;
      if (seen[i]) continue;
      var chain = [i];
      seen[i] = true;
      var last = i;
      for (j = i + 1; j < ranges.length; j++) {
        if (linked(ranges[last], ranges[j])) {
          chain.push(j);
          seen[j] = true;
          last = j;
        } else if (ranges[j].start > ranges[last].end + 80) {
          break;
        } else if (!linked(ranges[last], ranges[j])) {
          // gap that is not a link: stop extending this chain
          if (ranges[j].start > ranges[last].end) break;
        }
      }
      var kind = null;
      for (j = 0; j < chain.length; j++) {
        var u = unitAt(ranges[chain[j]].end);
        if (u) kind = u;
      }
      if (!kind) {
        // inherit from a measure shortly before the first range
        var first = ranges[chain[0]];
        for (j = 0; j < out.length; j++) {
          var h = out[j];
          if (h.type !== "measure" || !h.kind || h.end > first.start) continue;
          var between = text.slice(h.end, first.start);
          if (between.length <= 50 && !/[.!?]/.test(between) && /^[\s,;A-Za-záéíóúñÑ.'’-]*$/.test(between)) {
            kind = h.kind;
          }
        }
      }
      if (!kind) continue;
      for (j = 0; j < chain.length; j++) {
        var r = ranges[chain[j]];
        if (isUsed(r.start, r.end)) continue;
        pushHit(out, used, r.start, r.end, {
          raw: r.raw,
          kind: kind,
          sqm: toSqm(r.a, kind),
          maxSqm: toSqm(r.b, kind),
          style: "plain",
          type: "measure"
        });
      }
    }
  }

  function mergeDualUnitPairs(text, hits) {
    var out = [];
    for (var i = 0; i < hits.length; i++) {
      var a = hits[i];
      var b = hits[i + 1];
      if (a.type === "measure" && b && b.type === "measure" && a.kind && b.kind && a.kind !== b.kind) {
        var mid = text.slice(a.end, b.start);
        var after = text.slice(b.end, b.end + 2);
        if (/^\s*\(\s*$/.test(mid) && /^\s*\)/.test(after)) {
          a.pair = b;
          a.end = b.end + after.indexOf(")") + 1;
          a.raw = text.slice(a.start, a.end);
          out.push(a);
          i++;
          continue;
        }
      }
      out.push(a);
    }
    return out;
  }

  function replaceAreas(text, hits, unit, lang) {
    if (!hits || !hits.length) return text;
    hits = mergeDualUnitPairs(text, hits.slice());
    var out = text;
    for (var i = hits.length - 1; i >= 0; i--) {
      var h = hits[i];
      var formatted;
      if (h.type === "label") {
        var raw = h.raw;
        var lead = raw.replace(new RegExp("\\s*(?:" + UNIT_SQFT + "|" + UNIT_SQM + ")\\s*$", "i"), "");
        formatted = lead.replace(/\s+$/, "") + " " + unitLabel(unit, lang, false);
        if (/^price\s+per\s+$/i.test(lead) || /^precio\s+por\s+$/i.test(lead) || /^per\s+$/i.test(lead) || /^por\s+$/i.test(lead)) {
          formatted = unitLabel(unit, lang, true);
          if (/^price\s+per/i.test(raw)) formatted = (lang === "es" ? "precio " : "price ") + formatted;
          else if (/^precio\s+por/i.test(raw)) formatted = (lang === "es" ? "precio " : "price ") + formatted;
        }
      } else if (h.pair) {
        var chosen = (h.kind === unit) ? h : (h.pair.kind === unit ? h.pair : h);
        if (chosen.maxSqm != null) formatted = formatRange(chosen.sqm, chosen.maxSqm, unit, lang, chosen.style);
        else formatted = formatArea(chosen.sqm, unit, lang, chosen.style);
      } else if (h.maxSqm != null) {
        formatted = formatRange(h.sqm, h.maxSqm, unit, lang, h.style);
      } else {
        formatted = formatArea(h.sqm, unit, lang, h.style);
      }
      if (h.kind === unit && h.type !== "label") {
        // Still reformat so EN/ES unit labels stay consistent, but if the
        // original string is already in this unit keep a familiar shape.
        formatted = formatted;
      }
      out = out.slice(0, h.start) + formatted + out.slice(h.end);
    }
    return collapseDuplicateUnits(out);
  }

  /* "98–275 sqm (1,055–2,960 sq ft)" becomes the same figure twice after conversion. */
  function collapseDuplicateUnits(text) {
    return text.replace(
      /(\d[\d.,]*(?:\s*[\u2013\-–]\s*\d[\d.,]*)?\s+(?:millones de |million )?(?:m²|sq ft|pies²))\s*\(\s*\1\s*\)/g,
      "$1"
    );
  }

  function originalTitle(hits, text) {
    if (!hits || !hits.length) return text;
    return hits.map(function (h) { return h.raw; }).join("; ");
  }

  var api = {
    SQFT_PER_SQM: SQFT_PER_SQM,
    STORAGE_KEY: STORAGE_KEY,
    UNITS: ["sqft", "sqm"],
    storedUnit: storedUnit,
    saveUnit: saveUnit,
    toSqm: toSqm,
    fromSqm: fromSqm,
    kindFromUnit: kindFromUnit,
    unitLabel: unitLabel,
    compactLabel: compactLabel,
    formatArea: formatArea,
    formatRange: formatRange,
    extractAreas: extractAreas,
    replaceAreas: replaceAreas,
    originalTitle: originalTitle
  };

  if (typeof module === "object" && module.exports) module.exports = api;
  root.jmArea = api;
})(typeof window !== "undefined" ? window : typeof global !== "undefined" ? global : this);
