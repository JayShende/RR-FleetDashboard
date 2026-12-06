#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
STANDALONE="${ROOT}/.next/standalone"
STATIC="${ROOT}/.next/static"
PUBLIC="${ROOT}/public"

if [[ ! -f "${STANDALONE}/server.js" ]]; then
  echo "Missing ${STANDALONE}/server.js — run pnpm build first." >&2
  exit 1
fi

if [[ ! -d "${STATIC}" ]]; then
  echo "Missing ${STATIC} — run pnpm build first." >&2
  exit 1
fi

mkdir -p "${STANDALONE}/.next"
cp -R "${STATIC}" "${STANDALONE}/.next/static"

if [[ -d "${PUBLIC}" ]]; then
  cp -R "${PUBLIC}" "${STANDALONE}/public"
fi

echo "Standalone package ready at ${STANDALONE}"