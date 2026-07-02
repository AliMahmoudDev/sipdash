# 📦 SipDash — Android APK Release Guide

This guide covers everything needed to build, sign, and distribute the SipDash
Android APK — both locally and via the GitHub Actions CI pipeline.

---

## Architecture

SipDash uses **Capacitor** to wrap the React web app inside a native Android
WebView. The app is hosted on Base44 Cloud; the APK loads the live deployed
URL configured in `capacitor.config.json`. This means:

- No need to rebuild the web app for every APK release.
- The APK automatically reflects any web-only deployments.
- Native capabilities (push notifications, status bar, haptics) are provided
  by Capacitor plugins.

---

## Prerequisites

| Tool | Version | Notes |
|---|---|---|
| Node.js | 20+ | `node --version` |
| npm | 10+ | `npm --version` |
| Java / JDK | 17 | `java --version` |
| Android SDK | API 34 | Set `ANDROID_HOME` |
| Gradle | via wrapper | Bundled in `android/gradlew` |

Install Android Studio or the standalone SDK tools from
[developer.android.com/studio](https://developer.android.com/studio).

---

## 1. One-time keystore setup

**Do this once per release identity.** Store the keystore securely (password
manager, secret vault). **Never commit `.keystore` / `.jks` files to the repo.**

```bash
keytool -genkey -v \
  -keystore sipdash-release.keystore \
  -alias sipdash-key \
  -keyalg RSA \
  -keysize 2048 \
  -validity 10000 \
  -storepass <store-password> \
  -keypass  <key-password> \
  -dname    "CN=SipDash, OU=Mobile, O=SipDash Inc, L=San Francisco, ST=CA, C=US"
```

> **Important:** Keep the same keystore for every future update. Changing the
> keystore requires users to uninstall and re-install the app.

---

## 2. Local release build

Set environment variables (never paste them directly into scripts or shell
history):

```bash
export KEYSTORE_PATH="$(pwd)/sipdash-release.keystore"
export KEYSTORE_PASSWORD="<store-password>"
export KEY_ALIAS="sipdash-key"
export KEY_PASSWORD="<key-password>"
```

Run the build script:

```bash
bash scripts/build-release-apk.sh
```

The signed APK is written to `apk-output/sipdash-release-<timestamp>.apk`.

### Manual steps (without the script)

```bash
# 1. Install dependencies
npm install

# 2. Prepare a minimal dist/ directory (required by cap sync)
mkdir -p dist
echo '<html><body>Loading…</body></html>' > dist/index.html

# 3. Sync Capacitor
npx cap sync android

# 4. Build APK
cd android
chmod +x gradlew
./gradlew assembleRelease \
  -PKEYSTORE_PATH="$KEYSTORE_PATH" \
  -PKEYSTORE_PASSWORD="$KEYSTORE_PASSWORD" \
  -PKEY_ALIAS="$KEY_ALIAS" \
  -PKEY_PASSWORD="$KEY_PASSWORD"

# 5. Find the APK
ls app/build/outputs/apk/release/app-release.apk
```

---

## 3. CI/CD — GitHub Actions

The workflow at `.github/workflows/android-release.yml` runs automatically:

- On every push to `main`
- On every version tag (`v*`)
- Manually via **Actions → Android Release APK → Run workflow**

### Required secrets

Go to **Repository → Settings → Secrets and variables → Actions** and add:

| Secret | Description |
|---|---|
| `KEYSTORE_BASE64` | `base64 -i sipdash-release.keystore` (macOS) or `base64 sipdash-release.keystore` (Linux) |
| `KEYSTORE_PASSWORD` | Store password used during `keytool -genkey` |
| `KEY_ALIAS` | Key alias (default: `sipdash-key`) |
| `KEY_PASSWORD` | Key password used during `keytool -genkey` |

Encode your keystore to Base64:

```bash
# macOS
base64 -i sipdash-release.keystore | pbcopy   # copies to clipboard

# Linux
base64 sipdash-release.keystore
```

Paste the output as the value of `KEYSTORE_BASE64`.

### Downloading the APK artifact

1. Go to **Actions → Android Release APK**.
2. Click the latest successful run.
3. Under **Artifacts**, download `sipdash-<version>.apk`.

---

## 4. Updating the app URL

The live app URL is set in `capacitor.config.json`:

```json
{
  "server": {
    "url": "https://sipdash.base44.app"
  }
}
```

Update this value if the Base44 deployment URL changes, then rebuild and
redistribute the APK (users do not need to reinstall — the new URL takes effect
after updating the APK).

---

## 5. Installing on a device

### Enable sideloading

1. **Settings → About Phone → Build number** (tap 7× to enable Developer Mode).
2. **Settings → Developer Options → Install unknown apps** → allow your file
   manager or browser.

### Install via ADB (recommended for QA)

```bash
adb install -r apk-output/sipdash-release-<timestamp>.apk
```

### Install from file

Transfer the APK to the device (USB, Google Drive, email attachment) and tap
to install.

---

## 6. Smoke test checklist

After installing the release APK on a physical device, verify:

- [ ] App launches without crashing
- [ ] Home screen loads store listings
- [ ] Age verification gate appears on first open
- [ ] Product browsing and search work
- [ ] Add to cart and checkout entry work
- [ ] Order tracking screen loads
- [ ] SipBot AI chat responds
- [ ] Rewards / account pages load

---

## 7. Verifying the APK signature

```bash
# Requires Android SDK build-tools
apksigner verify --verbose apk-output/sipdash-release-<timestamp>.apk

# Show certificate info
keytool -printcert -jarfile apk-output/sipdash-release-<timestamp>.apk
```

---

## 8. Troubleshooting

| Issue | Fix |
|---|---|
| `KEYSTORE_PATH env var is required` | Export all four signing env vars before running the script |
| `Keystore file not found` | Double-check the path; the file must exist before the build |
| `cap sync` fails | Run `npm install` first to install Capacitor CLI |
| Gradle download times out | Check internet connectivity; retry with `./gradlew assembleRelease --no-daemon` |
| App shows blank screen | Verify the `server.url` in `capacitor.config.json` is correct and reachable |
| `INSTALL_FAILED_UPDATE_INCOMPATIBLE` | Uninstall the existing app and reinstall, or use `adb install -r` |
| Build fails with Java version error | Ensure `JAVA_HOME` points to JDK 17 |

---

## 9. Release versioning

Update `versionCode` and `versionName` in `android/app/build.gradle` before
each public release:

```groovy
defaultConfig {
    versionCode 2          // increment by 1 for every Play Store update
    versionName "1.1.0"    // semver string shown to users
}
```

Then tag the release:

```bash
git tag v1.1.0
git push origin v1.1.0
```

The CI workflow picks up the tag and attaches the APK to the GitHub Release.
