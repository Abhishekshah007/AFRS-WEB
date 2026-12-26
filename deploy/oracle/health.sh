#!/usr/bin/env bash
# Every 5 minutes: open a real database-backed page like a visitor would.
# Three failures in a row restart the site.
set -uo pipefail
[ -e /srv/afrs/current ] || exit 0
count_file=/run/afrs-health-failures
if curl -fsS -m 30 -o /dev/null http://127.0.0.1:3000/events; then
  rm -f "$count_file"
  exit 0
fi
failures=$(( $(cat "$count_file" 2>/dev/null || echo 0) + 1 ))
echo "$failures" > "$count_file"
echo "Health check failed ($failures in a row)"
if [ "$failures" -ge 3 ]; then
  echo "Restarting the site"
  rm -f "$count_file"
  systemctl restart afrs
fi
