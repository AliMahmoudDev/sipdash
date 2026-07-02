package com.sipdash.app

import android.annotation.SuppressLint
import android.content.ActivityNotFoundException
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.webkit.CookieManager
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.OnBackPressedCallback
import androidx.appcompat.app.AppCompatActivity

class MainActivity : AppCompatActivity() {
    private lateinit var webView: WebView
    private val startUrl = BuildConfig.SIPDASH_WEB_URL
    private val allowedHost = Uri.parse(startUrl).host

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_main)

        webView = findViewById(R.id.web_view)
        configureWebView()

        if (savedInstanceState == null) {
            webView.loadUrl(startUrl)
        } else {
            webView.restoreState(savedInstanceState)
        }

        onBackPressedDispatcher.addCallback(
            this,
            object : OnBackPressedCallback(true) {
                override fun handleOnBackPressed() {
                    if (webView.canGoBack()) {
                        webView.goBack()
                    } else {
                        finish()
                    }
                }
            },
        )
    }

    private fun configureWebView() {
        CookieManager.getInstance().setAcceptCookie(true)
        CookieManager.getInstance().setAcceptThirdPartyCookies(webView, true)

        webView.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            databaseEnabled = true
            allowFileAccess = false
            allowContentAccess = false
            builtInZoomControls = false
            displayZoomControls = false
            cacheMode = WebSettings.LOAD_DEFAULT
            mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
            userAgentString = "$userAgentString SipDashAndroid/1.0"
        }

        webView.webChromeClient = WebChromeClient()
        webView.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(
                view: WebView?,
                request: WebResourceRequest?,
            ): Boolean {
                val requestedUrl = request?.url ?: return false
                return shouldOpenExternally(requestedUrl)
            }
        }
    }

    private fun shouldOpenExternally(uri: Uri): Boolean {
        val scheme = uri.scheme.orEmpty()
        val host = uri.host

        if (scheme in EXTERNAL_SCHEMES) {
            return launchExternalIntent(uri)
        }

        if (scheme == "http" || scheme == "https") {
            return if (allowedHost != null && isAllowedHost(host)) {
                false
            } else {
                launchExternalIntent(uri)
            }
        }

        return launchExternalIntent(uri)
    }

    private fun isAllowedHost(host: String?): Boolean {
        if (host.isNullOrBlank() || allowedHost.isNullOrBlank()) {
            return false
        }

        return host == allowedHost || host.endsWith(".$allowedHost")
    }

    private fun launchExternalIntent(uri: Uri): Boolean {
        return try {
            startActivity(Intent(Intent.ACTION_VIEW, uri))
            true
        } catch (_: ActivityNotFoundException) {
            false
        }
    }

    override fun onSaveInstanceState(outState: Bundle) {
        webView.saveState(outState)
        super.onSaveInstanceState(outState)
    }

    override fun onDestroy() {
        webView.destroy()
        super.onDestroy()
    }

    companion object {
        private val EXTERNAL_SCHEMES = setOf(
            "mailto",
            "tel",
            "sms",
            "geo",
            "market",
            "intent",
        )
    }
}
