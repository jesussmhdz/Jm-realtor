/* JM Realtor: live viewers pill. Supabase Realtime Presence over a plain WebSocket (Phoenix protocol v1), no third-party script.
   Anonymous: a random per-tab id (sessionStorage), no cookies, nothing is stored. The pill stays hidden until a real presence sync arrives. */
(function () {
  "use strict";
  var WS_URL = "wss://olvqaqixypuasommmzbo.supabase.co/realtime/v1/websocket", KEY = "sb_publishable_s2vV_1OXN8Ew5r6OY-vtGg_aOZlc6oz", TOPIC = "realtime:jm-live-viewers";
  var pill = document.getElementById("live-viewers");
  if (!pill || !("WebSocket" in window)) return;
  var nEl = pill.querySelector(".live-pill__n"), tEl = pill.querySelector(".live-pill__t");
  var TXT = {
    en: { one: "person viewing this page now", many: "people viewing this page now" },
    es: { one: "persona viendo esta página ahora", many: "personas viendo esta página ahora" }
  };
  var id;
  try { id = sessionStorage.getItem("jm-live-id"); } catch (e) {}
  if (!id) {
    id = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(36).slice(2, 12);
    try { sessionStorage.setItem("jm-live-id", id); } catch (e2) {}
  }
  var ws, ref = 0, hb, retryTimer, retries = 0, closing = false, joined = false, synced = false, people = {};

  function lang() { return document.documentElement.lang === "es" ? "es" : "en"; }
  function count() { var n = 0; for (var k in people) if (Object.prototype.hasOwnProperty.call(people, k)) n++; return n; }
  function render() {
    var n = count();
    if (!joined || !synced || n < 1) { pill.hidden = true; return; }
    var t = TXT[lang()];
    nEl.textContent = String(n);
    tEl.textContent = n === 1 ? t.one : t.many;
    pill.hidden = false;
  }
  function send(topic, event, payload) {
    if (ws && ws.readyState === 1) ws.send(JSON.stringify({ topic: topic, event: event, payload: payload, ref: String(++ref), join_ref: "1" }));
  }
  function presence(ev) { send(TOPIC, "presence", { type: "presence", event: ev, payload: ev === "track" ? { v: 1 } : {} }); }
  function reset() { joined = false; synced = false; people = {}; clearInterval(hb); render(); }
  function connect() {
    clearTimeout(retryTimer);
    if (closing || (ws && ws.readyState < 2)) return;
    try { ws = new WebSocket(WS_URL + "?apikey=" + encodeURIComponent(KEY) + "&vsn=1.0.0"); } catch (e) { return; }
    var mine = ws;
    ws.onopen = function () {
      send(TOPIC, "phx_join", { config: { broadcast: { self: false }, presence: { key: id }, postgres_changes: [], private: false }, access_token: KEY });
      hb = setInterval(function () { send("phoenix", "heartbeat", {}); }, 25000);
    };
    ws.onmessage = function (m) {
      var d; try { d = JSON.parse(m.data); } catch (e) { return; }
      if (d.topic !== TOPIC) return;
      var p = d.payload || {};
      if (d.event === "phx_reply") {
        if (p.status === "ok" && !joined && p.response && "postgres_changes" in p.response) {
          joined = true; retries = 0;
          if (document.visibilityState !== "hidden") presence("track");
        } else if (p.status === "error") { try { mine.close(); } catch (e2) {} }
      } else if (d.event === "presence_state") {
        people = {}; for (var k in p) people[k] = 1; synced = true; render();
      } else if (d.event === "presence_diff") {
        var j = p.joins || {}, l = p.leaves || {}, key;
        for (key in l) if (!(key in j)) delete people[key];
        for (key in j) people[key] = 1;
        render();
      } else if (d.event === "phx_close" || d.event === "phx_error" || (d.event === "system" && p.status === "error")) {
        try { mine.close(); } catch (e3) {}
      }
    };
    ws.onclose = function () {
      if (ws !== mine) return;
      reset();
      if (closing || retries >= 6) return;
      retryTimer = setTimeout(connect, Math.min(30000, 2000 * Math.pow(2, retries++)));
    };
    ws.onerror = function () { try { mine.close(); } catch (e) {} };
  }
  function stop() { closing = true; clearTimeout(retryTimer); clearInterval(hb); try { if (ws) ws.close(); } catch (e) {} }

  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "hidden") { if (joined) presence("untrack"); }
    else if (joined) presence("track");
    else if (!closing && (!ws || ws.readyState > 1)) { retries = 0; connect(); }
  });
  window.addEventListener("pagehide", stop);
  window.addEventListener("pageshow", function (e) { if (e.persisted) { closing = false; retries = 0; connect(); } });
  new MutationObserver(render).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  connect();
})();
