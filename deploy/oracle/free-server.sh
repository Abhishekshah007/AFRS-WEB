#!/usr/bin/env bash
# Install the script that keeps asking Oracle for one Always Free A1 server.
#   sudo bash free-server.sh          install and start (tries every 10 minutes)
#   sudo bash free-server.sh remove   stop and remove it
# See "Getting the Always Free server" in docs/oracle-deployment.md.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
dir=/opt/afrs-free-server
unit=/etc/systemd/system/afrs-free-server

if [ "${1:-}" = remove ]; then
  systemctl disable --now afrs-free-server.timer 2>/dev/null || true
  rm -f "$unit.service" "$unit.timer" /usr/local/sbin/afrs-free-server
  rm -rf "$dir"
  systemctl daemon-reload
  echo "Removed."
  exit 0
fi

export DEBIAN_FRONTEND=noninteractive
apt-get install -y -qq python3-venv >/dev/null
[ -x "$dir/bin/python" ] || python3 -m venv "$dir"
"$dir/bin/pip" install -q oci
install -m 755 "$here/free-server.py" "$dir/free-server.py"

cat > "$unit.service" <<UNIT
[Unit]
Description=Ask Oracle for one Always Free server
After=network-online.target
[Service]
Type=oneshot
ExecStart=$dir/bin/python $dir/free-server.py
TimeoutStartSec=180
Nice=10
UNIT
cat > "$unit.timer" <<UNIT
[Unit]
Description=Ask Oracle for one Always Free server every 10 minutes
[Timer]
OnBootSec=2min
OnUnitInactiveSec=10min
RandomizedDelaySec=45
[Install]
WantedBy=timers.target
UNIT
cat > /usr/local/sbin/afrs-free-server <<'CMD'
#!/usr/bin/env bash
# Show whether the Always Free server has been created yet.
[ -f /var/lib/afrs-free-server/server.txt ] && exec cat /var/lib/afrs-free-server/server.txt
echo "Trying: $(systemctl is-active afrs-free-server.timer)"
journalctl -u afrs-free-server.service --no-pager -o short -n 40 | grep python | tail -3
CMD
chmod 755 /usr/local/sbin/afrs-free-server
systemctl daemon-reload
systemctl enable --now afrs-free-server.timer
systemctl start afrs-free-server.service || true
afrs-free-server
