#!/usr/bin/env bash
set -euo pipefail
curl -fsS "http://localhost:5174/cdn-cgi/handler/scheduled?cron=$(printf '%s' "${SYNC_CRON:-17 * * * *}" | sed 's/ /+/g')"
echo
