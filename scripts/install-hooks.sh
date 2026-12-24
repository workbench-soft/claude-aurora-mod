#!/bin/sh
# Adds git hooks that run sync-install.sh after each commit and merge on main. Safe to run again.
set -eu
hooks=$(git -C "$(dirname "$0")" rev-parse --path-format=absolute --git-common-dir)/hooks
for name in post-commit post-merge; do
  cat > "$hooks/$name" <<'HOOK'
#!/bin/sh
# Keeps the installed aurora mod at main (scripts/install-hooks.sh).
[ "$(git rev-parse --abbrev-ref HEAD)" = main ] || exit 0
sh "$(git rev-parse --show-toplevel)/scripts/sync-install.sh" || echo "aurora: install sync failed" >&2
HOOK
  chmod +x "$hooks/$name"
done
echo "aurora: hooks set in $hooks"
