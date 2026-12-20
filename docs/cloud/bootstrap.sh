#!/usr/bin/env bash
# docs/cloud/bootstrap.sh — set this repository up on a fresh Linux notebook.
#
# Works unchanged on Google Colab, Kaggle Notebooks, GitHub Codespaces, a
# Gitpod workspace, and any Debian/Ubuntu VM. It is deliberately boring:
# nothing here needs root, nothing here needs a GPU, and every step is
# idempotent so you can re-run the whole file after a dropped session.
#
#   curl -fsSL <raw-url>/docs/cloud/bootstrap.sh | bash
#   # or, inside the repo:  bash docs/cloud/bootstrap.sh
#
# Environment overrides:
#   REPO_DIR   where to clone (default: /content/esa on Colab, ~/esa elsewhere)
#   BRANCH     branch to check out (default: judge/feedback-adjudication)
#   NODE_VER   Node major to install (default: 22 — the minimum for node:sqlite)

set -euo pipefail

REPO_URL="${REPO_URL:-https://github.com/abdo2048/testing1.git}"
BRANCH="${BRANCH:-judge/feedback-adjudication}"
NODE_VER="${NODE_VER:-22}"

if [ -z "${REPO_DIR:-}" ]; then
  if [ -d /content ]; then REPO_DIR=/content/esa; else REPO_DIR="$HOME/esa"; fi
fi

echo "=== 1/4  Node ${NODE_VER} ==="
# `node:sqlite` (used by 48 scripts here) requires Node >= 22.5. Do not use the
# distro's nodejs package: Ubuntu 22.04 ships 12, Colab ships 18, both too old.
need_node=1
if command -v node >/dev/null 2>&1; then
  # `node:sqlite` landed in 22.5.0. Ask Node itself rather than parsing strings.
  if node -e 'const [a,b]=process.versions.node.split(".").map(Number);process.exit(a>22||(a===22&&b>=5)?0:1)' 2>/dev/null; then
    need_node=0
  fi
fi

if [ "$need_node" = "1" ]; then
  arch="$(uname -m)"
  case "$arch" in
    x86_64|amd64) node_arch=x64 ;;
    aarch64|arm64) node_arch=arm64 ;;
    *) echo "unsupported arch: $arch" >&2; exit 1 ;;
  esac
  # Resolve the newest release in the requested major line instead of pinning a
  # patch number, so this script does not rot.
  base="https://nodejs.org/dist/latest-v${NODE_VER}.x"
  tarball="$(curl -fsSL "$base/SHASUMS256.txt" | grep -o "node-v[0-9.]*-linux-${node_arch}\.tar\.gz" | head -n1)"
  if [ -z "$tarball" ]; then echo "could not resolve node tarball" >&2; exit 1; fi
  echo "  fetching $tarball"
  curl -fsSL "$base/$tarball" -o /tmp/node.tar.gz
  mkdir -p "$HOME/.local/node"
  tar -xzf /tmp/node.tar.gz -C "$HOME/.local/node" --strip-components=1
  export PATH="$HOME/.local/node/bin:$PATH"
  # Persist for later cells / shells. Append, never replace, an existing PATH.
  for rc in "$HOME/.bashrc" "$HOME/.profile"; do
    [ -f "$rc" ] || continue
    grep -q '.local/node/bin' "$rc" || \
      printf '\nexport PATH="$HOME/.local/node/bin:$PATH"\n' >> "$rc"
  done
fi
echo "  node $(node -v)  npm $(npm -v 2>/dev/null || echo n/a)"

echo "=== 2/4  repository ==="
if [ -d "$REPO_DIR/.git" ]; then
  git -C "$REPO_DIR" fetch --quiet origin "$BRANCH"
  git -C "$REPO_DIR" checkout --quiet "$BRANCH"
  git -C "$REPO_DIR" pull --quiet --ff-only origin "$BRANCH" || true
else
  git clone --quiet --branch "$BRANCH" "$REPO_URL" "$REPO_DIR"
fi
cd "$REPO_DIR"
echo "  $(git rev-parse --short HEAD)  $(git rev-parse --abbrev-ref HEAD)  $REPO_DIR"

echo "=== 3/4  the database ==="
# data/esa.sqlite is a 59 MB binary and is NOT in git. The tracked archive is
# data/export/*.csv.gz + data/schema.sql, and rebuilding from it is ~15 s.
if [ -f data/esa.sqlite ]; then
  echo "  present, verifying"
  node scripts/rebuild_db.mjs --verify | tail -n 3
else
  node scripts/rebuild_db.mjs
fi

echo "=== 4/4  ready ==="
cat <<'EOF'

  node scripts/eras_v2.mjs      the model, both tiers, ~29 s
  node scripts/eras.mjs         the v1 baseline, prints 80.240 / 99.667
  node scripts/rebuild_db.mjs --verify    must print IDENTICAL

  Expected first lines of eras_v2:
    physical  definitional  exact 87.359%  within1 99.803%
    fitted    definitional  exact 88.621%  within1 99.823%
EOF
