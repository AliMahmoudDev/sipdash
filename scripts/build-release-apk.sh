#!/usr/bin/env bash
# build-release-apk.sh — Build and sign a SipDash release APK.
#
# Usage:
#   bash scripts/build-release-apk.sh
#
# Required environment variables:
#   KEYSTORE_PATH      — absolute path to the .keystore / .jks file
#   KEYSTORE_PASSWORD  — keystore store password
#   KEY_ALIAS          — key alias inside the keystore (default: sipdash-key)
#   KEY_PASSWORD       — key password
#
# Optional:
#   SKIP_WEB_BUILD=1   — skip the Vite web build (e.g. if dist/ already exists)
#
# See APK_RELEASE.md for full documentation.
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
ANDROID_DIR="${REPO_ROOT}/android"
DIST_DIR="${REPO_ROOT}/dist"
OUTPUT_DIR="${REPO_ROOT}/apk-output"
GRADLEW="${ANDROID_DIR}/gradlew"

# ── Validate signing env vars ─────────────────────────────────────────────────
: "${KEYSTORE_PATH:?'KEYSTORE_PATH env var is required'}"
: "${KEYSTORE_PASSWORD:?'KEYSTORE_PASSWORD env var is required'}"
: "${KEY_PASSWORD:?'KEY_PASSWORD env var is required'}"
KEY_ALIAS="${KEY_ALIAS:-sipdash-key}"

if [[ ! -f "${KEYSTORE_PATH}" ]]; then
  echo "ERROR: Keystore file not found at: ${KEYSTORE_PATH}" >&2
  exit 1
fi

echo "==> SipDash Release APK Build"
echo "    Keystore : ${KEYSTORE_PATH}"
echo "    Alias    : ${KEY_ALIAS}"
echo ""

# ── Step 1: Install Node dependencies ────────────────────────────────────────
cd "${REPO_ROOT}"
if [[ ! -d "node_modules/@capacitor/cli" ]]; then
  echo "==> Installing npm dependencies..."
  npm install
fi

# ── Step 2: Build web assets (optional) ──────────────────────────────────────
if [[ "${SKIP_WEB_BUILD:-0}" != "1" ]]; then
  echo "==> Building web assets..."
  # The capacitor.config.json server.url means the APK loads the live app.
  # A minimal dist/ directory is still required by Capacitor for cap sync.
  mkdir -p "${DIST_DIR}"
  if [[ ! -f "${DIST_DIR}/index.html" ]]; then
    cat > "${DIST_DIR}/index.html" <<'HTML'
<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>SipDash</title>
</head>
<body>
  <p>Loading SipDash...</p>
</body>
</html>
HTML
  fi
fi

# ── Step 3: Sync Capacitor assets into the Android project ───────────────────
echo "==> Running cap sync android..."
npx cap sync android

# ── Step 4: Make gradlew executable ──────────────────────────────────────────
if [[ ! -x "${GRADLEW}" ]]; then
  chmod +x "${GRADLEW}"
fi

# ── Step 5: Build release APK ────────────────────────────────────────────────
echo "==> Building release APK..."
cd "${ANDROID_DIR}"
./gradlew assembleRelease \
  -PKEYSTORE_PATH="${KEYSTORE_PATH}" \
  -PKEYSTORE_PASSWORD="${KEYSTORE_PASSWORD}" \
  -PKEY_ALIAS="${KEY_ALIAS}" \
  -PKEY_PASSWORD="${KEY_PASSWORD}" \
  --no-daemon

# ── Step 6: Copy APK to output directory ─────────────────────────────────────
mkdir -p "${OUTPUT_DIR}"
APK_SOURCE="${ANDROID_DIR}/app/build/outputs/apk/release/app-release.apk"

if [[ -f "${APK_SOURCE}" ]]; then
  TIMESTAMP=$(date +%Y%m%d-%H%M%S)
  DEST="${OUTPUT_DIR}/sipdash-release-${TIMESTAMP}.apk"
  cp "${APK_SOURCE}" "${DEST}"
  echo ""
  echo "✅ Release APK ready: ${DEST}"
  echo "   Size: $(du -sh "${DEST}" | cut -f1)"
else
  echo "ERROR: Expected APK not found at ${APK_SOURCE}" >&2
  exit 1
fi
