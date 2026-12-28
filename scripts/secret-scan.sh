#!/usr/bin/env bash
# Secret scan across git history + working tree. Never prints secret values.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

GITLEAKS_BIN="${GITLEAKS_BIN:-}"
if [[ -z "$GITLEAKS_BIN" ]]; then
  if command -v gitleaks >/dev/null 2>&1; then
    GITLEAKS_BIN="$(command -v gitleaks)"
  elif [[ -x "$ROOT/scripts/bin/gitleaks" ]]; then
    GITLEAKS_BIN="$ROOT/scripts/bin/gitleaks"
  fi
fi

if [[ -z "$GITLEAKS_BIN" ]]; then
  echo "gitleaks not found. Install from https://github.com/gitleaks/gitleaks/releases"
  echo "or place a binary at scripts/bin/gitleaks, then re-run: npm run secret:scan"
  exit 2
fi

CONFIG="$ROOT/.gitleaks.toml"
ARGS=(detect --source "$ROOT" --redact --no-banner --verbose)
if [[ -f "$CONFIG" ]]; then
  ARGS+=(--config "$CONFIG")
fi

# Scan full git history (all reachable commits / branches in this clone).
echo "==> gitleaks git history scan (redacted)"
"$GITLEAKS_BIN" "${ARGS[@]}" --log-opts="--all" || status_hist=$?
status_hist=${status_hist:-0}

# Also scan the working tree / untracked tracked paths (no history).
echo "==> gitleaks filesystem scan (redacted)"
"$GITLEAKS_BIN" detect --source "$ROOT" --no-git --redact --no-banner --verbose \
  ${CONFIG:+--config "$CONFIG"} || status_fs=$?
status_fs=${status_fs:-0}

if [[ "$status_hist" -eq 0 && "$status_fs" -eq 0 ]]; then
  echo "RESULT: CLEAN (no findings)"
  exit 0
fi

if [[ "$status_hist" -eq 1 || "$status_fs" -eq 1 ]]; then
  echo "RESULT: FINDINGS (values redacted above) — block release until owner reviews revocation/rotation"
  exit 1
fi

echo "RESULT: SCAN_ERROR (exit hist=$status_hist fs=$status_fs)"
exit "${status_hist:-$status_fs}"
