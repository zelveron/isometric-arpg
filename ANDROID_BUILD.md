# Android APK — v0.8.2

The installable personal-test APK is `../IsometricARPG-0.8.2.apk` in the MMO folder. `IsometricARPG.apk` in this project is also updated after a successful build. The previous project APK is retained under `dist/apk/IsometricARPG-previous.apk`.

## Installation and saves

1. Copy the APK to an Android phone and open it in the phone's file manager. Allow that app to install this APK if Android asks.
2. Launch Isometric ARPG. The game files are bundled, so gameplay does not require the hosted website or a first online download. Keep Android System WebView current.
3. Progress is stored in the app. Install future APKs over the existing app; avoid uninstalling if you want to keep its local save.
4. To move an existing browser/iPhone adventure: open Guide → Save backup & transfer → Export current adventure in the original game; transfer the JSON file, then import it in the Android app. Saves do not automatically sync between devices.
5. Android export uses the system document picker. It requests no broad filesystem access. Import supports the complete 60-adventurer roster.

This build requests sensor landscape, hides the system bars, keeps the screen awake during play and saves when the activity pauses. Browser service-worker caching is bypassed inside the packaged app, so an old browser cache cannot override the bundled release.

## Repeatable builds

- Node.js 22+, JDK 21, Android SDK with API 36 and the Android build tools.
- `npm ci` in the project root; `npm ci` in `mobile`.
- `npm run build:apk` from the project root, or double-click `build-apk.bat`.
- For explicit paths: `./build-apk.ps1 -JavaHome 'path/to/jdk21' -AndroidSdk 'path/to/sdk' -OutputDirectory 'output/folder'`.
- The initial local toolchain is under `.android-toolchain` and is ignored by Git. Gradle/SDK caches remain outside the source tree. Exact Capacitor versions are pinned in `mobile/package-lock.json`.

The script builds the web release, syncs all verified assets, compiles Android, verifies the APK signature and every web asset hash, and writes the versioned APK plus a SHA-256 checksum to the MMO folder. Android versionName/versionCode derive from the main package version. App identity is `com.arpg.isometric`, matching the original APK.

This is a debug-signed APK for direct installation/testing, not a Play Store publication. It uses the existing machine's Android debug signing key, matching the original APK certificate. Keep that key available for future compatible updates; it is not committed to the repository.

References: [Capacitor Android](https://capacitorjs.com/docs/android), [Capacitor configuration](https://capacitorjs.com/docs/config), [Android app signing](https://developer.android.com/studio/publish/app-signing).

Validation: the native Android project compiled successfully and APK signatures and bundled web asset hashes were verified. No Android device or emulator is available on this machine, so installation and native document-picker behavior still need a device check.
