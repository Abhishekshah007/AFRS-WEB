#!/usr/bin/env bash
# Shared helpers for the AFRS server commands. Sourced, never run directly.

AFRS_HOME="${AFRS_HOME:-/srv/afrs}"
# Root-only: deliberately outside AFRS_HOME, which the website user can write to.
SERVER_ENV="${SERVER_ENV:-/etc/afrs/server.env}"
BACKUP_DIR="${BACKUP_DIR:-/var/backups/afrs}"
STANDBY_NAME="afrs_standby"

say() { printf '\n==> %s\n' "$*"; }
die() { printf '\nERROR: %s\n' "$*" >&2; exit 1; }

require_root() { [ "$(id -u)" -eq 0 ] || die "Run this with sudo."; }

# server.env is written by setup.sh: LOCAL_DATABASE_URL, NEON_DATABASE_URL, STANDBY_DATABASE_URL
load_server_env() {
  [ -f "$SERVER_ENV" ] || die "$SERVER_ENV not found. Run setup.sh first."
  # shellcheck disable=SC1090
  . "$SERVER_ENV"
}

confirm() {
  local answer
  read -r -p "$1 Type \"$2\" to continue: " answer
  [ "$answer" = "$2" ] || die "Cancelled. Nothing was changed."
}

# Neon: dumps, restores and CREATE DATABASE need the direct host, not the "-pooler" one.
direct_url() { printf '%s' "$1" | sed -E 's#-pooler(\.[^/]*neon\.tech)#\1#'; }

db_name() { printf '%s' "$1" | sed -E 's#^[a-z]+://[^/]+/([^?]+).*$#\1#'; }

with_db() { printf '%s' "$1" | sed -E "s#^([a-z]+://[^/]+/)[^?]*#\\1$2#"; }

sql() { psql --no-psqlrc -v ON_ERROR_STOP=1 -qtA -d "$1" -c "$2"; }

major_version() { echo $(( $(sql "$1" 'SHOW server_version_num') / 10000 )); }

dump_db() { # url file
  pg_dump --format=custom --no-owner --no-acl --file "$2" "$1" || return 1
  pg_restore --list "$2" >/dev/null || return 1
  [ "$(pg_restore --list "$2" | grep -c ' TABLE DATA ')" -gt 50 ] || {
    echo "The dump has too few tables; refusing to use it." >&2
    return 1
  }
}

# Restore into "<name>_incoming" and swap only when everything worked, so a failed copy
# never damages the database that is already there.
restore_db() ( # dump target_url
  # Explicit "|| exit 1": bash ignores "set -e" when the caller checks the result.
  dump="$1"; target="$2"
  name="$(db_name "$target")"
  admin="$(with_db "$target" postgres)"
  incoming="$(with_db "$target" "${name}_incoming")"
  work="$(mktemp -d)"
  trap 'rm -rf "$work"; sql "$admin" "DROP DATABASE IF EXISTS \"${name}_incoming\" WITH (FORCE)" >/dev/null 2>&1 || true' EXIT

  sql "$admin" "DROP DATABASE IF EXISTS \"${name}_incoming\" WITH (FORCE)" || exit 1
  sql "$admin" "CREATE DATABASE \"${name}_incoming\" ENCODING 'UTF8' TEMPLATE template0" || exit 1

  # Neon adds a per-column option (pg_attver) that standard PostgreSQL rejects.
  pg_restore --no-owner --no-acl --section=pre-data --file "$work/schema.sql" "$dump" || exit 1
  sed -E -i '/^ALTER TABLE ONLY [^ ]+ ALTER COLUMN [^ ]+ SET \(pg_attver=[0-9]+\);/d; /^CREATE SCHEMA public;/d' "$work/schema.sql" || exit 1
  psql --no-psqlrc -q -v ON_ERROR_STOP=1 -d "$incoming" -f "$work/schema.sql" >/dev/null || exit 1
  pg_restore --no-owner --no-acl --exit-on-error --section=data -d "$incoming" "$dump" || exit 1
  pg_restore --no-owner --no-acl --exit-on-error --section=post-data -d "$incoming" "$dump" || exit 1

  sql "$admin" "DROP DATABASE IF EXISTS \"$name\" WITH (FORCE)" || exit 1
  sql "$admin" "ALTER DATABASE \"${name}_incoming\" RENAME TO \"$name\"" || exit 1
)

row_summary() {
  sql "$1" "SELECT 'events '||(SELECT count(*) FROM events)||', event registrations '||(SELECT count(*) FROM event_registrations)||', course registrations '||(SELECT count(*) FROM course_registrations)||', media '||(SELECT count(*) FROM media)||', users '||(SELECT count(*) FROM users)"
}
