package com.belgindo.penghitungkayu;

import android.app.Activity;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.os.Bundle;
import android.view.View;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

/** Membungkus halaman lokal (assets/index.html) dalam WebView. Tanpa internet. */
public class MainActivity extends Activity {

    private WebView web;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        web = new WebView(this);
        setContentView(web);

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(true);
        s.setAllowFileAccessFromFileURLs(false);
        s.setAllowUniversalAccessFromFileURLs(false);
        s.setTextZoom(100);                       // abaikan pembesaran font sistem agar tata letak tetap rapi
        s.setSupportZoom(false);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);

        web.addJavascriptInterface(new Jembatan(), "Android");
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                // Tidak membuka halaman luar; semua isi ada di dalam aplikasi.
                return !request.getUrl().toString().startsWith("file:///android_asset/");
            }
        });

        web.loadUrl("file:///android_asset/index.html");
    }

    /** Fungsi native yang dipanggil dari JavaScript (window.Android). */
    private class Jembatan {
        @JavascriptInterface
        public void copy(String teks) {
            ClipboardManager cm = (ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE);
            if (cm != null) cm.setPrimaryClip(ClipData.newPlainText("Hasil", teks));
        }

        @JavascriptInterface
        public void toast(final String pesan) {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    Toast.makeText(MainActivity.this, pesan, Toast.LENGTH_SHORT).show();
                }
            });
        }
    }
}
