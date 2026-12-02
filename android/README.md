# ITADMS — Android Edition

Native Android Gradle project wrapping the optimized ITADMS web bundle in a responsive Android `WebView` with offline `localStorage` persistence and built-in 16-table 3NF In-Memory SQL engine.

## Features
- Bundled offline-ready UI inside `app/src/main/assets/www/` (works without Wi-Fi or MySQL!).
- Responsive mobile navigation drawer, touch-friendly cards, and lazy image loading.
- Hardware **Back** button navigates through app history cleanly.
- Automatic Android Emulator backend bridge (`http://10.0.2.2:5000`) when the Node/MySQL backend is running on your computer.

## How to Run or Build APK
1. Open **Android Studio** -> **Open** -> select this `android` folder.
2. Wait for Gradle Sync to finish (SDK 35, Java 17).
3. Click **Run ▶** to launch on an Android Emulator or USB-connected Android phone, OR go to **Build > Build Bundle(s) / APK(s) > Build APK(s)**.

## Updating Web Assets After Frontend Changes
- **Windows:** Run `./sync-android.ps1`
- **macOS / Linux:** Run `bash sync-android.sh`
