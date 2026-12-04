package com.zoikobroadband.app;

import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.view.View;
import android.webkit.CookieManager;
import android.webkit.WebView;
import androidx.activity.OnBackPressedCallback;
import androidx.webkit.WebViewCompat;
import androidx.webkit.WebViewFeature;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.Logger;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.Collections;

/**
 * The app opens on its own screens (www/app, served at https://zoikobroadband.com/__app/ by
 * ShellWebViewClient), which link into the live website, and adds:
 *  - a branded offline page instead of Chromium's error page (ShellWebViewClient);
 *  - a back button that walks the site's history, then sends the app to the background (guide 7.8);
 *  - App Links: https://zoikobroadband.com/... links open that page in the app (guide 7.6);
 *  - cookies and storage flushed to disk when the app is paused, so a sign-in survives the app being killed (guide 6.4);
 *  - native Google sign-in: the site's Google button is routed to GoogleSignInPlugin (guide 7.7);
 *  - fingerprint / face sign-in for the app's sign-in screen (BiometricPlugin).
 */
public class MainActivity extends BridgeActivity {

    private static final String SITE_ORIGIN = "https://zoikobroadband.com";
    private static final String GOOGLE_SHIM_ASSET = "google-signin-shim.js";

    private ShellWebViewClient shellClient;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(GoogleSignInPlugin.class); // plugins must be registered before super.onCreate
        registerPlugin(BiometricPlugin.class);
        super.onCreate(savedInstanceState);
        String googleShim = readAsset(GOOGLE_SHIM_ASSET);
        injectGoogleSignInShim(googleShim);

        // The first page starts loading inside super.onCreate, possibly before the document-start
        // script is registered, so ShellWebViewClient also runs the shim when a Zoiko page finishes loading.
        shellClient = new ShellWebViewClient(bridge, googleShim, SITE_ORIGIN);
        bridge.setWebViewClient(shellClient);

        // App-like scrolling: no scroll bars or edge glow.
        WebView wv = bridge.getWebView();
        wv.setVerticalScrollBarEnabled(false);
        wv.setHorizontalScrollBarEnabled(false);
        wv.setOverScrollMode(View.OVER_SCROLL_NEVER);

        // Capacitor started loading server.url inside super.onCreate, before ShellWebViewClient
        // could serve the app's screens, so load the start page (or the App Link) again now.
        if (!openAppLink(getIntent())) {
            bridge.getWebView().loadUrl(ShellWebViewClient.APP_START);
        }

        // Registered after Capacitor's own callbacks, so it takes priority.
        // The App plugin's handler is switched off in capacitor.config.json (disableBackButtonHandler)
        // because with no web history it does nothing, which traps the user on the first page.
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                WebView webView = bridge.getWebView();
                if (webView != null && isAppRootScreen(webView.getUrl())) {
                    moveTaskToBack(true); // Home, Broadband, Bills, Support, Account and Welcome are top level
                } else if (webView != null && shellClient.isOfflineShown()) {
                    // History is [..., previous page, failed page, offline page]. Going back one step
                    // would reload the failed page and show offline again, so skip over it.
                    if (webView.canGoBackOrForward(-2)) {
                        webView.goBackOrForward(-2);
                    } else {
                        moveTaskToBack(true);
                    }
                } else if (webView != null && webView.canGoBack()) {
                    webView.goBack();
                } else {
                    moveTaskToBack(true); // like other apps: background, don't kill
                }
            }
        });
    }

    @Override
    protected void onNewIntent(Intent intent) {
        // Capacitor also calls this on cold start (BridgeActivity.load), after the start page begins loading.
        super.onNewIntent(intent);
        openAppLink(intent);
    }

    @Override
    public void onPause() {
        super.onPause();
        CookieManager.getInstance().flush();
    }

    /**
     * Runs google-signin-shim.js at the start of every https://zoikobroadband.com page, before the
     * site's own scripts, so its Google button uses the native sign-in. Limited to that one origin.
     */
    private void injectGoogleSignInShim(String script) {
        WebView webView = bridge.getWebView();
        if (script == null || webView == null) {
            return;
        }
        if (!WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT)) {
            Logger.warn("ZoikoShell", "WebView has no document-start scripts; the shim runs on page load instead");
            return;
        }
        try {
            WebViewCompat.addDocumentStartJavaScript(webView, script, Collections.singleton(SITE_ORIGIN));
        } catch (Exception e) {
            Logger.error("ZoikoShell", "Could not register the Google sign-in shim", e);
        }
    }

    private String readAsset(String name) {
        try (InputStream in = getAssets().open(name)) {
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] buf = new byte[8192];
            int n;
            while ((n = in.read(buf)) != -1) {
                out.write(buf, 0, n);
            }
            return out.toString(StandardCharsets.UTF_8.name());
        } catch (Exception e) {
            Logger.error("ZoikoShell", "Missing asset " + name, e);
            return null;
        }
    }

    private static boolean isAppRootScreen(String url) {
        if (url == null || !url.startsWith(ShellWebViewClient.APP_START)) {
            return false;
        }
        int hash = url.indexOf('#');
        String route = hash < 0 ? "" : url.substring(hash + 1).split("\\?")[0];
        return route.isEmpty() || route.equals("/home") || route.equals("/broadband") || route.equals("/bills")
            || route.equals("/support") || route.equals("/account") || route.equals("/welcome");
    }

    /** Loads an allowed link (see AppLinks) in the WebView. Any other URL is ignored. Returns true if loaded. */
    private boolean openAppLink(Intent intent) {
        if (intent == null || !Intent.ACTION_VIEW.equals(intent.getAction()) || bridge == null) {
            return false;
        }
        Uri uri = intent.getData();
        if (!AppLinks.isAllowed(uri)) {
            return false;
        }
        WebView webView = bridge.getWebView();
        if (webView == null) {
            return false;
        }
        if (ShellWebViewClient.isWebsiteLogin(uri)) {
            webView.loadUrl(ShellWebViewClient.APP_START + "#/signin");
        } else {
            webView.loadUrl(uri.toString());
        }
        return true;
    }
}
