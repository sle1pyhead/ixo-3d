package com.salado.dados;

import android.app.Activity;
import android.graphics.Color;
import android.os.Bundle;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.ByteArrayInputStream;
import java.io.IOException;

/** Muestra dados/index.html desde los assets. Funciona sin conexión y sin permisos. */
public class Main extends Activity {
    private static final String HOST = "dados.invalid";
    private WebView web;

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        web = new WebView(this);
        web.setBackgroundColor(0xffc62839);
        web.setOverScrollMode(WebView.OVER_SCROLL_NEVER);
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setDomStorageEnabled(true);
        web.getSettings().setTextZoom(100);
        web.addJavascriptInterface(new Bridge(), "Android");
        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
                String path = r.getUrl().getPath();
                if (HOST.equals(r.getUrl().getHost()) && path != null) {
                    try {
                        boolean html = path.endsWith(".html");
                        return new WebResourceResponse(html ? "text/html" : "font/woff2", html ? "utf-8" : null,
                                getAssets().open(path.substring(1)));
                    } catch (IOException e) { /* no existe: respuesta vacía */ }
                }
                return new WebResourceResponse("text/plain", "utf-8", new ByteArrayInputStream(new byte[0]));
            }
        });
        setContentView(web);
        web.loadUrl("https://" + HOST + "/dados/index.html");
    }

    @Override public void onBackPressed() {
        web.evaluateJavascript("!!(window.atras && atras())", new ValueCallback<String>() {
            @Override public void onReceiveValue(String used) { if (!"true".equals(used)) finish(); }
        });
    }

    @Override protected void onPause() { super.onPause(); web.onPause(); }
    @Override protected void onResume() { super.onResume(); web.onResume(); }
    @Override protected void onDestroy() { web.destroy(); super.onDestroy(); }

    private class Bridge {
        @JavascriptInterface public void color(final String c) {
            runOnUiThread(new Runnable() {
                @Override public void run() {
                    getWindow().setStatusBarColor(Color.parseColor(c));
                    getWindow().setNavigationBarColor(Color.parseColor(c));
                }
            });
        }
    }
}
