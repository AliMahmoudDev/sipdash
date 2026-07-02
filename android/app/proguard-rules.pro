# ProGuard rules for SipDash Android release build.
# Capacitor and its plugins handle their own keep rules.

# Keep Capacitor bridge classes
-keep class com.getcapacitor.** { *; }
-keep class com.sipdash.app.** { *; }

# Keep JavaScript interface annotations
-keepattributes JavascriptInterface
-keepattributes *Annotation*

# Preserve line numbers for crash reporting
-keepattributes SourceFile,LineNumberTable
-renamesourcefileattribute SourceFile

# WebView JavaScript
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}
