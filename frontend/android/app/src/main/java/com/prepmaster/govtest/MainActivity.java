package com.prepmaster.govtest;

import android.content.Context;
import android.os.Bundle;
import android.print.PrintAttributes;
import android.print.PrintDocumentAdapter;
import android.print.PrintManager;
import android.view.View;
import android.webkit.JavascriptInterface;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import androidx.activity.OnBackPressedCallback;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    private WebView activePrintWebView;

    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        try {
            if (this.bridge != null && this.bridge.getWebView() != null) {
                WebView webView = this.bridge.getWebView();
                webView.setOverScrollMode(View.OVER_SCROLL_NEVER);
                webView.setHorizontalScrollBarEnabled(false);
                webView.setVerticalScrollBarEnabled(true);
                webView.setScrollContainer(true);

                WebSettings settings = webView.getSettings();
                settings.setSupportZoom(false);
                settings.setBuiltInZoomControls(false);
                settings.setDisplayZoomControls(false);
                settings.setTextZoom(100);

                // Native Android Print / Save as PDF bridge for OMR Sheets & Question Papers
                webView.addJavascriptInterface(new NativePrintBridge(), "ExamlynNativePrint");
            }
        } catch (Exception ignored) {
            // Keep app launch resilient even if WebView initializes lazily
        }

        // Smart native Android Back button handling: close open sheet/dialog first, then navigate back, else exit
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                WebView webView = (bridge != null) ? bridge.getWebView() : null;
                if (webView == null) {
                    setEnabled(false);
                    getOnBackPressedDispatcher().onBackPressed();
                    return;
                }

                webView.evaluateJavascript(
                    "(function(){var o=document.getElementById('examlyn-print-preview-overlay');if(o){o.remove();return 'closed_dialog';}var d=document.querySelector('[role=\"dialog\"]');if(d){window.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));return 'closed_dialog';}return 'no_dialog';})()",
                    result -> {
                        if (result != null && result.contains("closed_dialog")) {
                            return;
                        }
                        if (webView.canGoBack()) {
                            webView.goBack();
                        } else {
                            moveTaskToBack(true);
                        }
                    }
                );
            }
        });
    }

    private final class NativePrintBridge {
        @JavascriptInterface
        public void printHtml(final String html, final String docTitle) {
            runOnUiThread(() -> {
                try {
                    WebView printView = new WebView(MainActivity.this);
                    WebSettings ps = printView.getSettings();
                    ps.setJavaScriptEnabled(false);
                    ps.setAllowFileAccess(false);
                    ps.setAllowContentAccess(false);
                    printView.setWebViewClient(new WebViewClient() {
                        @Override
                        public void onPageFinished(WebView view, String url) {
                            try {
                                PrintManager printManager = (PrintManager) getSystemService(Context.PRINT_SERVICE);
                                if (printManager == null) return;
                                String jobName = (docTitle != null && !docTitle.trim().isEmpty())
                                    ? docTitle.trim()
                                    : "Examlyn-Document";
                                PrintDocumentAdapter adapter = view.createPrintDocumentAdapter(jobName);
                                PrintAttributes attrs = new PrintAttributes.Builder()
                                    .setMediaSize(PrintAttributes.MediaSize.ISO_A4)
                                    .setColorMode(PrintAttributes.COLOR_MODE_COLOR)
                                    .build();
                                printManager.print(jobName, adapter, attrs);
                            } catch (Exception ignored) {}
                            activePrintWebView = null;
                        }
                    });
                    activePrintWebView = printView;
                    printView.loadDataWithBaseURL("https://www.examlyn.in/", html, "text/html", "UTF-8", null);
                } catch (Exception ignored) {}
            });
        }
    }
}
