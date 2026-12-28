#!/usr/bin/env bash
# Install a pre-commit hook that runs the redacted secret scan on staged changes.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
HOOKS_DIR="$ROOT/.git/hooks"

# Support worktrees: .git may be a file pointing at the common git dir.
if [[ -f "$ROOT/.git" ]]; then
  GIT_DIR="$(sed -n 's/^gitdir: //p' "$ROOT/.git")"
  # Relative gitdir paths are relative to the worktree.
  if [[ "$GIT_DIR" != /* ]]; then
    GIT_DIR="$ROOT/$GIT_DIR"
  fi
  HOOKS_DIR="$(cd "$(dirname "$GIT_DIR")" && pwd)/hooks"
fi

mkdir -p "$HOOKS_DIR"
HOOK="$HOOKS_DIR/pre-commit"

cat > "$HOOK" <<'EOF'
#!/usr/bin/env bash
set -euo pipefail
# Resolve repo root from hook location (works for worktrees via common hooks).
ROOT="$(git rev-parse --show-toplevel)"
export GITLEAKS_BIN="${GITLEAKS_BIN:-}"
if [[ -x "$ROOT/scripts/bin/gitleaks" ]]; then
  export GITLEAKS_BIN="$ROOT/scripts/bin/gitleaks"
fi
# Prefer a fast staged-diff scan when gitleaks is available; fall back to full script.
if command -v gitleaks >/dev/null 2>&1 || [[ -n "${GITLEAKS_BIN:-}" ]]; then
  BIN="${GITLEAKS_BIN:-gitleaks}"
  CONFIG="$ROOT/.gitleaks.toml"
  EXTRA=()
  [[ -f "$CONFIG" ]] && EXTRA+=(--config "$CONFIG")
  # Protect against committing secrets in the index (redacted output).
  if ! "$BIN" protect --staged --redact --no-banner "${EXTRA[@]}"; then
    echo "pre-commit: secret scan failed — commit blocked (values redacted)."
    exit 1
  fi
else
  echo "pre-commit: gitleaks missing — run scripts/install-git-hooks.sh after installing gitleaks"
  echo "or: npm run secret:scan"
  exit 1
fi
EOF

chmod +x "$HOOK"
echo "Installed pre-commit hook at $HOOK"
echo "Ensure gitleaks is on PATH or at scripts/bin/gitleaks"
