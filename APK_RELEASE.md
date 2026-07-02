# Android APK Release Guide

This repository includes a native Android wrapper that loads the deployed SipDash web app in a locked-down `WebView` and can be built into a signed release APK without editing tracked files.

## Prerequisites

- Java 17
- Android SDK with build-tools installed
- Network access to `services.gradle.org` and `dl.google.com` for the initial Gradle/Android plugin download
- A deployed SipDash production URL from Base44
- A release keystore

## Required environment variables

```bash
export SIPDASH_WEB_URL="https://your-published-sipdash-url"
export ANDROID_KEY_ALIAS="sipdash"
export ANDROID_KEY_PASSWORD="..."
export ANDROID_KEYSTORE_PASSWORD="..."

# Choose one keystore input method:
export SIPDASH_RELEASE_KEYSTORE_PATH="/absolute/path/to/sipdash-release.keystore"
# or
export ANDROID_KEYSTORE_BASE64="$(base64 -w0 /absolute/path/to/sipdash-release.keystore)"
```

## Create a keystore

If you do not already have a release keystore, generate one locally and store it outside the repository:

```bash
keytool -genkeypair \
  -v \
  -keystore /absolute/path/to/sipdash-release.keystore \
  -alias sipdash \
  -keyalg RSA \
  -keysize 2048 \
  -validity 10000
```

## Build a signed release APK

```bash
cd /home/runner/work/sipdash/sipdash
chmod +x scripts/build-android-release.sh scripts/verify-android-apk.sh
./scripts/build-android-release.sh
```

The release APK is generated at:

```bash
/home/runner/work/sipdash/sipdash/android/app/build/outputs/apk/release/app-release.apk
```

## Verify the signed APK

```bash
./scripts/verify-android-apk.sh android/app/build/outputs/apk/release/app-release.apk
```

This verifies the APK signature with `apksigner` and prints the package metadata with `aapt`.

## Install on a device

```bash
adb install -r android/app/build/outputs/apk/release/app-release.apk
```

## Smoke test checklist

After installing on a physical device:

1. Launch SipDash.
2. Confirm the home screen loads from the configured production URL.
3. Log in and verify the account/home experience loads successfully.
4. Browse a store and open a product list.
5. Add an item to cart and enter checkout.

## CI setup

The workflow at `.github/workflows/android-apk-release.yml` builds the same signed APK in GitHub Actions. Configure these repository secrets:

- `SIPDASH_WEB_URL`
- `ANDROID_KEYSTORE_BASE64`
- `ANDROID_KEYSTORE_PASSWORD`
- `ANDROID_KEY_ALIAS`
- `ANDROID_KEY_PASSWORD`

Trigger the workflow manually or by pushing changes to `main`.

## Troubleshooting

- `Missing Android release configuration`: one or more required environment variables were not set.
- `Could not GET https://dl.google.com/...`: the machine running the build cannot reach the Android Google Maven repository yet.
- `apksigner` not found: ensure `ANDROID_SDK_ROOT` or `ANDROID_HOME` points to an SDK with build-tools installed.
- APK opens the wrong environment: confirm `SIPDASH_WEB_URL` points to the production Base44 deployment URL.
