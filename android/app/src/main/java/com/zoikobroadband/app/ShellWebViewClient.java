package com.zoikobroadband.app;

import android.graphics.Bitmap;
import android.net.Uri;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import com.getcapacitor.Bridge;
import com.getcapacitor.BridgeWebViewClient;
import com.getcapacitor.Logger;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Map;
import org.json.JSONObject;

/**
 * Keeps Capacitor's behaviour and adds:
 *  - the app's own screens: https://zoikobroadband.com/__app/... is served from www/app in the APK,
 *    so those screens share the website's origin (its sign-in and the API's CORS rules) and work offline;
 *  - the website's /login page is replaced by the app's sign-in screen;
 *  - a link with ?app_open=linko opens the Linko chat on that website page;
 *  - a branded offline page (guide 6.9 / 13.3): when the top-level page fails to load, Chromium's
 *    error page is replaced with www/offline.html. Failures of images, scripts or iframes are left alone.
 */
public class ShellWebViewClient extends BridgeWebViewClient {

    /** Base URL the offline page is shown under, so it never matches a real page. */
    static final String OFFLINE_BASE_URL = "https://zoikobroadband.com/__app-offline";

    /** The app's own screens, served from assets/public/app (www/app). */
    static final String APP_PREFIX = "https://zoikobroadband.com/__app/";
    static final String APP_START = APP_PREFIX + "index.html";

    private static final String APP_ASSET_DIR = "public/app/";
    private static final String OFFLINE_ASSET = "public/offline.html";
    private static final Map<String, String> MIME = new HashMap<>();

    static {
        MIME.put("html", "text/html");
        MIME.put("css", "text/css");
        MIME.put("js", "text/javascript");
        MIME.put("json", "application/json");
        MIME.put("svg", "image/svg+xml");
        MIME.put("png", "image/png");
        MIME.put("jpg", "image/jpeg");
        MIME.put("webp", "image/webp");
        MIME.put("woff2", "font/woff2");
    }

    // Clicks the website's Linko launcher once React has rendered it (up to ~10 s).
    private static final String OPEN_LINKO_JS =
        "(function(){var n=0;var t=setInterval(function(){var b=document.querySelector('button[aria-label^=\"Ask Linko\"]');"
        + "if(b){clearInterval(t);b.click();}else if(++n>40){clearInterval(t);}},250);})();";
    private static final String TAG = "ZoikoShell";

    private final Bridge bridge;
    private final String pageScript;
    private final String pageScriptOrigin;
    private boolean offlineShown = false;

    /**
     * @param pageScript optional script run when a page on pageScriptOrigin finishes loading
     *                   (fallback for the document-start Google sign-in shim; it must be idempotent)
     */
    public ShellWebViewClient(Bridge bridge, String pageScript, String pageScriptOrigin) {
        super(bridge);
        this.bridge = bridge;
        this.pageScript = pageScript;
        this.pageScriptOrigin = pageScriptOrigin;
    }

    @Override
    public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
        String url = request.getUrl().toString();
        if (url.startsWith(APP_PREFIX) && "GET".equals(request.getMethod())) {
            return serveAppAsset(request.getUrl());
        }
        return super.shouldInterceptRequest(view, request);
    }

    @Override
    public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
        Uri uri = request.getUrl();
        if (request.isForMainFrame() && isWebsiteLogin(uri)) {
            // e.g. the email-verification redirect to /login?verified=1
            String verified = "1".equals(uri.getQueryParameter("verified")) ? "?verified=1" : "";
            view.loadUrl(APP_START + "#/signin" + verified);
            return true;
        }
        return super.shouldOverrideUrlLoading(view, request);
    }

    /** https://zoikobroadband.com/login or /login/ (the website's sign-in page). */
    static boolean isWebsiteLogin(Uri uri) {
        if (uri == null || !"https".equals(uri.getScheme())) {
            return false;
        }
        String host = uri.getHost();
        String path = uri.getPath();
        return ("zoikobroadband.com".equals(host) || "www.zoikobroadband.com".equals(host))
            && ("/login".equals(path) || "/login/".equals(path));
    }

    private WebResourceResponse serveAppAsset(Uri uri) {
        String path = uri.getPath();
        String rel = path == null ? "" : path.substring("/__app/".length());
        if (rel.isEmpty()) {
            rel = "index.html";
        }
        Map<String, String> headers = new HashMap<>();
        headers.put("Cache-Control", "no-cache");
        if (rel.contains("..") || rel.contains("\\") || rel.startsWith("/")) {
            return new WebResourceResponse("text/plain", "UTF-8", 404, "Not Found", headers, null);
        }
        String ext = rel.substring(rel.lastIndexOf('.') + 1).toLowerCase();
        String mime = MIME.get(ext);
        try {
            InputStream in = bridge.getContext().getAssets().open(APP_ASSET_DIR + rel);
            if (mime == null) {
                in.close();
                throw new java.io.FileNotFoundException(rel);
            }
            boolean text = mime.startsWith("text/") || mime.endsWith("json") || mime.endsWith("svg+xml");
            return new WebResourceResponse(mime, text ? "UTF-8" : null, 200, "OK", headers, in);
        } catch (Exception e) {
            return new WebResourceResponse("text/plain", "UTF-8", 404, "Not Found", headers, null);
        }
    }

    @Override
    public void onPageFinished(WebView view, String url) {
        super.onPageFinished(view, url);
        if (pageScript != null && url != null && isOnOrigin(url) && !url.startsWith(OFFLINE_BASE_URL)) {
            view.evaluateJavascript(pageScript, null);
        }
        if (url != null && isOnOrigin(url) && "linko".equals(Uri.parse(url).getQueryParameter("app_open"))) {
            view.evaluateJavascript(OPEN_LINKO_JS, null);
        }
    }

    private boolean isOnOrigin(String url) {
        // Exact origin match: "https://zoikobroadband.com" followed by "/", "?", "#" or nothing.
        if (!url.startsWith(pageScriptOrigin)) {
            return false;
        }
        if (url.length() == pageScriptOrigin.length()) {
            return true;
        }
        char next = url.charAt(pageScriptOrigin.length());
        return next == '/' || next == '?' || next == '#';
    }

    boolean isOfflineShown() {
        return offlineShown;
    }

    @Override
    public void onPageStarted(WebView view, String url, Bitmap favicon) {
        super.onPageStarted(view, url, favicon);
        if (url == null || !url.startsWith(OFFLINE_BASE_URL)) {
            offlineShown = false;
        }
    }

    @Override
    public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
        super.onReceivedError(view, request, error);
        if (request.isForMainFrame()) {
            showOffline(view, request.getUrl().toString());
        }
    }

    private void showOffline(WebView view, String failedUrl) {
        String html = readOfflinePage();
        if (html == null) {
            return; // keep Chromium's own error page rather than showing nothing
        }
        // JSONObject.quote produces a safe JavaScript string literal.
        html = html.replace("__RETRY_URL__", JSONObject.quote(failedUrl));
        offlineShown = true;
        view.loadDataWithBaseURL(OFFLINE_BASE_URL, html, "text/html", "UTF-8", null);
    }

    private String readOfflinePage() {
        try (InputStream in = bridge.getContext().getAssets().open(OFFLINE_ASSET)) {
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] buf = new byte[8192];
            int n;
            while ((n = in.read(buf)) != -1) {
                out.write(buf, 0, n);
            }
            return out.toString(StandardCharsets.UTF_8.name());
        } catch (Exception e) {
            Logger.error(TAG, "offline page missing from assets", e);
            return null;
        }
    }
}
