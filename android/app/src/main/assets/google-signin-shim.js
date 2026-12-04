// Injected at document start into https://zoikobroadband.com pages by MainActivity (app only, never on the website).
//
// The website's "Continue with Google" button (app/login/lib/socialAuth.ts) loads Google's web
// library and calls google.accounts.oauth2.initTokenClient(...).requestAccessToken(). Google blocks
// that flow inside WebViews, so this stands in for that one call and asks the app's native
// Google sign-in (GoogleSignInPlugin, Credential Manager) instead. The website's own code then posts
// the token to /api/accounts/social-user/ exactly as it does on the web.
//
// The site's script loader skips loading when an element with id "google-gsi" already has
// data-loaded="true", so a marker is added to stop the real library replacing this stand-in.
(function () {
  if (window.__zoikoGoogleShim) return;
  window.__zoikoGoogleShim = true;

  var oauth2 = {
    initTokenClient: function (config) {
      var callback = config && typeof config.callback === "function" ? config.callback : function () {};
      return {
        requestAccessToken: function () {
          var cap = window.Capacitor;
          if (!cap || typeof cap.nativePromise !== "function") {
            callback({ error: "Google sign-in is not available. Please update the app." });
            return;
          }
          cap.nativePromise("ZoikoGoogle", "signIn", {}).then(
            function (result) {
              // The backend accepts the Google ID token in the access_token field.
              callback({ access_token: result && result.idToken });
            },
            function (err) {
              callback({ error: (err && err.message) || "Google sign-in was cancelled" });
            }
          );
        },
      };
    },
  };

  window.google = window.google || {};
  window.google.accounts = window.google.accounts || {};
  window.google.accounts.oauth2 = oauth2;

  function addMarker() {
    if (document.getElementById("google-gsi")) return;
    var marker = document.createElement("script");
    marker.id = "google-gsi";
    marker.type = "application/x-zoiko-marker"; // never executed
    marker.setAttribute("data-loaded", "true");
    (document.head || document.documentElement).appendChild(marker);
  }
  // Added after parsing, not during it (React 19 hydration ignores extra tags in <head>).
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", addMarker);
  } else {
    addMarker();
  }
})();
