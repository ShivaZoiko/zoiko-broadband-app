/*
 * Zoiko Broadband app screens.
 *
 * Served by the Android app at https://zoikobroadband.com/__app/ (ShellWebViewClient), so these
 * screens share the website's origin: the same localStorage sign-in ("token", "user") the website
 * uses, and the API's CORS rules. Website pages open in the same WebView; Back returns here.
 *
 * Only real data is shown. Plans, line status, speeds and bills are not available from the API
 * yet, so those cards show what the customer can do instead, linking to the website's guides.
 */
(function () {
  "use strict";

  var SITE = "https://zoikobroadband.com";
  var API = "https://api.zoikobroadband.com";
  var app = document.getElementById("app");
  var tabsEl = document.getElementById("tabs");
  var sheetRoot = document.getElementById("sheet-root");
  var toastEl = document.getElementById("toast");

  // ── Icons (24×24 stroke) ──
  var P = {
    wifi: '<path d="M2 8.8a15 15 0 0 1 20 0"/><path d="M5.5 12.3a10 10 0 0 1 13 0"/><path d="M9 15.8a5 5 0 0 1 6 0"/><circle class="accent" cx="12" cy="19.5" r="1"/>',
    laptop: '<rect x="4" y="4.5" width="16" height="11" rx="1.5"/><path class="accent" d="M2 19.5h20"/>',
    headset: '<path d="M4 15v-3a8 8 0 0 1 16 0v3"/><rect x="2.5" y="13.5" width="4" height="6" rx="1.5"/><rect x="17.5" y="13.5" width="4" height="6" rx="1.5"/><path class="accent" d="M19.5 19.5c0 1.5-2 2.5-5 2.5"/>',
    shield: '<path d="M12 2.5 4 5.5v6c0 5 3.4 8.6 8 10 4.6-1.4 8-5 8-10v-6z"/><path class="accent" d="m8.5 12 2.5 2.5 4.5-5"/>',
    bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    userc: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="10" r="3.2"/><path d="M6.2 18.4a7 7 0 0 1 11.6 0"/>',
    home: '<path d="M3 11 12 3.5 21 11"/><path d="M5.5 9.5V20h5v-6h3v6h5V9.5"/>',
    card: '<rect x="2.5" y="5" width="19" height="14" rx="2"/><path d="M2.5 10h19"/><path class="accent" d="M6 15h5"/>',
    chev: '<path d="m9 5 7 7-7 7"/>',
    back: '<path d="m15 5-7 7 7 7"/>',
    mail: '<rect x="2.5" y="5" width="19" height="14" rx="2"/><path d="m3 6.5 9 6.5 9-6.5"/>',
    lock: '<rect x="4.5" y="10.5" width="15" height="10.5" rx="2"/><path d="M8 10.5V7a4 4 0 0 1 8 0v3.5"/><circle cx="12" cy="15.8" r="0.6"/>',
    eye: '<path d="M1.5 12S5.5 5 12 5s10.5 7 10.5 7-4 7-10.5 7S1.5 12 1.5 12z"/><circle cx="12" cy="12" r="3"/>',
    eyeoff: '<path d="M3 3l18 18"/><path d="M10.6 5.1A10 10 0 0 1 12 5c6.5 0 10.5 7 10.5 7a17 17 0 0 1-3 3.8M6.6 6.6C3.4 8.5 1.5 12 1.5 12s4 7 10.5 7a10 10 0 0 0 4.4-1"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
    finger: '<path d="M12 11v3.5a8 8 0 0 1-1.6 4.8"/><path d="M8.5 11.5a3.5 3.5 0 0 1 7 0v2a12 12 0 0 1-.8 4.3"/><path d="M5.5 13.5V11a6.5 6.5 0 0 1 11.7-3.9"/><path d="M18.5 11v2a15 15 0 0 1-.6 4.2"/><path d="M4 8.5A9.5 9.5 0 0 1 12 2.5"/><path d="M6.8 16.5A10 10 0 0 0 5.5 19"/>',
    userplus: '<circle cx="10" cy="7.5" r="4"/><path d="M2.5 20.5a7.5 7.5 0 0 1 12-6"/><path class="accent" d="M18.5 14v7M15 17.5h7"/>',
    help: '<circle cx="12" cy="12" r="10"/><path d="M9.3 9a2.8 2.8 0 0 1 5.4 1c0 2-2.7 2.5-2.7 4"/><circle cx="12" cy="17.5" r="0.6"/>',
    gauge: '<path d="M3.5 17a9 9 0 1 1 17 0"/><path class="accent" d="m12 14 4.5-4.5"/><circle cx="12" cy="14" r="1.2"/>',
    router: '<rect x="2.5" y="12.5" width="19" height="7" rx="2"/><path d="M6 12.5V5M18 12.5V5"/><path class="accent" d="M7 16h.01M10 16h.01M13 16h.01"/>',
    book: '<path d="M2.5 5.5c3-1.5 6.5-1.5 9.5 1 3-2.5 6.5-2.5 9.5-1V19c-3-1.5-6.5-1.5-9.5 1-3-2.5-6.5-2.5-9.5-1z"/><path d="M12 6.5V20"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20.5 20.5-4.5-4.5"/>',
    file: '<path d="M6 2.5h8l4.5 4.5V21.5H6z"/><path d="M14 2.5V7h4.5"/><path class="accent" d="M9 12h6M9 15.5h6M9 9h2"/>',
    phone: '<path d="M5 3h3.5l1.5 5-2.2 1.4a11 11 0 0 0 6.8 6.8L16 14l5 1.5V19a2 2 0 0 1-2 2A17 17 0 0 1 3 5a2 2 0 0 1 2-2z"/>',
    move: '<path d="M3.5 11 11 4.5 18.5 11"/><path d="M5.5 9.5V19h6"/><path class="accent" d="M14 16.5h7m-2.5-2.5 2.5 2.5-2.5 2.5"/>',
    updown: '<path d="M7 20V4m-4 4 4-4 4 4"/><path d="M17 4v16m-4-4 4 4 4-4"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.9 1.2V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-2.9-1.2l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1A1.7 1.7 0 0 0 3 14.1H3a2 2 0 1 1 0-4h.1A1.7 1.7 0 0 0 4.6 9a1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 2.9-1.2V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 2.9 1.2l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0 1.2 2.9H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    alert: '<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path class="accent" d="M12 9v4"/><circle cx="12" cy="17" r="0.6"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    checkc: '<circle cx="12" cy="12" r="10"/><path d="m7.5 12.5 3 3 6-6.5"/>',
    logout: '<path d="M14 4h4.5A1.5 1.5 0 0 1 20 5.5v13a1.5 1.5 0 0 1-1.5 1.5H14"/><path d="M10 16.5 14.5 12 10 7.5M14.5 12H3.5"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
    chat: '<path d="M4 4.5h16a1.5 1.5 0 0 1 1.5 1.5v10a1.5 1.5 0 0 1-1.5 1.5H9l-5 4v-4H4A1.5 1.5 0 0 1 2.5 16V6A1.5 1.5 0 0 1 4 4.5z"/><path class="accent" d="M7.5 11h.01M12 11h.01M16.5 11h.01"/>',
    calendar: '<rect x="3" y="4.5" width="18" height="16.5" rx="2"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4"/><path class="accent" d="M7.5 13.5h2M11 13.5h2M14.5 13.5h2M7.5 17h2M11 17h2"/>',
    tag: '<path d="M3 12V3.5h8.5L21 13l-8 8z"/><circle class="accent" cx="7.8" cy="8.2" r="1.3"/>',
    tools: '<path d="M14.5 6.5a4 4 0 0 0 5 5L21 13l-8 8-4.5-4.5 8-8z"/><path class="accent" d="M3 21l6-6"/>',
    info: '<circle cx="12" cy="12" r="10"/><path d="M12 11v6"/><circle cx="12" cy="7.5" r="0.6"/>'
  };
  function ic(name, cls) {
    return '<svg class="i' + (cls ? " " + cls : "") + '" viewBox="0 0 24 24" aria-hidden="true">' + (P[name] || "") + "</svg>";
  }
  var GOOGLE_G =
    '<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.6 13.2l7.9 6.1C12.4 13.7 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.4 5.7c4.3-4 6.9-9.9 6.9-17.1z"/><path fill="#FBBC05" d="M10.5 28.7a14.5 14.5 0 0 1 0-9.3l-7.9-6.1a24 24 0 0 0 0 21.5z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.4-5.7c-2.1 1.4-4.8 2.3-8.5 2.3-6.3 0-11.6-4.2-13.5-9.9l-7.9 6.1C6.6 42.6 14.6 48 24 48z"/></svg>';

  var WAVE_WHITE_TOP =
    '<svg class="wave" viewBox="0 0 400 46" preserveAspectRatio="none" aria-hidden="true"><path d="M0 8C120 52 280 52 400 4V46H0Z" fill="#0d3d6d"/><path d="M0 8C120 52 280 52 400 4" fill="none" stroke="#ffc22e" stroke-width="7"/><path d="M220 40C300 34 360 22 400 4" fill="none" stroke="#5bb8f0" stroke-width="6"/></svg>';
  var WAVE_IMG =
    '<svg class="wave" viewBox="0 0 400 40" preserveAspectRatio="none" aria-hidden="true"><path d="M0 26C140 2 260 2 400 18V40H0Z" fill="#0b2f5c"/><path d="M0 26C140 2 260 2 400 18" fill="none" stroke="#5bb8f0" stroke-width="5"/><path d="M180 12C270 6 340 10 400 18" fill="none" stroke="#ffc22e" stroke-width="5"/></svg>';
  var WAVE_BOTTOM =
    '<svg class="bottom-wave" viewBox="0 0 400 56" preserveAspectRatio="none" aria-hidden="true"><path d="M0 30C130 8 270 8 400 26V56H0Z" fill="#0a2a55"/><path d="M0 30C130 8 270 8 400 26" fill="none" stroke="#ffc22e" stroke-width="6"/><path d="M140 16C240 10 330 14 400 26" fill="none" stroke="#5bb8f0" stroke-width="5"/></svg>';
  var SWOOSH =
    '<svg class="swoosh" viewBox="0 0 300 120" preserveAspectRatio="none" aria-hidden="true"><path d="M0 120C120 100 220 60 300 20V120Z" fill="#12568a" opacity=".55"/><path d="M40 120C150 96 240 58 300 22" fill="none" stroke="#ffc22e" stroke-width="10"/><path d="M90 120C190 100 260 72 300 52" fill="none" stroke="#5bb8f0" stroke-width="8"/></svg>';
  var HEADLINE_RULE =
    '<svg class="headline-rule" viewBox="0 0 190 12" aria-hidden="true"><path d="M4 10C60 2 130 1 186 4" fill="none" stroke="#ffc22e" stroke-width="3.5" stroke-linecap="round"/></svg>';

  // ── Utilities ──
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function $(sel) { return app.querySelector(sel); }
  var toastTimer;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.hidden = true; }, 4200);
  }
  function store(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { /* storage off */ } }
  function load(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }

  // ── Session (same keys as the website) ──
  function token() { return load("token"); }
  function user() { try { return JSON.parse(load("user") || "null"); } catch (e) { return null; } }
  function cleanUser(u) {
    var out = {};
    for (var k in u || {}) if (k !== "password") out[k] = u[k];
    return out;
  }
  function saveSession(t, u) {
    store("token", t);
    store("user", JSON.stringify(cleanUser(u)));
    try { sessionStorage.setItem("zb_alive", "1"); } catch (e) { /* ignore */ }
    window.dispatchEvent(new Event("authChanged"));
  }
  function clearSession() {
    store("token", null);
    store("user", null);
    window.dispatchEvent(new Event("authChanged"));
  }
  function firstName(u) {
    u = u || {};
    var n = u.first_name || u.username || (u.email ? String(u.email).split("@")[0] : "");
    return n ? n.charAt(0).toUpperCase() + n.slice(1) : "";
  }
  function fullName(u) {
    u = u || {};
    var n = [u.first_name, u.last_name].filter(Boolean).join(" ");
    return n || u.username || "Your account";
  }

  // "Keep me signed in" off: forget the session when the app is started again.
  (function keepSignedIn() {
    var alive = null;
    try { alive = sessionStorage.getItem("zb_alive"); } catch (e) { /* ignore */ }
    if (!alive && load("zb_keep") === "0" && token()) clearSession();
    try { sessionStorage.setItem("zb_alive", "1"); } catch (e) { /* ignore */ }
  })();

  // ── API ──
  function api(path, opts) {
    opts = opts || {};
    var headers = { "Content-Type": "application/json", "X-Frontend-Origin": SITE };
    if (opts.auth && token()) headers.Authorization = "Token " + token();
    return fetch(API + path, {
      method: opts.method || "GET",
      headers: headers,
      body: opts.body ? JSON.stringify(opts.body) : undefined
    }).then(
      function (res) {
        return res.text().then(function (text) {
          var data = null;
          try { data = text ? JSON.parse(text) : null; } catch (e) { data = null; }
          return { ok: res.ok, status: res.status, data: data };
        });
      },
      function () {
        throw new Error("You seem to be offline. Check your connection and try again.");
      }
    );
  }
  function apiError(data, fallback, status) {
    if (status >= 500) {
      if (data && typeof data.error === "string") return data.error; // e.g. 503 "We couldn't send the email…"
      return "Our server had a problem (error " + status + "). Please try again later.";
    }
    if (!data || typeof data !== "object") return fallback + (status ? " (error " + status + ")" : "");
    if (typeof data.error === "string") return data.error;
    if (typeof data.detail === "string") return data.detail;
    if (typeof data.message === "string") return data.message;
    var k = Object.keys(data)[0];
    if (!k) return fallback;
    var v = data[k];
    var msg = Array.isArray(v) ? v[0] : v;
    if (typeof msg !== "string") return fallback;
    return k === "non_field_errors" || k === "error" ? msg : msg.replace(/^This field/, k.charAt(0).toUpperCase() + k.slice(1).replace(/_/g, " "));
  }

  // ── Native plugins (Capacitor bridge, present on zoikobroadband.com pages in the app) ──
  function native(plugin, method, args) {
    var C = window.Capacitor;
    if (!C || typeof C.nativePromise !== "function") return Promise.reject(new Error("Only available in the app."));
    return C.nativePromise(plugin, method, args || {});
  }
  function bioStatus() {
    return native("ZoikoBiometric", "status").catch(function () { return { available: false, enabled: false }; });
  }

  // ── Navigation ──
  var TAB_ROUTES = ["home", "broadband", "bills", "support", "account"];
  var PUBLIC_ROUTES = ["welcome", "signin", "register", "forgot"];
  function parseHash() {
    var h = location.hash.replace(/^#\/?/, "");
    var q = h.indexOf("?");
    var name = (q < 0 ? h : h.slice(0, q)) || "";
    var params = {};
    if (q >= 0) h.slice(q + 1).split("&").forEach(function (kv) {
      var p = kv.split("=");
      if (p[0]) params[decodeURIComponent(p[0])] = decodeURIComponent(p[1] || "");
    });
    return { name: name, params: params };
  }
  function go(route, replace) {
    var url = "#/" + route;
    if (replace) location.replace(url); else location.hash = url;
  }
  function web(path) {
    location.href = SITE + path;
  }
  function openLinko() { web("/get-help?app_open=linko"); }

  // Data-attribute actions: data-go="route", data-tab="route", data-web="/path", data-act="name"
  document.addEventListener("click", function (e) {
    var el = e.target.closest("[data-go],[data-tab],[data-web],[data-act]");
    if (!el) return;
    if (el.dataset.go) { e.preventDefault(); go(el.dataset.go); }
    else if (el.dataset.tab) { e.preventDefault(); go(el.dataset.tab, true); }
    else if (el.dataset.web) { e.preventDefault(); web(el.dataset.web); }
    else if (el.dataset.act && actions[el.dataset.act]) { e.preventDefault(); actions[el.dataset.act](el); }
  });

  var actions = {
    linko: openLinko,
    bell: function () {
      sheet('<h3>Notifications</h3><p>You have no notifications. Updates about your account and orders will appear here.</p>' +
        '<button class="btn btn-yellow" data-close>OK</button>');
    },
    signout: signOutSheet,
    togglePw: function (el) {
      var input = el.parentNode.querySelector("input");
      var show = input.type === "password";
      input.type = show ? "text" : "password";
      el.innerHTML = ic(show ? "eyeoff" : "eye");
      el.setAttribute("aria-label", show ? "Hide password" : "Show password");
    },
    google: googleSignIn,
    biometric: biometricSignIn,
    backOr: function (el) {
      if (history.length > 1) history.back(); else go(el.dataset.fallback || "welcome", true);
    }
  };

  // ── Sheet ──
  function sheet(html, onReady) {
    sheetRoot.innerHTML = '<div class="scrim" data-scrim><div class="sheet" role="dialog" aria-modal="true">' + html + "</div></div>";
    var scrim = sheetRoot.firstChild;
    scrim.addEventListener("click", function (e) {
      if (e.target === scrim || e.target.closest("[data-close]")) closeSheet();
    });
    if (onReady) onReady(scrim.firstChild);
  }
  function closeSheet() { sheetRoot.innerHTML = ""; }

  // ── Shared pieces ──
  function brandTop(opts) {
    opts = opts || {};
    return '<header class="brand-top' + (opts.compact ? " compact" : "") + '">' +
      (opts.back ? '<button class="corner left" data-act="backOr" data-fallback="' + opts.back + '" aria-label="Back">' + ic("back") + "</button>" : "") +
      '<img class="logo" src="img/logo.svg" alt="Zoiko Broadband" />' +
      (opts.help ? '<button class="corner right" data-web="/get-help" aria-label="Help">' + ic("help") + "</button>" : "") +
      WAVE_WHITE_TOP + "</header>";
  }
  function top(title, sub, opts) {
    opts = opts || {};
    return '<header class="top' + (opts.sub ? " sub" : "") + '">' + SWOOSH +
      '<div class="top-row">' +
      (opts.sub
        ? '<button class="icon-btn back" data-act="backOr" data-fallback="account" aria-label="Back">' + ic("back") + "</button>"
        : '<img class="logo" src="img/logo-white.svg" alt="Zoiko Broadband" />') +
      '<div class="top-actions">' +
      '<button class="icon-btn" data-act="bell" aria-label="Notifications">' + ic("bell") + "</button>" +
      '<button class="icon-btn" data-tab="account" aria-label="My account">' + ic("userc") + "</button>" +
      "</div></div>" +
      "<h1>" + title + "</h1>" + (sub ? "<p>" + sub + "</p>" : "") + "</header>";
  }
  function qa(icon, label, attrs, desc, extra) {
    return '<button class="qa' + (extra ? " " + extra : "") + '" ' + attrs + ">" + ic(icon) + "<b>" + label + "</b>" +
      (desc ? "<small>" + desc + "</small>" : "") + ic("chev", "chev-ic") + "</button>";
  }
  function row(icon, title, sub, attrs) {
    return "<button " + attrs + ">" + ic(icon) + '<span class="txt"><b>' + title + "</b><span>" + sub + "</span></span>" + ic("chev", "chev-ic") + "</button>";
  }
  function linkoPromo(title, text, list) {
    return '<section class="promo' + (list ? "" : "") + '">' +
      '<img src="img/robot.jpg" alt="" /><span class="sep"></span><div class="txt">' +
      "<h3>" + title + "</h3><p>" + text + "</p>" +
      (list ? "<ul>" + list.map(function (l) { return "<li>" + ic("checkc") + l + "</li>"; }).join("") + "</ul>" : "") +
      '<button class="pill pill-yellow" data-act="linko">Chat with Linko ' + ic("chev") + "</button></div></section>";
  }
  function connectionCard() {
    return '<section class="card status">' +
      '<div class="status-head"><span class="dot">' + ic("wifi") + "</span>" +
      '<div><h3>Check your connection</h3><p>Live line status and speed results are coming to the app. Until then, these guides can help.</p></div>' +
      '<img src="img/router.jpg" alt="" /></div>' +
      '<div class="status-foot">' +
      '<button class="pill pill-outline" data-web="/led-light-meanings">Router lights guide ' + ic("chev") + "</button>" +
      '<button class="pill pill-outline" data-web="/report-a-fault">Report a fault ' + ic("chev") + "</button>" +
      "</div></section>";
  }
  function faultCard() {
    return '<section class="card list-card">' +
      '<span class="badge-ic" style="background:#e3f6e7;color:#1a9a3c">' + ic("shield") + "</span>" +
      '<span class="txt"><strong>Having a problem?</strong><span>Report a fault and our team will look into it.</span></span>' +
      '<button class="pill pill-green" data-web="/report-a-fault">Report a fault</button></section>';
  }
  function servicesCard(title) {
    return '<button class="card list-card" data-web="/all-plans">' +
      '<span class="badge-ic">' + ic("home") + "</span>" +
      '<span class="txt"><strong>' + title + "</strong><span>Your plan will show here. Browse plans and upgrades.</span></span>" +
      ic("chev", "chev-ic") + "</button>";
  }

  function renderTabs(active) {
    var items = [["home", "home", "Home"], ["broadband", "wifi", "Broadband"], ["bills", "card", "Bills"], ["support", "headset", "Support"], ["account", "user", "Account"]];
    tabsEl.innerHTML = items.map(function (t) {
      return '<button data-tab="' + t[0] + '"' + (t[0] === active ? ' aria-current="page"' : "") + ">" + ic(t[1]) + "<span>" + t[2] + "</span></button>";
    }).join("");
    tabsEl.hidden = false;
    document.body.classList.add("has-tabs");
  }
  function hideTabs() {
    tabsEl.hidden = true;
    document.body.classList.remove("has-tabs");
  }

  // ── Screens: signed out ──
  var SLIDES = [
    {
      title: "Your Home and Business", em: "Connected",
      tiles: [["wifi", "Ultrafast Broadband"], ["laptop", "Reliable Connectivity"], ["headset", "Expert UK Support"], ["shield", "Secure &amp; Trusted"]],
      img: '<div class="hero-img"><img src="img/skyline.jpg" alt="" />' + WAVE_IMG + "</div>"
    },
    {
      title: "Your account,", em: "In your pocket",
      tiles: [["finger", "Fingerprint sign-in"], ["updown", "Plans &amp; upgrades"], ["alert", "Report a fault"], ["card", "Billing help"]],
      img: '<div class="hero-img spot"><img src="img/router.jpg" alt="" /></div>'
    },
    {
      title: "Help whenever", em: "You need it",
      tiles: [["chat", "Chat with Linko"], ["book", "Setup guides"], ["router", "Router help"], ["phone", "Contact us"]],
      img: '<div class="hero-img spot"><img src="img/robot.jpg" alt="" /></div>'
    }
  ];

  function welcome() {
    hideTabs();
    document.documentElement.classList.add("no-scroll"); // the welcome screen fits the phone and never scrolls
    app.innerHTML = '<div class="navy-screen fit">' + brandTop() +
      '<div class="slides" id="slides">' + SLIDES.map(function (s, i) {
        return '<section class="slide" aria-roledescription="slide" aria-label="' + (i + 1) + ' of 3">' +
          '<h1 class="headline">' + s.title + "<em>" + s.em + "</em></h1>" + HEADLINE_RULE +
          '<div class="tiles">' + s.tiles.map(function (t) { return '<div class="tile">' + ic(t[0]) + "<span>" + t[1] + "</span></div>"; }).join("") + "</div>" +
          s.img + "</section>";
      }).join("") + "</div>" +
      '<div class="cta"><button class="btn btn-yellow" data-go="register">Get started ' + ic("chev", "chev") + "</button>" +
      '<button class="btn btn-outline" data-go="signin">Sign in</button></div>' +
      '<div class="dots" role="tablist">' + SLIDES.map(function (s, i) {
        return '<button role="tab" aria-label="Slide ' + (i + 1) + '" data-slide="' + i + '"' + (i === 0 ? ' aria-current="true"' : "") + "></button>";
      }).join("") + "</div>" +
      '<p class="foot-note">Manage your broadband anytime, anywhere</p></div>';

    var slides = $("#slides");
    var dots = app.querySelectorAll("[data-slide]");
    slides.addEventListener("scroll", function () {
      var i = Math.round(slides.scrollLeft / slides.clientWidth);
      dots.forEach(function (d, j) { d.setAttribute("aria-current", j === i ? "true" : "false"); });
    }, { passive: true });
    dots.forEach(function (d) {
      d.addEventListener("click", function () {
        slides.scrollTo({ left: slides.clientWidth * Number(d.dataset.slide), behavior: "smooth" });
      });
    });
  }

  function signin(params) {
    hideTabs();
    var notice = "";
    if (params.verified === "1") notice = '<div class="notice ok">Your email is verified. You can sign in now.</div>';
    if (params.ended === "1") notice = '<div class="notice">Your session ended. Please sign in again.</div>';
    app.innerHTML = '<div class="navy-screen">' + brandTop({ compact: true, back: "welcome", help: true }) +
      '<h1 class="headline" style="margin-top:20px">Sign in to your account</h1>' +
      '<p class="lede">Manage your broadband, bills, orders and support in one place.</p>' +
      notice +
      '<form class="form" id="f" novalidate style="margin-top:' + (notice ? "14px" : "0") + '">' +
      '<label class="field">' + ic("mail") + '<span class="sr-only">Email address</span><input name="email" type="email" autocomplete="email" placeholder="Email address" required /></label>' +
      '<label class="field">' + ic("lock") + '<span class="sr-only">Password</span><input name="password" type="password" autocomplete="current-password" placeholder="Password" required />' +
      '<button type="button" class="eye" data-act="togglePw" aria-label="Show password">' + ic("eye") + "</button></label>" +
      '<div class="row-between"><label class="check"><input type="checkbox" name="keep"' + (load("zb_keep") === "0" ? "" : " checked") + " />Keep me signed in</label>" +
      '<button type="button" class="link-btn" data-go="forgot">Forgot your password?</button></div>' +
      '<button class="btn btn-yellow" type="submit">Sign in ' + ic("chev", "chev") + "</button>" +
      '<div class="divider">Or sign in with</div>' +
      '<div class="alt-row" id="alt">' +
      '<button type="button" class="alt-btn" data-act="biometric" id="bio" hidden>' + ic("finger") + "<span>Fingerprint /<br>Face unlock</span></button>" +
      '<button type="button" class="alt-btn" data-act="google"><span class="g">' + GOOGLE_G + "</span><span>Continue<br>with Google</span></button>" +
      "</div></form>" +
      '<button class="new-card" data-go="register"><span class="ic">' + ic("userplus") + "</span>" +
      "<span><strong>New to Zoiko Broadband?</strong><span>Create an account to check availability, order a plan and manage your services.</span></span>" +
      ic("chev", "chev-ic") + "</button>" + WAVE_BOTTOM + "</div>";

    bioStatus().then(function (s) {
      var bio = $("#bio");
      if (!bio) return;
      if (s.available) bio.hidden = false;
      else $("#alt").classList.add("single");
      bio.dataset.enabled = s.enabled ? "1" : "0";
    });
    if (!window.Capacitor) $("#alt").classList.add("single");

    $("#f").addEventListener("submit", function (e) {
      e.preventDefault();
      var f = e.target;
      var email = f.email.value.trim();
      var password = f.password.value;
      if (!email || !password) { toast("Enter your email address and password."); return; }
      store("zb_keep", f.keep.checked ? "1" : "0");
      busy(f, true, "Signing in…");
      api("/api/accounts/login/", { method: "POST", body: { email: email, password: password } })
        .then(function (r) {
          if (!r.ok || !r.data || !r.data.token) throw new Error(apiError(r.data, "Your email or password is incorrect.", r.status));
          saveSession(r.data.token, r.data.user);
          afterSignIn();
        })
        .catch(function (err) { toast(err.message); busy(f, false); });
    });
  }

  function busy(form, on, label) {
    var b = form.querySelector('[type="submit"]');
    if (!b) return;
    if (on) { b.dataset.label = b.innerHTML; b.disabled = true; b.innerHTML = '<span class="spin"></span> ' + label; }
    else if (b.dataset.label) { b.disabled = false; b.innerHTML = b.dataset.label; }
  }

  function googleSignIn() {
    native("ZoikoGoogle", "signIn")
      .then(function (r) {
        if (!r || !r.idToken) throw new Error("Google sign-in was cancelled");
        toast("Signing you in…");
        return api("/api/accounts/social-user/", { method: "POST", body: { provider: "google", access_token: r.idToken } });
      })
      .then(function (r) {
        if (!r.ok || !r.data || !r.data.token) throw new Error(apiError(r.data, "Google sign-in failed. Please try again.", r.status));
        store("zb_keep", "1");
        saveSession(r.data.token, r.data.user);
        afterSignIn();
      })
      .catch(function (err) {
        var m = (err && err.message) || "";
        // Android reports some Google set-up problems as "cancelled", so never fail silently.
        if (/cancel/i.test(m)) m = "Google sign-in didn't complete. Please try again, or sign in with your email and password.";
        toast(m || "Google sign-in failed. Please try again.");
      });
  }

  function biometricSignIn(el) {
    if (el.dataset.enabled !== "1") {
      toast("Sign in with your password or Google first. We'll then offer to turn on fingerprint sign-in.");
      return;
    }
    native("ZoikoBiometric", "unlock")
      .then(function (r) {
        var t = JSON.parse(r.secret).token;
        // Check the saved session is still valid before using it.
        return fetch(API + "/api/accounts/dashboard/", { headers: { Authorization: "Token " + t } }).then(function (res) {
          if (res.status === 401 || res.status === 403) {
            native("ZoikoBiometric", "disable");
            throw new Error("That sign-in has expired. Sign in with your password, then turn fingerprint sign-in on again.");
          }
          if (!res.ok) throw new Error("We couldn't reach Zoiko Broadband. Please try again.");
          return res.json().then(function (u) { store("zb_keep", "1"); saveSession(t, u); go("home", true); });
        }, function () { throw new Error("You seem to be offline. Check your connection and try again."); });
      })
      .catch(function (err) {
        var m = (err && err.message) || "";
        if (/cancel/i.test(m)) return;
        toast(m || "Fingerprint sign-in failed.");
      });
  }

  function afterSignIn() {
    go("home", true);
    if (load("zb_bio_offer") === "no") return;
    bioStatus().then(function (s) {
      if (!s.available || s.enabled) return;
      sheet('<h3>Sign in with your fingerprint?</h3><p>Next time, sign in with your fingerprint or face instead of your password. You can turn this off in Account → Security &amp; sign-in.</p>' +
        '<button class="btn btn-yellow" id="bio-yes">Turn on</button><button class="plain" id="bio-no">Not now</button>', function (el) {
        el.querySelector("#bio-yes").onclick = function () { closeSheet(); enableBiometric(); };
        el.querySelector("#bio-no").onclick = function () { store("zb_bio_offer", "no"); closeSheet(); };
      });
    });
  }

  function enableBiometric() {
    return native("ZoikoBiometric", "enable", { secret: JSON.stringify({ token: token() }) })
      .then(function () { toast("Fingerprint sign-in is on."); return true; })
      .catch(function (err) {
        if (!/cancel/i.test((err && err.message) || "")) toast((err && err.message) || "Couldn't turn on fingerprint sign-in.");
        return false;
      });
  }

  function register() {
    hideTabs();
    app.innerHTML = '<div class="navy-screen">' + brandTop({ compact: true, back: "welcome", help: true }) +
      '<h1 class="headline" style="margin-top:20px">Create your account</h1>' +
      '<p class="lede">Check availability, order a plan and manage your services.</p>' +
      '<div id="done"></div>' +
      '<form class="form" id="f" novalidate>' +
      '<label class="field">' + ic("user") + '<span class="sr-only">Username</span><input name="username" autocomplete="username" autocapitalize="none" placeholder="Username" required /></label>' +
      '<label class="field">' + ic("mail") + '<span class="sr-only">Email address</span><input name="email" type="email" autocomplete="email" placeholder="Email address" required /></label>' +
      '<label class="field">' + ic("lock") + '<span class="sr-only">Password</span><input name="password" type="password" autocomplete="new-password" placeholder="Create a password" required />' +
      '<button type="button" class="eye" data-act="togglePw" aria-label="Show password">' + ic("eye") + "</button></label>" +
      '<label class="field">' + ic("lock") + '<span class="sr-only">Confirm password</span><input name="password2" type="password" autocomplete="new-password" placeholder="Confirm password" required />' +
      '<button type="button" class="eye" data-act="togglePw" aria-label="Show password">' + ic("eye") + "</button></label>" +
      '<button class="btn btn-yellow" type="submit">Create account ' + ic("chev", "chev") + "</button>" +
      '<div class="divider">Or continue with</div>' +
      '<div class="alt-row single"><button type="button" class="alt-btn" data-act="google"><span class="g">' + GOOGLE_G + "</span><span>Continue with Google</span></button></div>" +
      "</form>" +
      '<button class="new-card" data-go="signin"><span class="ic">' + ic("user") + "</span>" +
      "<span><strong>Already have an account?</strong><span>Sign in to manage your broadband.</span></span>" + ic("chev", "chev-ic") + "</button>" +
      WAVE_BOTTOM + "</div>";

    $("#f").addEventListener("submit", function (e) {
      e.preventDefault();
      var f = e.target;
      var body = { username: f.username.value.trim(), email: f.email.value.trim(), password: f.password.value, password2: f.password2.value };
      if (!body.username || !body.email || !body.password) { toast("Please fill in every field."); return; }
      if (body.password !== body.password2) { toast("The passwords don't match."); return; }
      busy(f, true, "Creating account…");
      api("/api/accounts/register/", { method: "POST", body: body })
        .then(function (r) {
          if (r.status >= 500 && !(r.data && typeof r.data.error === "string")) {
            // The backend saves the account before sending the verification email, so a server
            // error here usually means the account exists but the email could not be sent.
            throw new Error("Your account may have been created, but we couldn't send the verification email (error " + r.status +
              "). Try signing in, or use \"Forgot your password?\" to get an email. If that fails, contact us.");
          }
          if (!r.ok) throw new Error(apiError(r.data, "We couldn't create your account. Please try again.", r.status));
          f.remove();
          $("#done").innerHTML = '<div class="notice ok" style="margin-bottom:14px"><b>Check your email.</b><br>We sent a verification link to ' + esc(body.email) +
            ". Open it on this phone to verify your account, then sign in. If you can't see it, check your spam or junk folder.</div>" +
            '<div class="cta" style="padding-top:0"><button class="btn btn-yellow" data-go="signin">Go to sign in ' + ic("chev", "chev") + "</button></div>";
        })
        .catch(function (err) { toast(err.message); busy(f, false); });
    });
  }

  function forgot() {
    hideTabs();
    app.innerHTML = '<div class="navy-screen">' + brandTop({ compact: true, back: "signin", help: true }) +
      '<h1 class="headline" style="margin-top:20px">Reset your password</h1>' +
      "<p class=\"lede\">Enter your email address and we'll send you a link to reset your password.</p>" +
      '<div id="done"></div>' +
      '<form class="form" id="f" novalidate>' +
      '<label class="field">' + ic("mail") + '<span class="sr-only">Email address</span><input name="email" type="email" autocomplete="email" placeholder="Email address" required /></label>' +
      '<button class="btn btn-yellow" type="submit">Send reset link ' + ic("chev", "chev") + "</button></form>" + WAVE_BOTTOM + "</div>";
    $("#f").addEventListener("submit", function (e) {
      e.preventDefault();
      var f = e.target;
      var email = f.email.value.trim();
      if (!email) { toast("Enter your email address."); return; }
      busy(f, true, "Sending…");
      api("/api/accounts/forgot-password/", { method: "POST", body: { email: email } })
        .then(function (r) {
          if (!r.ok) throw new Error(apiError(r.data, "We couldn't send the link. Please try again.", r.status));
          f.remove();
          $("#done").innerHTML = '<div class="notice ok" style="margin-bottom:14px">If an account uses ' + esc(email) +
            ", we've sent a reset link to it. Open the link on this phone to choose a new password.</div>" +
            '<div class="cta" style="padding-top:0"><button class="btn btn-outline" data-go="signin">Back to sign in</button></div>';
        })
        .catch(function (err) { toast(err.message); busy(f, false); });
    });
  }

  // ── Screens: signed in ──
  function greeting() {
    var h = new Date().getHours();
    return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
  }

  function home() {
    renderTabs("home");
    var name = firstName(user());
    app.innerHTML = top(greeting() + (name ? ", <em>" + esc(name) + "</em>" : ""), "Welcome to your Zoiko Broadband") +
      '<div class="body">' + servicesCard("My home") + connectionCard() +
      '<div class="section-h"><h2>Quick actions</h2><button data-tab="support">See all ' + ic("chev") + "</button></div>" +
      '<div class="grid3">' +
      qa("wifi", "Wi-Fi help", 'data-web="/change-wi-fi-channel"') +
      qa("router", "Router lights", 'data-web="/led-light-meanings"') +
      qa("gauge", "Speed guide", 'data-web="/which-speed-do-i-need"') +
      qa("updown", "Plans", 'data-web="/all-plans"') +
      qa("move", "Moving home", 'data-web="/moving-home"') +
      qa("headset", "Get help", 'data-tab="support"') +
      "</div>" +
      '<div class="two">' +
      '<button class="card mini" data-tab="bills">' + ic("calendar") + "<span><b>Payments</b><span>Billing help and how to pay</span></span></button>" +
      '<button class="card mini warm" data-web="/installation-guide">' + ic("tools") + "<span><b>Your installation</b><span>What happens on the day</span></span></button>" +
      "</div>" +
      linkoPromo("Meet <em>Linko</em>", "Your intelligent broadband assistant. Get answers, troubleshooting and account help, 24/7.") +
      "</div>";
    refreshUser();
  }

  function broadband() {
    renderTabs("broadband");
    app.innerHTML = top("My Broadband", "Manage your service, performance and plan.") +
      '<div class="body">' + servicesCard("Your plan") + connectionCard() +
      '<div class="grid3">' +
      qa("wifi", "Manage Wi-Fi", 'data-web="/change-wi-fi-channel"', "Channels, signal and settings") +
      qa("laptop", "Wired &amp; wireless", 'data-web="/wired-a-wireless-speed"', "Best speed on every device") +
      qa("gauge", "Which speed?", 'data-web="/which-speed-do-i-need"', "Find the right speed for you") +
      qa("updown", "Change your plan", 'data-web="/all-plans"', "Upgrade or add services") +
      qa("move", "Moving home", 'data-web="/moving-home"', "Take your service with you") +
      qa("settings", "Router setup", 'data-web="/installation-routers"', "Set up and connect your router") +
      "</div>" + faultCard() +
      '<section class="promo"><img src="img/router.jpg" alt="" /><span class="sep"></span><div class="txt">' +
      "<h3>Get even more from your broadband</h3><p>Explore faster speeds and extra features.</p>" +
      '<button class="pill pill-yellow" data-web="/all-plans">Upgrade options ' + ic("chev") + "</button></div></section>" +
      "</div>";
  }

  function bills() {
    renderTabs("bills");
    app.innerHTML = top("Bills &amp; Payments", "View your bills, make payments and manage your billing details.") +
      '<div class="body">' +
      '<section class="card list-card" style="align-items:flex-start">' +
      '<span class="badge-ic">' + ic("file") + "</span>" +
      '<span class="txt"><strong>Your bills</strong><span>Your bills and payment dates will appear here once they are available in the app.</span>' +
      '<br><button class="pill pill-outline" style="margin-top:10px" data-web="/payments-billing">How billing works ' + ic("chev") + "</button></span></section>" +
      '<div class="grid3">' +
      qa("card", "Billing help", 'data-web="/payments-billing"', "", "yellow") +
      qa("phone", "Contact us", 'data-web="/contact-us"') +
      qa("tag", "Plans &amp; prices", 'data-web="/all-plans"') +
      "</div>" +
      '<div class="section-h"><h2>Recent bills</h2></div>' +
      '<section class="card rows"><div class="empty">' + ic("file") + "<span>No bills to show yet.</span></div></section>" +
      linkoPromo("Need help with your bill?", "Ask Linko, our intelligent assistant, or visit our billing help.") +
      "</div>";
  }

  var TOPICS = [
    ["book", "Setup &amp; installation", "Get started and set up your broadband.", "/setup-installation"],
    ["wifi", "Wi-Fi &amp; performance", "Improve your Wi-Fi and connection speed.", "/change-wi-fi-channel"],
    ["card", "Billing &amp; payments", "Bills, payments and billing settings.", "/payments-billing"],
    ["user", "Account &amp; services", "Manage your plan, devices and account details.", "/get-help"],
    ["router", "Router lights", "What each light on your router means.", "/led-light-meanings"],
    ["gauge", "Which speed do I need?", "Pick the right speed for your home.", "/which-speed-do-i-need"],
    ["move", "Moving home", "Take your broadband with you.", "/moving-home"],
    ["phone", "Keep your phone number", "Bring your number to Zoiko.", "/keep-your-phone-number"],
    ["info", "How digital voice works", "Calls over your broadband line.", "/how-digital-voice-works"],
    ["alert", "Emergency calling", "Calling 999 with digital voice.", "/emergency-calling-guidance"],
    ["shield", "Ofcom speed commitment", "Our promise on the speeds you get.", "/ofcom-speed-commitment"],
    ["tools", "Report a fault", "Tell us about a problem with your service.", "/report-a-fault"],
    ["chat", "Contact us", "Ways to reach our team.", "/contact-us"]
  ];

  function support() {
    renderTabs("support");
    app.innerHTML = top("Support", "Get help, troubleshoot issues and manage your service, 24/7.") +
      '<div class="body">' +
      linkoPromo("Meet <em>Linko</em>", "Your intelligent broadband assistant.", ["Get instant answers", "Troubleshoot issues", "Manage your account"]) +
      '<label class="search">' + ic("search") + '<span class="sr-only">Search help</span><input id="q" type="search" placeholder="Search for help, guides or a topic…" /></label>' +
      '<div class="grid4">' +
      qa("wifi", "Fix a connection issue", 'data-web="/report-a-fault"', "", "center") +
      qa("router", "Router support", 'data-web="/led-light-meanings"', "", "center") +
      qa("gauge", "Speed guide", 'data-web="/which-speed-do-i-need"', "", "center") +
      qa("calendar", "Engineer visit", 'data-web="/installation-guide"', "", "center") +
      "</div>" + faultCard() +
      '<div class="section-h"><h2>Help topics</h2><button data-web="/get-help">View all topics ' + ic("chev") + "</button></div>" +
      '<section class="card rows" id="topics"></section>' +
      "</div>";
    var list = $("#topics");
    function show(q) {
      q = (q || "").trim().toLowerCase();
      var items = q
        ? TOPICS.filter(function (t) { return (t[1] + " " + t[2]).toLowerCase().replace(/&amp;/g, "&").indexOf(q) >= 0; })
        : TOPICS.slice(0, 4);
      list.innerHTML = items.length
        ? items.map(function (t) { return row(t[0], t[1], t[2], 'data-web="' + t[3] + '"'); }).join("")
        : '<div class="empty">' + ic("search") + "<span>No topics match. Try Linko, or <a href=\"#\" data-web=\"/get-help\">browse all help</a>.</span></div>";
    }
    show("");
    $("#q").addEventListener("input", function (e) { show(e.target.value); });
  }

  function account() {
    renderTabs("account");
    var u = user() || {};
    var initial = (firstName(u) || "?").charAt(0);
    var since = u.date_joined ? new Date(u.date_joined) : null;
    app.innerHTML = top("My Account", "Manage your details, services, preferences and security.") +
      '<div class="body">' +
      '<section class="card profile"><span class="avatar" aria-hidden="true">' + esc(initial) + "</span>" +
      '<span class="txt"><strong>' + esc(fullName(u)) + "</strong><span>" + esc(u.email || "") + "</span>" +
      (since && !isNaN(since) ? "<span>Member since " + since.toLocaleDateString("en-GB", { month: "long", year: "numeric" }) + "</span>" : "") +
      '<button class="pill pill-outline" style="margin-top:8px" data-web="/dashboard">' + ic("edit") + " Edit profile</button></span></section>" +
      '<div class="section-h"><h2>My services</h2><button data-web="/all-plans">Browse plans ' + ic("chev") + "</button></div>" +
      servicesCard("My home") +
      '<div class="section-h"><h2>Account management</h2></div>' +
      '<div class="grid3">' +
      qa("user", "Personal details", 'data-web="/dashboard"') +
      qa("file", "Bills &amp; statements", 'data-tab="bills"') +
      qa("lock", "Security &amp; sign-in", 'data-go="security"') +
      qa("move", "Moving home", 'data-web="/moving-home"') +
      qa("phone", "Contact us", 'data-web="/contact-us"') +
      qa("headset", "Help &amp; support", 'data-tab="support"') +
      "</div>" +
      '<section class="promo"><img src="img/router.jpg" alt="" /><span class="sep"></span><div class="txt">' +
      "<h3>My plan &amp; contract</h3><p>See our plans, contract terms and upgrade options.</p>" +
      '<button class="pill pill-yellow" data-web="/all-plans">View plans ' + ic("chev") + "</button></div></section>" +
      '<div class="section-h"><h2>Quick links</h2></div>' +
      '<div class="links3">' +
      '<button data-web="/terms-conditions">' + ic("file") + "Terms &amp; conditions</button>" +
      '<button data-web="/privacy-notice">' + ic("shield") + "Privacy notice</button>" +
      '<button data-act="signout">' + ic("logout") + "Sign out</button>" +
      "</div></div>";
    refreshUser();
  }

  function security() {
    hideTabs();
    app.innerHTML = top("Security &amp; sign-in", "Control how you sign in on this phone.", { sub: true }) +
      '<div class="body">' +
      '<section class="card"><div class="setting">' + ic("finger") +
      '<span class="txt"><b>Fingerprint / face sign-in</b><span id="bio-note">Checking this phone…</span></span>' +
      '<input type="checkbox" class="switch" id="bio-sw" aria-label="Fingerprint sign-in" disabled /></div></section>' +
      '<section class="card"><div class="setting">' + ic("lock") +
      '<span class="txt"><b>Keep me signed in</b><span>Stay signed in when you close the app.</span></span>' +
      '<input type="checkbox" class="switch" id="keep-sw" aria-label="Keep me signed in"' + (load("zb_keep") === "0" ? "" : " checked") + " /></div></section>" +
      '<section class="card rows">' +
      row("lock", "Change password", "Update your password on your account page.", 'data-web="/dashboard"') +
      row("mail", "Forgot your password?", "Get a reset link by email.", 'data-go="forgot"') +
      "</section></div>";
    var sw = $("#bio-sw");
    var note = $("#bio-note");
    function refresh() {
      bioStatus().then(function (s) {
        sw.disabled = !s.available;
        sw.checked = !!s.enabled;
        note.textContent = s.available
          ? (s.enabled ? "On. Sign in with your fingerprint or face." : "Off. Sign in faster with your fingerprint or face.")
          : "Set up a fingerprint or face unlock in your phone's settings to use this.";
      });
    }
    refresh();
    sw.addEventListener("change", function () {
      if (sw.checked) enableBiometric().then(refresh);
      else native("ZoikoBiometric", "disable").then(function () { toast("Fingerprint sign-in is off."); refresh(); }, refresh);
    });
    $("#keep-sw").addEventListener("change", function (e) { store("zb_keep", e.target.checked ? "1" : "0"); });
  }

  function signOutSheet() {
    bioStatus().then(function (s) {
      sheet("<h3>Sign out?</h3><p>You'll need to sign in again to manage your account in the app.</p>" +
        (s.enabled ? '<label class="check"><input type="checkbox" id="keep-bio" checked /> Keep fingerprint sign-in on this phone</label>' : "") +
        '<button class="btn btn-yellow" id="so-yes">Sign out</button><button class="plain" data-close>Cancel</button>', function (el) {
        el.querySelector("#so-yes").onclick = function () {
          var keepBio = s.enabled && el.querySelector("#keep-bio").checked;
          var done = function () { clearSession(); closeSheet(); go("signin", true); };
          if (keepBio) { done(); return; } // the saved session stays valid for fingerprint sign-in
          var t = token();
          (s.enabled ? native("ZoikoBiometric", "disable") : Promise.resolve())
            .then(function () {
              return t ? fetch(API + "/api/accounts/logout/", { method: "POST", headers: { Authorization: "Token " + t } }) : null;
            })
            .catch(function () { /* offline: still sign out locally */ })
            .then(done);
        };
      });
    });
  }

  // Keep the stored user fresh, and notice a session ended elsewhere.
  var lastRefresh = 0;
  function refreshUser() {
    if (!token() || Date.now() - lastRefresh < 60000) return;
    lastRefresh = Date.now();
    api("/api/accounts/dashboard/", { auth: true }).then(function (r) {
      if (r.status === 401 || r.status === 403) {
        clearSession();
        go("signin?ended=1", true);
      } else if (r.ok && r.data) {
        var before = load("user");
        store("user", JSON.stringify(cleanUser(r.data)));
        if (before !== load("user")) route();
      }
    }).catch(function () { /* offline: keep what we have */ });
  }

  // ── Router ──
  var SCREENS = { welcome: welcome, signin: signin, register: register, forgot: forgot, home: home, broadband: broadband, bills: bills, support: support, account: account, security: security };
  function route() {
    closeSheet();
    document.documentElement.classList.remove("no-scroll");
    var r = parseHash();
    var signedIn = !!token();
    var name = r.name;
    if (!SCREENS[name]) name = signedIn ? "home" : "welcome";
    if (!signedIn && PUBLIC_ROUTES.indexOf(name) < 0) name = "signin";
    if (signedIn && (name === "welcome" || name === "signin" || name === "register")) name = "home";
    if (name !== r.name) {
      var q = location.hash.indexOf("?");
      go(name + (q >= 0 && name === r.name ? location.hash.slice(q) : ""), true);
      return;
    }
    SCREENS[name](r.params);
    window.scrollTo(0, 0);
  }
  window.addEventListener("hashchange", route);
  route();
})();
