# CUYAX ProGuard / R8 configuration
-keepattributes Signature,InnerClasses,EnclosingMethod
-keep class com.cuyax.app.CuyaxApplication { *; }
-keep class com.cuyax.app.core.download.DirectDownloadWorker { *; }
-keep class com.cuyax.app.core.download.DownloadCancelReceiver { *; }
-keep class com.cuyax.app.scraper.contract.** { *; }
-keep class com.cuyax.app.scraper.platform.tiktok.** { *; }
