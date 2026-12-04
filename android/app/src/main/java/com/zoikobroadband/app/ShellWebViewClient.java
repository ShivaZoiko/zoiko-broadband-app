package com.zoikobroadband.app;

import android.graphics.Bitmap;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebView;
import com.getcapacitor.Bridge;
import com.getcapacitor.BridgeWebViewClient;
import com.getcapacitor.Logger;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import org.json.JSONObject;

/**
 * Keeps Capacitor's behaviour and adds a branded offline page (guide 6.9 / 13.3).
 *
 * When the top-level page fails to load (no network, DNS failure, timeout), Chromium's
 * error page is replaced with www/offline.html from the APK. Its "Try again" button
 * reloads the page that failed. Failures of images, scripts or iframes are left alone.
 */
public class ShellWebViewClient extends BridgeWebViewClient {

    /** Base URL the offline page is shown under, so it never matches a real page. */
    static final String OFFLINE_BASE_URL = "https://zoikobroadband.com/__app-offline";

    private static final String OFFLINE_ASSET = "public/offline.html";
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
    public void onPageFinished(WebView view, String url) {
        super.onPageFinished(view, url);
        if (pageScript != null && url != null && isOnOrigin(url) && !url.startsWith(OFFLINE_BASE_URL)) {
            view.evaluateJavascript(pageScript, null);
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
