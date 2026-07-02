#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "${SCRIPT_DIR}/.." && pwd)"
ANDROID_DIR="${REPO_ROOT}/android"

require_var() {
  local name="$1"
  if [[ -z "${!name:-}" ]]; then
    echo "error: ${name} is required" >&2
    exit 1
  fi
}

require_var SIPDASH_WEB_URL
require_var ANDROID_KEYSTORE_PASSWORD
require_var ANDROID_KEY_ALIAS
require_var ANDROID_KEY_PASSWORD

cleanup() {
  if [[ -n "${TMP_KEYSTORE_DIR:-}" && -d "${TMP_KEYSTORE_DIR}" ]]; then
    rm -rf "${TMP_KEYSTORE_DIR}"
  fi
}
trap cleanup EXIT

if [[ -n "${SIPDASH_RELEASE_KEYSTORE_PATH:-}" ]]; then
  if [[ ! -f "${SIPDASH_RELEASE_KEYSTORE_PATH}" ]]; then
    echo "error: SIPDASH_RELEASE_KEYSTORE_PATH does not point to a file" >&2
    exit 1
  fi
else
  require_var ANDROID_KEYSTORE_BASE64
  TMP_KEYSTORE_DIR="$(mktemp -d)"
  SIPDASH_RELEASE_KEYSTORE_PATH="${TMP_KEYSTORE_DIR}/release.keystore"
  printf '%s' "${ANDROID_KEYSTORE_BASE64}" | base64 --decode > "${SIPDASH_RELEASE_KEYSTORE_PATH}"
  export SIPDASH_RELEASE_KEYSTORE_PATH
fi

cd "${ANDROID_DIR}"
./gradlew --no-daemon clean assembleRelease
