# Release guide

The signed APK is built locally with the Android SDK, without an Expo account.

1. Install JDK 17 and the Android command-line tools with platform 37, build-tools 37.0.0, NDK 27.1.12297006 and CMake 3.22.1.
2. Make a clean copy of `mobile/` (for example `git archive HEAD mobile | tar -x`), then `npm ci` and `npx expo prebuild --platform android`.
3. Create a keystore once: `keytool -genkeypair -keystore taskflow-release.keystore -alias taskflow -keyalg RSA -keysize 2048 -validity 10000`. Keep it and its password somewhere safe and **outside the repository**: updates to an installed app must be signed with the same key.
4. In `android/app/build.gradle` add a `release` signing config that reads the keystore path and password from environment variables, and use it for the `release` build type.
5. Build: `cd android && ./gradlew assembleRelease -PreactNativeArchitectures=arm64-v8a,x86_64` (the first build takes 20 to 30 minutes).
6. Check: `apksigner verify --print-certs app-release.apk`, install on an emulator or phone and walk through the app.

The generated `android/` folder is not committed. `app.json` enables cleartext HTTP (`expo-build-properties`) so server mode can reach a local API; this is also why Expo Go testing does not reveal that setting.

## Publish

Bump `version` and `android.versionCode` in `app.json`, add a section to the case study or changelog, then tag and create a GitHub Release with the APK and its SHA-256.
