package com.zoikobroadband.app;

import android.net.Uri;

/** Decides which incoming links the app may open in its WebView (guide 14.5: validate deep-link targets). */
final class AppLinks {

    private AppLinks() {}

    static boolean isAllowed(Uri uri) {
        if (uri == null || !"https".equals(uri.getScheme())) {
            return false;
        }
        // Reject user-info and explicit ports, e.g. https://zoikobroadband.com@evil.example or :8443.
        if (uri.getUserInfo() != null || uri.getPort() != -1) {
            return false;
        }
        String host = uri.getHost();
        if ("zoikobroadband.com".equals(host) || "www.zoikobroadband.com".equals(host)) {
            return true; // any site page, e.g. /reset-password/<uid>/<token>
        }
        // Email verification: the API verifies the account, then redirects to the site's /login?verified=1.
        String path = uri.getPath();
        return "api.zoikobroadband.com".equals(host) && path != null && path.startsWith("/api/accounts/verify/");
    }
}
