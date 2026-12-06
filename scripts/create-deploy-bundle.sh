#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
STANDALONE="${ROOT}/.next/standalone"
BUNDLE="${ROOT}/fleet-dashboard-release.tar.gz"

"${ROOT}/scripts/package-standalone.sh"

rm -f "${BUNDLE}"
tar -C "${STANDALONE}" -czf "${BUNDLE}" .

echo "Deploy bundle written to ${BUNDLE}"