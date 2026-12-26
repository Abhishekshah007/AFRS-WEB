#!/usr/bin/env bash
# sudo afrs-deploy [branch]   Build and publish a branch (default: main).
# The site keeps running during the build; if the new version is unhealthy, the old one returns.
set -euo pipefail
. "${AFRS_LIB:-/usr/local/lib/afrs/lib.sh}"
require_root
load_server_env
cd /
exec 9>/run/afrs-deploy.lock
flock -n 9 || die "Another deploy is running."

branch="${1:-main}"
repo="$AFRS_HOME/repo"
as_afrs() { runuser -u afrs -- env HOME="$AFRS_HOME" COREPACK_ENABLE_DOWNLOAD_PROMPT=0 NEXT_TELEMETRY_DISABLED=1 "$@"; }

wait_ok() { # port
  for _ in $(seq 1 45); do
    if curl -fsS -m 20 -o /dev/null "http://127.0.0.1:$1/events" 2>/dev/null \
      && curl -fsS -m 20 -o /dev/null "http://127.0.0.1:$1/admin/login" 2>/dev/null; then return 0; fi
    sleep 2
  done
  return 1
}

grep -qE '^PAYLOAD_SECRET=.+' "$AFRS_HOME/.env" || die "Fill in $AFRS_HOME/.env first (sudo nano $AFRS_HOME/.env)."
[ "$(sql "$LOCAL_DATABASE_URL" "SELECT count(*) FROM pg_tables WHERE schemaname='public'")" -gt 50 ] \
  || die "The database is empty. Run 'sudo afrs-db import-neon' first."

say "Fetching $branch"
[ -d "$repo/.git" ] || as_afrs git clone "$REPO_URL" "$repo"
as_afrs git -C "$repo" fetch --prune origin
sha="$(as_afrs git -C "$repo" rev-parse --short "origin/$branch")"
rel="$AFRS_HOME/releases/$(date -u +%Y%m%d-%H%M%S)-$sha"
as_afrs mkdir -p "$rel"
as_afrs git -C "$repo" archive "origin/$branch" | as_afrs tar -x -C "$rel"
as_afrs ln -s "$AFRS_HOME/.env" "$rel/.env"

smoke=""
published=""
cleanup() {
  if [ -n "$smoke" ]; then kill "$smoke" 2>/dev/null || true; fi
  if [ -z "$published" ]; then rm -rf "$rel"; fi
}
trap cleanup EXIT

cd "$rel"
say "Installing packages"
as_afrs corepack pnpm install --frozen-lockfile
say "Database backup and migrations"
dump_db "$LOCAL_DATABASE_URL" "$BACKUP_DIR/afrs-$(date -u +%Y%m%d-%H%M%S)-predeploy.dump" || die "Backup failed; not deploying."
as_afrs env NODE_ENV=production timeout 600 corepack pnpm payload migrate </dev/null \
  || die "Migrations failed or asked a question. The live site was not changed."
say "Building (about 5-15 minutes)"
as_afrs corepack pnpm build

say "Testing the new version privately"
runuser -u afrs -- env HOME="$AFRS_HOME" NODE_ENV=production node node_modules/next/dist/bin/next start -H 127.0.0.1 -p 3100 >/tmp/afrs-smoke.log 2>&1 &
smoke=$!
wait_ok 3100 || { tail -30 /tmp/afrs-smoke.log; die "The new version failed its test. The live site was not changed."; }
kill "$smoke" 2>/dev/null || true
wait "$smoke" 2>/dev/null || true
smoke=""

say "Publishing"
previous="$(readlink -f "$AFRS_HOME/current" 2>/dev/null || true)"
published=1
ln -sfn "$rel" "$AFRS_HOME/current.new" && mv -Tf "$AFRS_HOME/current.new" "$AFRS_HOME/current"
systemctl restart afrs
if ! wait_ok 3000; then
  if [ -n "$previous" ] && [ -d "$previous" ]; then
    ln -sfn "$previous" "$AFRS_HOME/current.new" && mv -Tf "$AFRS_HOME/current.new" "$AFRS_HOME/current"
    systemctl restart afrs
    die "The new version did not start; went back to $(basename "$previous")."
  fi
  die "The site did not start. See: sudo journalctl -u afrs -n 50"
fi

# Keep the three newest releases.
find "$AFRS_HOME/releases" -mindepth 1 -maxdepth 1 -type d | sort | head -n -3 | while read -r old; do
  if [ "$old" != "$(readlink -f "$AFRS_HOME/current")" ]; then rm -rf "$old"; fi
done
say "Live: $sha"
