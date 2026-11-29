/* Project / site search for jm-realtor.com. Loads /data/search-index.json built at compile time. */
(function () {
  "use strict";

  var INDEX_URL = "/data/search-index.json";
  var LIMITS = { project: 8, developer: 5, area: 5, page: 5 };
  var GROUP_ORDER = ["developer", "area", "project", "page"];
  var COPY = {
    en: {
      placeholder: "Search projects",
      search: "Search",
      open: "Open search",
      close: "Close search",
      clear: "Clear search",
      empty: "No results",
      emptyCards: "No projects match these filters.",
      project: "Projects",
      developer: "Developers",
      area: "Areas",
      page: "Pages",
      from: "From",
      nProjects: function (n) { return n === 1 ? "1 project" : n + " projects"; }
    },
    es: {
      placeholder: "Buscar proyecto",
      search: "Buscar",
      open: "Abrir búsqueda",
      close: "Cerrar búsqueda",
      clear: "Borrar búsqueda",
      empty: "Sin resultados",
      emptyCards: "Ningún proyecto coincide con estos filtros.",
      project: "Proyectos",
      developer: "Promotores",
      area: "Zonas",
      page: "Páginas",
      from: "Desde",
      nProjects: function (n) { return n === 1 ? "1 proyecto" : n + " proyectos"; }
    }
  };

  var indexPromise = null;
  var indexItems = null;
  var uid = 0;

  function lang() {
    return document.documentElement.lang === "es" ? "es" : "en";
  }
  function t() { return COPY[lang()] || COPY.en; }

  function fold(s) {
    return String(s || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
  }

  function label(val) {
    if (!val) return "";
    if (typeof val === "object") return val[lang()] || val.en || val.es || "";
    return String(val);
  }

  function escapeHtml(s) {
    return String(s || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function haystack(item) {
    if (item._hay) return item._hay;
    var parts = [];
    function add(v) {
      if (!v) return;
      if (typeof v === "object") { add(v.en); add(v.es); return; }
      parts.push(String(v));
    }
    add(item.name);
    add(item.developer);
    add(item.area);
    add(item.city);
    add(item.blurb);
    (item.aliases || []).forEach(add);
    (item.keywords || []).forEach(add);
    item._hay = fold(parts.join(" "));
    return item._hay;
  }

  function matches(item, q) {
    var tokens = fold(q).trim().split(/\s+/).filter(Boolean);
    if (!tokens.length) return false;
    var h = haystack(item);
    return tokens.every(function (tok) { return h.indexOf(tok) !== -1; });
  }

  function score(item, q) {
    var qf = fold(q).trim();
    var n = fold(label(item.name));
    if (n === qf) return 100;
    if (n.indexOf(qf) === 0) return 90;
    if ((" " + n).indexOf(" " + qf) >= 0) return 82;
    if (n.indexOf(qf) >= 0) return 78;
    var dev = fold(label(item.developer));
    if (dev && dev.indexOf(qf) === 0) return 70;
    if (dev && dev.indexOf(qf) >= 0) return 62;
    var place = fold([label(item.area), label(item.city)].join(" "));
    if (place.indexOf(qf) === 0) return 58;
    if (place.indexOf(qf) >= 0) return 50;
    return 12;
  }

  function search(q) {
    var items = indexItems || [];
    var groups = { project: [], developer: [], area: [], page: [] };
    items.forEach(function (item) {
      if (!matches(item, q)) return;
      var g = groups[item.type];
      if (g) g.push(item);
    });
    GROUP_ORDER.forEach(function (type) {
      groups[type].sort(function (a, b) {
        return score(b, q) - score(a, q) || label(a.name).localeCompare(label(b.name));
      });
      groups[type] = groups[type].slice(0, LIMITS[type] || 6);
    });
    return groups;
  }

  function formatPrice(item) {
    if (item.priceAed == null || item.priceAed === "") return "";
    var original = item.priceOriginal || "";
    var prefix = t().from + " ";
    var body = original.replace(/^\s*(From|from|Starting from|Desde)\s+/i, "");
    var fx = window.jmFx;
    var currency = document.documentElement.getAttribute("data-currency") || "AED";
    var unit = document.documentElement.getAttribute("data-area-unit") || "sqft";
    if (fx && typeof fx.formatConverted === "function") {
      try {
        body = fx.formatConverted(Number(item.priceAed), item.priceStyle || "million", currency, lang(), item.priceUnit || "", unit);
      } catch (e) {}
    }
    return prefix + body;
  }

  function priceMarkup(item) {
    var text = formatPrice(item);
    if (!text) return "";
    if (item.priceAed == null || item.priceAed === "") return escapeHtml(text);
    var original = item.priceOriginal || text;
    if (!/^\s*(From|from|Starting from|Desde)\s+/i.test(original)) {
      original = "From " + original;
    }
    return (
      '<span data-aed="' + escapeHtml(String(item.priceAed)) +
      '" data-price-style="' + escapeHtml(item.priceStyle || "million") +
      '" data-price-original="' + escapeHtml(original) + '">' +
      escapeHtml(text) + "</span>"
    );
  }

  function resolveUrl(item) {
    var url = item.url || "/";
    if (lang() === "es") {
      if (url === "/") return "/es/";
      if (url.indexOf("/#") === 0) return "/es/" + url.slice(1);
    }
    return url;
  }

  function thumbHtml(item) {
    var letter = (label(item.name) || "?").charAt(0).toUpperCase();
    if (item.thumb) {
      var cls = "jm-search__thumb" + (item.thumbKind === "logo" ? " jm-search__thumb--logo" : "");
      return '<img class="' + cls + '" src="' + escapeHtml(item.thumb) + '" alt="" width="48" height="48">';
    }
    return '<span class="jm-search__thumb jm-search__thumb--ph" aria-hidden="true">' + escapeHtml(letter) + "</span>";
  }

  function subline(item) {
    if (item.type === "project") {
      return [label(item.area), label(item.city)].filter(Boolean).filter(function (v, i, a) { return a.indexOf(v) === i; }).join(" · ");
    }
    if (item.type === "developer") {
      return t().nProjects(item.count || 0);
    }
    if (item.type === "area") {
      return [label(item.city), item.count ? t().nProjects(item.count) : ""].filter(Boolean).join(" · ");
    }
    return label(item.blurb);
  }

  function renderList(widget, groups) {
    var list = widget.list;
    var copies = t();
    var html = [];
    var options = [];
    GROUP_ORDER.forEach(function (type) {
      var rows = groups[type] || [];
      if (!rows.length) return;
      html.push('<li class="jm-search__group" role="presentation">' + escapeHtml(copies[type]) + "</li>");
      rows.forEach(function (item) {
        var id = widget.listId + "-opt-" + options.length;
        options.push(item);
        var price = item.type === "project" ? priceMarkup(item) : "";
        html.push(
          '<li role="option" id="' + id + '" class="jm-search__option-wrap">' +
            '<a class="jm-search__option" href="' + escapeHtml(resolveUrl(item)) + '" data-index="' + (options.length - 1) + '" id="' + id + '-a">' +
              thumbHtml(item) +
              '<span class="jm-search__meta">' +
                '<span class="jm-search__name">' + escapeHtml(label(item.name)) + "</span>" +
                (subline(item) ? '<span class="jm-search__sub">' + escapeHtml(subline(item)) + "</span>" : "") +
                (price ? '<span class="jm-search__price">' + price + "</span>" : "") +
              "</span>" +
            "</a>" +
          "</li>"
        );
      });
    });
    if (!options.length) {
      html.push('<li class="jm-search__empty" role="presentation">' + escapeHtml(copies.empty) + "</li>");
    }
    list.innerHTML = html.join("");
    widget.options = options;
    widget.active = options.length ? 0 : -1;
    paintActive(widget);
  }

  function paintActive(widget) {
    var nodes = widget.list.querySelectorAll(".jm-search__option");
    nodes.forEach(function (node, i) {
      var on = i === widget.active;
      node.setAttribute("aria-selected", on ? "true" : "false");
      if (on) {
        widget.input.setAttribute("aria-activedescendant", node.id);
        if (node.scrollIntoView) {
          try { node.scrollIntoView({ block: "nearest" }); } catch (e) { node.scrollIntoView(false); }
        }
      }
    });
    if (widget.active < 0) widget.input.removeAttribute("aria-activedescendant");
  }

  function openList(widget) {
    widget.list.hidden = false;
    widget.input.setAttribute("aria-expanded", "true");
    widget.root.setAttribute("aria-expanded", "true");
  }

  function closeList(widget) {
    widget.list.hidden = true;
    widget.input.setAttribute("aria-expanded", "false");
    widget.root.setAttribute("aria-expanded", "false");
    widget.input.removeAttribute("aria-activedescendant");
    widget.active = -1;
  }

  function go(widget, item) {
    if (!item) return;
    closeList(widget);
    closeHeader(widget);
    var url = resolveUrl(item);
    window.location.href = url;
  }

  function applyQuery(widget, q, fromTyping) {
    var value = (q || "").trim();
    widget.root.classList.toggle("is-filled", value.length > 0);
    if (widget.filterCards) applyCardFilter(value);
    if (!value) {
      closeList(widget);
      return;
    }
    var groups = search(value);
    renderList(widget, groups);
    openList(widget);
  }

  function openHeader(widget) {
    if (!widget.isHeader) return;
    widget.root.classList.add("is-open");
    widget.toggle.setAttribute("aria-expanded", "true");
    widget.toggle.setAttribute("aria-label", t().close);
    window.setTimeout(function () { widget.input.focus(); }, 0);
  }

  function closeHeader(widget) {
    if (!widget.isHeader) return;
    widget.root.classList.remove("is-open");
    if (widget.toggle) {
      widget.toggle.setAttribute("aria-expanded", "false");
      widget.toggle.setAttribute("aria-label", t().open);
    }
  }

  function relabel(widget) {
    var copies = t();
    widget.input.setAttribute("placeholder", copies.placeholder);
    widget.input.setAttribute("aria-label", copies.placeholder);
    if (widget.toggle && !widget.root.classList.contains("is-open")) {
      widget.toggle.setAttribute("aria-label", copies.open);
    }
    if (widget.clearBtn) widget.clearBtn.setAttribute("aria-label", copies.clear);
    if (!widget.list.hidden && widget.input.value.trim()) {
      renderList(widget, search(widget.input.value));
    }
  }

  /* ---- projects.html live filter, combined with city / status chips ---- */
  function cardHref(card) {
    var a = card.querySelector("a.card-link, a[href*='/projects/'], a[href*='projects/']");
    return a ? a.getAttribute("href") || "" : "";
  }

  function cardMatches(card, q) {
    if (!q) return true;
    var href = cardHref(card);
    var path = href.split("?")[0].split("#")[0];
    var items = indexItems || [];
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      if (it.type !== "project") continue;
      var u = (it.url || "").split("?")[0].split("#")[0];
      if (u && (u === path || u.endsWith(path) || path.endsWith(u))) {
        return matches(it, q);
      }
    }
    var text = fold(
      (card.getAttribute("data-city") || "") + " " +
      (card.getAttribute("data-area") || "") + " " +
      (card.getAttribute("data-location") || "") + " " +
      (card.textContent || "")
    );
    return fold(q).trim().split(/\s+/).every(function (tok) { return text.indexOf(tok) !== -1; });
  }

  function applyCardFilter(q) {
    var grid = document.getElementById("projects-grid");
    if (!grid) return;
    var query = (q || "").trim();
    var params = new URLSearchParams(window.location.search);
    var dev = params.get("developer") || "";
    if (dev && !query) query = dev;
    grid.querySelectorAll(".project-card[data-status], [data-status].project-card, [data-status]").forEach(function (card) {
      if (!card.classList.contains("project-card") && !card.hasAttribute("data-status")) return;
      if (!card.closest("#projects-grid")) return;
      var miss = query ? !cardMatches(card, query) : false;
      if (miss) card.setAttribute("data-search-miss", "true");
      else card.removeAttribute("data-search-miss");
    });
    grid.querySelectorAll(".area-sub, .area-section, .city-block").forEach(function (group) {
      var any = Array.prototype.some.call(group.querySelectorAll("[data-status]"), function (card) {
        return !card.hidden && card.getAttribute("data-search-miss") !== "true";
      });
      if (query && !any) group.setAttribute("data-search-miss", "true");
      else group.removeAttribute("data-search-miss");
    });
    grid.querySelectorAll("[data-area-card]").forEach(function (link) {
      var section = grid.querySelector('[data-area-section="' + link.getAttribute("data-area-card") + '"]');
      if (section && section.getAttribute("data-search-miss") === "true") link.setAttribute("data-search-miss", "true");
      else link.removeAttribute("data-search-miss");
    });
    var row = document.querySelector(".area-row");
    if (row) {
      if (query) row.setAttribute("data-search-miss", "true");
      else row.removeAttribute("data-search-miss");
    }
    var empty = document.getElementById("projects-empty");
    if (empty) {
      var shown = Array.prototype.filter.call(grid.querySelectorAll("[data-status]"), function (card) {
        return !card.hidden && card.getAttribute("data-search-miss") !== "true" && card.closest("#projects-grid");
      }).length;
      empty.hidden = shown !== 0;
    }
  }

  function hookExistingFilters() {
    if (!document.getElementById("projects-grid")) return;
    function later() { window.setTimeout(function () {
      document.querySelectorAll("[data-jm-search]").forEach(function (root) {
        var input = root.querySelector(".jm-search__input");
        var q = input ? input.value : "";
        applyCardFilter(q);
      });
      if (!document.querySelector("[data-jm-search-filter]")) {
        applyCardFilter("");
      }
    }, 0); }
    document.addEventListener("click", function (e) {
      if (e.target.closest("[data-filter], [data-city-filter]")) later();
    });
    var areaSelect = document.getElementById("location-select");
    if (areaSelect) areaSelect.addEventListener("change", later);
  }

  function loadIndex() {
    if (indexPromise) return indexPromise;
    indexPromise = fetch(INDEX_URL, { credentials: "same-origin" })
      .then(function (res) {
        if (!res.ok) throw new Error("search-index " + res.status);
        return res.json();
      })
      .then(function (data) {
        indexItems = (data && data.items) || data || [];
        if (!Array.isArray(indexItems)) indexItems = [];
        return indexItems;
      })
      .catch(function () {
        indexItems = [];
        return indexItems;
      });
    return indexPromise;
  }

  function bindWidget(root) {
    var input = root.querySelector(".jm-search__input");
    var list = root.querySelector(".jm-search__list");
    var toggle = root.querySelector(".jm-search__toggle");
    var clearBtn = root.querySelector(".jm-search__clear");
    if (!input || !list) return;
    uid += 1;
    if (!input.id) input.id = "jm-search-input-" + uid;
    if (!list.id) list.id = "jm-search-list-" + uid;
    input.setAttribute("role", "combobox");
    input.setAttribute("aria-autocomplete", "list");
    input.setAttribute("aria-expanded", "false");
    input.setAttribute("aria-controls", list.id);
    input.setAttribute("autocomplete", "off");
    input.setAttribute("spellcheck", "false");
    list.setAttribute("role", "listbox");
    var widget = {
      root: root,
      input: input,
      list: list,
      listId: list.id,
      toggle: toggle,
      clearBtn: clearBtn,
      options: [],
      active: -1,
      isHeader: root.getAttribute("data-jm-search-role") === "header",
      filterCards: root.hasAttribute("data-jm-search-filter")
    };

    relabel(widget);

    input.addEventListener("input", function () {
      applyQuery(widget, input.value, true);
    });
    input.addEventListener("focus", function () {
      if (input.value.trim()) applyQuery(widget, input.value, false);
    });
    input.addEventListener("keydown", function (e) {
      var open = !list.hidden;
      if (e.key === "ArrowDown") {
        e.preventDefault();
        if (!open) { applyQuery(widget, input.value || " ", false); return; }
        if (widget.options.length) {
          widget.active = (widget.active + 1) % widget.options.length;
          paintActive(widget);
        }
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        if (!open || !widget.options.length) return;
        widget.active = (widget.active - 1 + widget.options.length) % widget.options.length;
        paintActive(widget);
      } else if (e.key === "Home" && open && widget.options.length) {
        e.preventDefault();
        widget.active = 0;
        paintActive(widget);
      } else if (e.key === "End" && open && widget.options.length) {
        e.preventDefault();
        widget.active = widget.options.length - 1;
        paintActive(widget);
      } else if (e.key === "Enter") {
        if (open && widget.active >= 0 && widget.options[widget.active]) {
          e.preventDefault();
          go(widget, widget.options[widget.active]);
        }
      } else if (e.key === "Escape") {
        if (open) { e.preventDefault(); closeList(widget); }
        else if (widget.isHeader && root.classList.contains("is-open")) {
          e.preventDefault();
          closeHeader(widget);
          if (toggle) toggle.focus();
        }
      }
    });

    list.addEventListener("mousedown", function (e) {
      var opt = e.target.closest(".jm-search__option");
      if (!opt) return;
      e.preventDefault();
      var i = parseInt(opt.getAttribute("data-index"), 10);
      if (!isNaN(i) && widget.options[i]) go(widget, widget.options[i]);
    });

    if (clearBtn) {
      clearBtn.addEventListener("click", function () {
        input.value = "";
        applyQuery(widget, "", true);
        input.focus();
      });
    }

    if (toggle) {
      toggle.addEventListener("click", function () {
        if (root.classList.contains("is-open")) {
          closeList(widget);
          closeHeader(widget);
        } else {
          openHeader(widget);
        }
      });
    }

    document.addEventListener("click", function (e) {
      if (root.contains(e.target)) return;
      closeList(widget);
      if (widget.isHeader) closeHeader(widget);
    });

    widget._relabel = function () { relabel(widget); };
    root._jmSearch = widget;

    if (widget.filterCards) {
      var params = new URLSearchParams(window.location.search);
      var pre = params.get("q") || params.get("developer") || "";
      if (pre && !input.value) {
        input.value = pre;
        applyQuery(widget, pre, false);
        closeList(widget);
      }
    }
  }

  function init() {
    hookExistingFilters();
    var roots = document.querySelectorAll("[data-jm-search]");
    if (!roots.length) return;
    loadIndex().then(function () {
      roots.forEach(bindWidget);
      document.querySelectorAll("[data-set-lang]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          window.setTimeout(function () {
            document.querySelectorAll("[data-jm-search]").forEach(function (root) {
              if (root._jmSearch && root._jmSearch._relabel) root._jmSearch._relabel();
            });
          }, 0);
        });
      });
      new MutationObserver(function () {
        document.querySelectorAll("[data-jm-search]").forEach(function (root) {
          if (root._jmSearch && root._jmSearch._relabel) root._jmSearch._relabel();
        });
      }).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
