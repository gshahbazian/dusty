#!/usr/bin/env bash
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
dir=apps/sync/test/fixtures/real

while IFS=$'\t' read -r file url; do
  [ -z "$file" ] && continue
  curl -fsSL -A 'Dusty/1.0 (personal RSS reader)' -o "$dir/$file" "$url"
  node .agents/skills/local-dev/scripts/trim-feed.mjs "$dir/$file" 10
  echo "$file: $(wc -c < "$dir/$file" | tr -d ' ') bytes"
done < "$dir/sources.tsv"
