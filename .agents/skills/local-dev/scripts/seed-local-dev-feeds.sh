#!/usr/bin/env bash
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
here=.agents/skills/local-dev/scripts
base=http://localhost:5175

urls=()
while IFS=$'\t' read -r file _; do
  [ -n "$file" ] && urls+=("$base/real/$file")
done < apps/sync/test/fixtures/real/sources.tsv
urls+=("$base/status/404" "$base/html")

values=""
for url in "${urls[@]}"; do
  values+="${values:+, }('$url', cast(unixepoch('subsec') * 1000 as integer))"
done

"$here/db.sh" "insert into feeds (url, created_at) values $values on conflict (url) do nothing"
"$here/db.sh" "select id, url from feeds order by id"

"$here/trigger-cron.sh"
"$here/db.sh" "select coalesce(f.title, f.url) as feed, f.last_outcome, count(a.id) as articles from feeds f left join articles a on a.feed_id = f.id group by f.id"
