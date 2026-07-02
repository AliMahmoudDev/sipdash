#!/usr/bin/env bash
set -euo pipefail

APK_PATH="${1:-}"

if [[ -z "${APK_PATH}" ]]; then
  echo "usage: $0 <apk-path>" >&2
  exit 1
fi

if [[ ! -f "${APK_PATH}" ]]; then
  echo "error: APK not found at ${APK_PATH}" >&2
  exit 1
fi

ANDROID_SDK_DIR="${ANDROID_SDK_ROOT:-${ANDROID_HOME:-}}"
if [[ -z "${ANDROID_SDK_DIR}" ]]; then
  echo "error: ANDROID_SDK_ROOT or ANDROID_HOME must be set" >&2
  exit 1
fi

BUILD_TOOLS_DIR="$(find "${ANDROID_SDK_DIR}/build-tools" -mindepth 1 -maxdepth 1 -type d | sort -V | tail -1)"

if [[ -z "${BUILD_TOOLS_DIR}" ]]; then
  echo "error: unable to locate Android build-tools under ${ANDROID_SDK_DIR}" >&2
  exit 1
fi

"${BUILD_TOOLS_DIR}/apksigner" verify --verbose --print-certs "${APK_PATH}"
"${BUILD_TOOLS_DIR}/aapt" dump badging "${APK_PATH}" | head -20
