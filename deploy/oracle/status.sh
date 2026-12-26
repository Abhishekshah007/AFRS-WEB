#!/usr/bin/env bash
# sudo afrs-status   One-page overview: site, database, backups, memory.
set -uo pipefail
. "${AFRS_LIB:-/usr/local/lib/afrs/lib.sh}"
require_root
load_server_env
echo "Site:       $(systemctl is-active afrs) (HTTP $(curl -s -m 20 -o /dev/null -w '%{http_code}' http://127.0.0.1:3000/events))"
echo "Version:    $(basename "$(readlink -f "$AFRS_HOME/current")")"
echo "Database:   $(row_summary "$LOCAL_DATABASE_URL")"
echo "Huge pages: $(sql "$LOCAL_DATABASE_URL" 'SHOW huge_pages_status')"
newest="$(find "$BACKUP_DIR" -name 'afrs-*.dump' -printf '%T@ %TY-%Tm-%Td %TH:%TM %f\n' 2>/dev/null | sort -rn | head -1 | cut -d' ' -f2-)"
echo "Backup:     ${newest:-NONE}"
echo "Standby:    $(cat "$BACKUP_DIR/last-standby" 2>/dev/null || echo 'NEVER COPIED')"
awk '/^MemTotal/{t=$2}/^MemAvailable/{a=$2}END{printf "Memory:     %d%% in use (keep above 20%%: see the idle rule in the guide)\n",(t-a)*100/t}' /proc/meminfo
echo "Disk:       $(df -h --output=pcent "$AFRS_HOME" | tail -1 | tr -d ' ') used"
systemctl --failed --no-legend | grep afrs || true
