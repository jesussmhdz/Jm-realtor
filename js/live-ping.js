/* JM Realtor — anonymous live-visitor heartbeat for the private live monitor.
   No cookies. An anonymous per-tab id lives in sessionStorage (jm_live_sid).
   Sends a lightweight POST on load and every 30 s while the tab is visible.
   Never runs on live-monitor.html, and not on localhost unless testing
   (window.__JM_LIVE_PING_TEST = true or ?live_ping_test=1). Network errors are silent. */
(function () {
  "use strict";
  try {
    var path = location.pathname || "/";
    if (/live-monitor/i.test(path)) return;
    var host = location.hostname;
    var local = host === "localhost" || host === "127.0.0.1" || host === "" || host === "[::1]";
    var testing = false;
    try {
      testing = window.__JM_LIVE_PING_TEST === true || /(?:^|[?&])live_ping_test=1(?:&|$)/.test(location.search);
    } catch (e) {}
    if (local && !testing) return;
    if (location.protocol !== "http:" && location.protocol !== "https:") return;
    if (!window.fetch) return;

    var KEY = "jm_live_sid";
    var VALID = /^[A-Za-z0-9_-]{8,64}$/;
    var sid = "";
    try { sid = sessionStorage.getItem(KEY) || ""; } catch (e) {}
    if (!VALID.test(sid)) {
      sid = "";
      try {
        if (window.crypto && crypto.randomUUID) sid = crypto.randomUUID().replace(/-/g, "");
      } catch (e) {}
      if (!VALID.test(sid)) {
        sid = "";
        for (var i = 0; i < 24; i++) sid += "abcdefghijklmnopqrstuvwxyz0123456789".charAt(Math.floor(Math.random() * 36));
        sid = Date.now().toString(36) + sid;
      }
      sid = sid.slice(0, 32);
      try { sessionStorage.setItem(KEY, sid); } catch (e) {}
    }

    var ENDPOINT = "https://olvqaqixypuasommmzbo.supabase.co/functions/v1/live-ping";

    function lang() {
      try {
        var l = (document.documentElement.getAttribute("lang") || "en").toLowerCase();
        return l.indexOf("es") === 0 ? "es" : "en";
      } catch (e) { return "en"; }
    }

    function ping() {
      try {
        if (document.visibilityState && document.visibilityState !== "visible") return;
        var p = fetch(ENDPOINT, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ session_id: sid, page_path: (location.pathname || "/").slice(0, 200), lang: lang() }),
          keepalive: true,
          credentials: "omit",
          mode: "cors"
        });
        if (p && p.catch) p.catch(function () {});
      } catch (e) {}
    }

    ping();
    setInterval(ping, 30000);
    document.addEventListener("visibilitychange", function () {
      if (document.visibilityState === "visible") ping();
    });
  } catch (e) {}
})();
