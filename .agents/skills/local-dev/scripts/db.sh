#!/usr/bin/env bash
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
here=.agents/skills/local-dev/scripts

is_app_db() {
  node --disable-warning=ExperimentalWarning "$here/db.mjs" "$1" \
    "select name from sqlite_master where name = '__alchemy_migrations'" |
    grep -q __alchemy_migrations
}

dir=.alchemy/local/d1/cloudflare-runtime-D1DatabaseObject
db=""
if [ -d "$dir" ]; then
  while IFS= read -r f; do
    [ "$(basename "$f")" = metadata.sqlite ] && continue
    if is_app_db "$f"; then
      db="$f"
      break
    fi
  done < <(ls -t "$dir"/*.sqlite 2>/dev/null)
fi

if [ -z "$db" ]; then
  echo "No local database yet. Start the stack once with: pnpm dev" >&2
  exit 1
fi

if [ $# -eq 0 ]; then
  if ! command -v sqlite3 >/dev/null; then
    echo "The interactive shell needs the sqlite3 CLI; pass SQL as an argument instead." >&2
    exit 1
  fi
  exec sqlite3 -header -column "$db"
fi

node --disable-warning=ExperimentalWarning "$here/db.mjs" "$db" "$@"
