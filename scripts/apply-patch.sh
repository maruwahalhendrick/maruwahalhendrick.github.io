#!/usr/bin/env bash
set -euo pipefail

# Deterministic Patch Applier & Gatekeeper for Local Agents (e.g., Nemotron)
# Usage:
#   npm run patch:apply -- /path/to/update.patch [--check-only] [--no-pull] [--commit "msg"] [--push]

usage() {
  cat <<'EOF'
Usage:
  bash scripts/apply-patch.sh <patch-file> [options]

Options:
  --check-only      Verify patch cleanliness & git apply --check without modifying the repo
  --no-pull         Skip 'git pull --ff-only origin main' before applying
  --commit "<msg>"  Stage & commit changes after all gates pass
  --push            Push committed changes to origin main (requires --commit)
  -h, --help        Show this help
EOF
}

if [[ $# -lt 1 ]]; then
  usage
  exit 2
fi

PATCH_FILE=""
CHECK_ONLY=0
NO_PULL=0
COMMIT_MSG=""
DO_PUSH=0

while [[ $# -gt 0 ]]; do
  case "$1" in
    -h|--help)
      usage
      exit 0
      ;;
    --check-only)
      CHECK_ONLY=1
      shift
      ;;
    --no-pull)
      NO_PULL=1
      shift
      ;;
    --commit)
      shift
      if [[ $# -lt 1 ]]; then
        echo "ERROR: --commit requires a commit message argument." >&2
        exit 2
      fi
      COMMIT_MSG="$1"
      shift
      ;;
    --push)
      DO_PUSH=1
      shift
      ;;
    -*)
      echo "ERROR: Unknown option: $1" >&2
      usage
      exit 2
      ;;
    *)
      if [[ -z "$PATCH_FILE" ]]; then
        PATCH_FILE="$1"
      else
        echo "ERROR: Unexpected extra argument: $1" >&2
        exit 2
      fi
      shift
      ;;
  esac
done

if [[ -z "$PATCH_FILE" ]]; then
  echo "ERROR: Missing <patch-file> path." >&2
  usage
  exit 2
fi

if [[ ! -f "$PATCH_FILE" ]]; then
  echo "ERROR: Patch file not found: $PATCH_FILE" >&2
  exit 1
fi

if [[ ! -s "$PATCH_FILE" ]]; then
  echo "ERROR: Patch file is empty: $PATCH_FILE" >&2
  exit 1
fi

if [[ "$DO_PUSH" -eq 1 && -z "$COMMIT_MSG" ]]; then
  echo "ERROR: --push requires --commit \"<message>\"." >&2
  exit 2
fi

REPO_ROOT="$(git rev-parse --show-toplevel)"
cd "$REPO_ROOT"

# 1. Inspect patch paths for forbidden build/internal targets
echo "[1/6] Inspecting patch target paths..."
if grep -E '^(\+\+\+|---) [ab]/(dist|node_modules|\.git)/' "$PATCH_FILE" >/dev/null 2>&1; then
  echo "ERROR: Patch modifies forbidden paths (dist/, node_modules/, or .git/). Rejecting." >&2
  exit 1
fi

# 2. Ensure working tree is clean before applying
if [[ -n "$(git status --porcelain)" ]]; then
  echo "ERROR: Working tree is dirty. Commit or stash local changes before applying a patch." >&2
  git status --short >&2
  exit 1
fi

# 3. Sync with origin/main unless skipped or check-only
if [[ "$CHECK_ONLY" -eq 0 && "$NO_PULL" -eq 0 ]]; then
  echo "[2/6] Pulling latest origin/main (--ff-only)..."
  git pull --ff-only origin main
else
  echo "[2/6] Skipping git pull (--check-only or --no-pull)."
fi

# 4. Dry-run apply check
echo "[3/6] Checking patch applicability..."
USE_3WAY=0
if git apply --check "$PATCH_FILE" 2>/dev/null; then
  echo "  -> Clean direct apply check passed."
elif [[ "$CHECK_ONLY" -eq 0 ]] && git apply --3way --check "$PATCH_FILE" 2>/dev/null; then
  echo "  -> Clean 3-way apply check passed."
  USE_3WAY=1
else
  echo "ERROR: Patch does not apply cleanly onto current HEAD ($(git rev-parse --short HEAD))." >&2
  git apply --check "$PATCH_FILE" || true
  exit 1
fi

if [[ "$CHECK_ONLY" -eq 1 ]]; then
  echo "CHECK-ONLY PASSED: Patch is valid and applies cleanly onto $(git rev-parse --short HEAD)."
  exit 0
fi

# Rollback helper if any downstream gate fails
APPLIED=0
cleanup_on_error() {
  local code=$?
  if [[ "$code" -ne 0 && "$APPLIED" -eq 1 ]]; then
    echo "Gate failed (exit $code) — reverting uncommitted patch cleanly..." >&2
    git reset --hard HEAD >/dev/null 2>&1 || true
    git clean -fd >/dev/null 2>&1 || true
  fi
}
trap cleanup_on_error EXIT

echo "[4/6] Applying patch..."
if [[ "$USE_3WAY" -eq 1 ]]; then
  git apply --3way "$PATCH_FILE"
else
  git apply "$PATCH_FILE"
fi
APPLIED=1
git diff --stat

# 5. Zero-Emoji Guard on modified & newly added src/ files
echo "[5/6] Running zero-emoji guard on modified/new src/ files..."
node --input-type=module - <<'NODE'
import { execSync } from 'node:child_process';
import { readFileSync, existsSync } from 'node:fs';

const tracked = execSync('git diff --name-only -- src/', { encoding: 'utf8' });
const untracked = execSync('git ls-files --others --exclude-standard -- src/', { encoding: 'utf8' });
const files = [...new Set(`${tracked}\n${untracked}`.split('\n').map((f) => f.trim()).filter(Boolean))];

const emojiRe = /[\p{Extended_Pictographic}]/u;
const hits = [];
for (const file of files) {
  if (!existsSync(file)) continue;
  const lines = readFileSync(file, 'utf8').split('\n');
  lines.forEach((line, idx) => {
    if (emojiRe.test(line)) hits.push(`${file}:${idx + 1}: ${line.trim().slice(0, 80)}`);
  });
}
if (hits.length > 0) {
  console.error('ERROR: Unicode emoji detected in modified src/ files (violates zero-emoji rule):');
  hits.forEach((h) => console.error('  ' + h));
  process.exit(1);
}
console.log(`  -> Zero-emoji guard passed (${files.length} modified src/ file(s) checked).`);
NODE

# 6. Full deterministic validation gates
echo "[6/6] Running typecheck, spatial clearance guard, and offline production build..."
npm run typecheck
npm run check:spatial
ATELIER_OFFLINE=1 npm run build

# All gates passed -> disable rollback trap
APPLIED=0
echo ""
echo "ALL GATES PASSED! Patch applied and verified cleanly."

if [[ -n "$COMMIT_MSG" ]]; then
  git add -A
  git commit -m "$COMMIT_MSG"
  echo "Committed: $(git log -1 --oneline)"
  if [[ "$DO_PUSH" -eq 1 ]]; then
    git push origin main
    echo "Pushed to origin/main -> GitHub Pages deploy triggered."
  fi
else
  echo "Next step: review 'git status' and commit/push when ready."
fi
