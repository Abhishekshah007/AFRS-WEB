#!/usr/bin/env bash
# sudo afrs-db import-neon     Neon (live data)      -> this server
# sudo afrs-db to-standby      this server           -> Neon "afrs_standby" (every 6 hours)
# sudo afrs-db from-standby    Neon "afrs_standby"   -> this server
# sudo afrs-db restore <file>  a backup file         -> this server
# sudo afrs-db backup          local backup, then the standby copy
#
# The original Neon database is only ever read. The standby is a separate database.
set -euo pipefail
. "${AFRS_LIB:-/usr/local/lib/afrs/lib.sh}"
umask 077
load_server_env
mkdir -p "$BACKUP_DIR"

tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT

app() { if [ -z "${AFRS_NO_SERVICE:-}" ]; then systemctl "$1" afrs 2>/dev/null || true; fi; }

local_dump() {
  local file
  file="$BACKUP_DIR/afrs-$(date -u +%Y%m%d-%H%M%S).dump"
  dump_db "$LOCAL_DATABASE_URL" "$file.part" || { rm -f "$file.part"; die "Local backup failed."; }
  mv "$file.part" "$file"
  echo "Backup: $file"
}

has_local_data() { [ "$(sql "$LOCAL_DATABASE_URL" "SELECT count(*) FROM pg_tables WHERE schemaname='public'")" -gt 50 ]; }

replace_local() { # dump
  if has_local_data; then
    echo "This server now:  $(row_summary "$LOCAL_DATABASE_URL")"
    confirm "The database on this server will be REPLACED (a backup is taken first)." replace
    local_dump
  fi
  app stop
  restore_db "$1" "$LOCAL_DATABASE_URL" || { app start; die "Restore failed. The previous database is untouched."; }
  # A leftover "dev mode" marker makes Payload's migrate command stop and ask a question.
  # Every migration is recorded separately, so only this server's copy of the marker goes.
  sql "$LOCAL_DATABASE_URL" "DELETE FROM payload_migrations WHERE batch = -1"
  app start
  echo "This server now:  $(row_summary "$LOCAL_DATABASE_URL")"
  echo "Next: run 'sudo afrs-deploy' so every page is rebuilt from this data."
}

to_standby() {
  [ -n "${STANDBY_DATABASE_URL:-}" ] || die "STANDBY_DATABASE_URL is empty in $SERVER_ENV."
  local target; target="$(direct_url "$STANDBY_DATABASE_URL")"
  # Hard stop: this command overwrites its target, so it may only ever be the standby.
  [ "$(db_name "$target")" = "$STANDBY_NAME" ] || die "STANDBY_DATABASE_URL must end in /$STANDBY_NAME. Refusing to overwrite anything else."
  [ "$(major_version "$(with_db "$target" postgres)")" -ge "$(major_version "$LOCAL_DATABASE_URL")" ] \
    || die "Neon runs an older PostgreSQL than this server; the copy would not load."
  dump_db "$LOCAL_DATABASE_URL" "$tmp/out.dump" || die "Could not read the local database."
  restore_db "$tmp/out.dump" "$target" || die "Standby copy failed. The previous standby is untouched."
  date -u +%FT%TZ > "$BACKUP_DIR/last-standby"
  echo "Standby now:      $(row_summary "$target")"
}

case "${1:-}" in
  import-neon)
    [ -n "${NEON_DATABASE_URL:-}" ] || die "NEON_DATABASE_URL is empty in $SERVER_ENV."
    say "Reading Neon (read-only)"
    dump_db "$(direct_url "$NEON_DATABASE_URL")" "$tmp/in.dump" || die "Could not read Neon."
    replace_local "$tmp/in.dump" ;;
  from-standby)
    [ -n "${STANDBY_DATABASE_URL:-}" ] || die "STANDBY_DATABASE_URL is empty in $SERVER_ENV."
    say "Reading the standby"
    dump_db "$(direct_url "$STANDBY_DATABASE_URL")" "$tmp/in.dump" || die "Could not read the standby."
    replace_local "$tmp/in.dump" ;;
  restore)
    [ -f "${2:-}" ] || die "Usage: sudo afrs-db restore <file.dump>"
    replace_local "$2" ;;
  to-standby) to_standby ;;
  backup)
    local_dump
    find "$BACKUP_DIR" -name 'afrs-*.dump' -mtime +14 -delete
    if [ -n "${STANDBY_DATABASE_URL:-}" ]; then to_standby; else echo "No standby configured: backups exist ONLY on this server."; fi ;;
  *) sed -n '2,8p' "$0"; exit 1 ;;
esac
