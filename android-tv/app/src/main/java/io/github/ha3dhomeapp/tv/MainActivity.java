package io.github.ha3dhomeapp.tv;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.SharedPreferences;
import android.net.http.SslError;
import android.net.Uri;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.KeyEvent;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.SslErrorHandler;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.EditText;
import android.widget.TextView;

/** One full screen browser that only opens the panel. It keeps the address; the login belongs to the page. */
public class MainActivity extends Activity {
    private static final String ADDRESS = "address";
    private static final int[] SCREENS = {R.id.browser, R.id.loading, R.id.setup, R.id.error};

    private static final long PATIENCE = 30_000; // milliseconds to wait for the panel
    // What is on screen: the panel in TV mode, the panel without it, a page this browser is too old for, or something else, such as a login.
    private static final String KIND = "window.HOME3D ? (HOME3D.tv ? 'tv' : 'lost') : document.getElementById('app') && document.getElementById('nav') ? 'old' : 'login'";

    private final Handler clock = new Handler(Looper.getMainLooper());
    private WebView web;
    private final Runnable tooSlow = () -> { web.stopLoading(); showError(getString(R.string.no_connection)); };
    private String panel;           // address in use, null until there is one
    private boolean failed;         // the page being opened has failed
    private boolean onPanel;        // the page on screen is the panel in TV mode, not a login page
    private boolean reopened;       // the panel came back without TV mode and was opened again
    private boolean longBack;

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        setContentView(R.layout.main);
        findViewById(R.id.open).setOnClickListener(v -> save());
        ((EditText) findViewById(R.id.address)).setOnEditorActionListener((v, action, event) -> { save(); return true; });
        findViewById(R.id.retry).setOnClickListener(v -> { reopened = false; load(); });
        findViewById(R.id.change).setOnClickListener(v -> askAddress());
        panel = settings().getString(ADDRESS, null);
        if (panel == null) askAddress(); else load();
    }

    private SharedPreferences settings() { return getSharedPreferences("panel", MODE_PRIVATE); }

    private void show(int screen) { for (int id : SCREENS) findViewById(id).setVisibility(id == screen ? View.VISIBLE : View.GONE); }

    void askAddress() {
        clock.removeCallbacks(tooSlow);
        if (web != null) web.stopLoading();
        onPanel = false;
        EditText box = findViewById(R.id.address);
        box.setText(panel == null ? "https://" : panel);
        box.setSelection(box.length());
        findViewById(R.id.problem).setVisibility(View.GONE);
        show(R.id.setup);
        box.requestFocus();
    }

    private void save() {
        String text = ((EditText) findViewById(R.id.address)).getText().toString();
        try { panel = PanelAddress.normalize(text); }
        catch (IllegalArgumentException e) { findViewById(R.id.problem).setVisibility(View.VISIBLE); return; }
        settings().edit().putString(ADDRESS, panel).apply();
        reopened = false;
        load();
    }

    private void load() {
        if (web == null) web = browser();
        failed = false; onPanel = false;
        show(R.id.loading);
        clock.removeCallbacks(tooSlow);
        clock.postDelayed(tooSlow, PATIENCE);
        web.loadUrl(panel);
    }

    private boolean asking() { return findViewById(R.id.setup).getVisibility() == View.VISIBLE; }

    void showError(String message) {
        clock.removeCallbacks(tooSlow);
        if (asking()) return; // never interrupt someone who is writing the address
        failed = true; onPanel = false;
        ((TextView) findViewById(R.id.message)).setText(message);
        show(R.id.error);
        findViewById(R.id.retry).requestFocus();
    }

    void pageFinished() {
        if (failed || asking()) return;
        web.evaluateJavascript(KIND, kind -> pageKind(kind == null ? "" : kind.replace("\"", "")));
    }

    /** The panel is only shown in TV mode: without it, buttons such as the garage would act without asking first. */
    void pageKind(String kind) {
        if (failed || asking() || web == null) return;
        onPanel = kind.equals("tv");
        if (kind.equals("lost") && !reopened) { reopened = true; load(); return; } // a login may drop tv=1 on the way back
        if (kind.equals("lost")) { showError(getString(R.string.no_tv_mode)); return; }
        if (kind.equals("old")) { showError(getString(R.string.old_browser)); return; }
        if (onPanel) reopened = false;
        clock.removeCallbacks(tooSlow);
        show(R.id.browser);
        web.requestFocus();
    }

    /** Stops the page from leaving the panel's own site, and says so. */
    boolean refuse(String url) {
        if (!blocks(url)) return false;
        String host = Uri.parse(url).getHost();
        showError(getString(R.string.elsewhere, host == null ? url : host));
        return true;
    }

    boolean blocks(String url) { return !PanelAddress.sameSite(panel, url); }

    @SuppressLint("SetJavaScriptEnabled") // the panel is a page the owner chose, and no Java object is exposed to it
    private WebView browser() {
        WebView w = new WebView(this);
        w.setId(R.id.web);
        w.setBackgroundColor(getColor(R.color.bg));
        WebSettings s = w.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true); // the page keeps its login there
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setTextZoom(100);
        w.setWebViewClient(new Client());
        ((ViewGroup) findViewById(R.id.browser)).addView(w, new ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        return w;
    }

    private void dropBrowser() {
        if (web == null) return;
        ((ViewGroup) findViewById(R.id.browser)).removeView(web);
        web.destroy();
        web = null;
    }

    private class Client extends WebViewClient {
        @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) { return r.isForMainFrame() && refuse(r.getUrl().toString()); }
        @Override public void onPageFinished(WebView v, String url) { pageFinished(); }
        @Override public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) { if (r.isForMainFrame()) showError(getString(R.string.no_connection)); }
        @Override public void onReceivedHttpError(WebView v, WebResourceRequest r, WebResourceResponse a) { if (r.isForMainFrame()) showError(getString(R.string.server_error, a.getStatusCode())); }
        @Override public void onReceivedSslError(WebView v, SslErrorHandler h, SslError e) { h.cancel(); if (!blocks(e.getUrl())) showError(getString(R.string.not_secure)); }
        @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) { dropBrowser(); showError(getString(R.string.crashed)); return true; }
    }

    // ---------- remote control ----------

    /** On the panel, OK is sent as Enter. On a login page it stays OK, which is what opens the TV's keyboard. */
    KeyEvent translate(KeyEvent e, boolean panelOnScreen) {
        if (!panelOnScreen || e.getKeyCode() != KeyEvent.KEYCODE_DPAD_CENTER) return e;
        return new KeyEvent(e.getDownTime(), e.getEventTime(), e.getAction(), KeyEvent.KEYCODE_ENTER, e.getRepeatCount());
    }

    @Override public boolean dispatchKeyEvent(KeyEvent e) {
        return super.dispatchKeyEvent(translate(e, onPanel && findViewById(R.id.browser).isShown()));
    }

    @Override public boolean onKeyDown(int code, KeyEvent e) {
        if (code != KeyEvent.KEYCODE_BACK) return super.onKeyDown(code, e);
        if (e.getRepeatCount() == 0) { longBack = false; e.startTracking(); }
        return true;
    }

    @Override public boolean onKeyLongPress(int code, KeyEvent e) {
        if (code != KeyEvent.KEYCODE_BACK) return super.onKeyLongPress(code, e);
        longBack = true;
        askAddress();
        return true;
    }

    @Override public boolean onKeyUp(int code, KeyEvent e) {
        if (code != KeyEvent.KEYCODE_BACK) return super.onKeyUp(code, e);
        if (!longBack && e.isTracking() && !e.isCanceled()) back();
        return true;
    }

    /** Back closes a question, then goes to the first page, then leaves the app. */
    void back() {
        if (findViewById(R.id.setup).isShown() && panel != null) { load(); return; }
        if (!findViewById(R.id.browser).isShown()) { finish(); return; }
        web.evaluateJavascript("!!(window.HOME3D && HOME3D.back && HOME3D.back())", done -> { if (!"true".equals(done)) finish(); });
    }

    @Override protected void onPause() { if (web != null) web.onPause(); super.onPause(); }
    @Override protected void onResume() { super.onResume(); if (web != null) web.onResume(); }
    @Override protected void onDestroy() { clock.removeCallbacks(tooSlow); dropBrowser(); super.onDestroy(); }
}
