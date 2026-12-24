#!/bin/sh
# Copies main, as committed, into the plugin cache every session loads (aurora@aurora-local).
# Uncommitted work in any checkout stays out. The old copy goes to the Trash.
set -eu
repo=$(git -C "$(dirname "$0")" worktree list --porcelain | sed -n '1s/^worktree //p')
dest=$(node -e '
  const f = require("os").homedir() + "/.claude/plugins/installed_plugins.json"
  const all = JSON.parse(require("fs").readFileSync(f, "utf8"))
  const list = (all.plugins ?? all)["aurora@aurora-local"]
  if (!list?.length) process.exit(1)
  console.log(list[0].installPath)')
parent=$(dirname "$dest")
mkdir -p "$parent"
fresh=$(mktemp -d "$parent/.sync.XXXXXX")
git -C "$repo" archive main | tar -x -C "$fresh"
if [ -e "$dest" ]; then
  mv "$dest" "$HOME/.Trash/aurora-install-$(date +%Y%m%d-%H%M%S)-$$"
fi
mv "$fresh" "$dest"
echo "aurora: install now at main $(git -C "$repo" rev-parse --short main)"
