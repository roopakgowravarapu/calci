# ProGuard / R8 Rules for SumNote Capacitor Android Application

# Keep Capacitor Plugin infrastructure and methods
-keep public class * extends com.getcapacitor.Plugin { *; }
-keep public class com.getcapacitor.** { *; }
-keepattributes *Annotation*
-keepattributes JavascriptInterface

# Keep custom native plugins and main activity
-keep class com.sumnote.app.** { *; }
-keepclassmembers class com.sumnote.app.** {
    public *;
}

# Keep all Capacitor plugin methods invoked via reflection from JavaScript
-keepclassmembers class * {
    @com.getcapacitor.PluginMethod public *;
    @android.webkit.JavascriptInterface <methods>;
}

# Keep AndroidX core splashscreen & compat
-keep class androidx.core.splashscreen.** { *; }
-dontwarn androidx.core.splashscreen.**

# Optimize line numbers for smaller bytecode
-renamesourcefileattribute SourceFile
-keepattributes SourceFile,LineNumberTable
