#!/usr/bin/env bash
# Prepare an Ubuntu 24.04 server for the AFRS site. Safe to run again.
#   sudo bash setup.sh                      test address based on the server's IP
#   sudo bash setup.sh www.example.in       switch to a real domain later
set -euo pipefail
here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
. "$here/lib.sh"
require_root
. /etc/os-release
[ "$ID" = ubuntu ] || die "This script expects Ubuntu."
export DEBIAN_FRONTEND=noninteractive

site_host="${1:-}"
if [ -z "$site_host" ]; then
  ip="$(curl -4fsS -m 15 https://api.ipify.org)" || die "Could not find this server's public IP."
  site_host="${ip//./-}.sslip.io"
fi
[[ "$site_host" =~ ^[a-z0-9.-]+$ ]] || die "Give only the host name, e.g. www.example.in"

say "Installing packages"
apt-get update -q
apt-get install -yq ca-certificates curl gnupg git openssl unattended-upgrades iptables-persistent postgresql-common
if [ ! -f /etc/apt/sources.list.d/nodesource.list ] && [ ! -f /etc/apt/sources.list.d/nodesource.sources ]; then
  curl -fsSL https://deb.nodesource.com/setup_22.x -o /tmp/nodesource.sh
  bash /tmp/nodesource.sh
fi
/usr/share/postgresql-common/pgdg/apt.postgresql.org.sh -y
if [ ! -f /etc/apt/sources.list.d/caddy-stable.list ]; then
  curl -fsSL https://dl.cloudsmith.io/public/caddy/stable/gpg.key | gpg --dearmor --yes -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
  curl -fsSL https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt -o /etc/apt/sources.list.d/caddy-stable.list
fi
apt-get update -q
apt-get install -yq nodejs postgresql-17 caddy
corepack enable
printf 'APT::Periodic::Update-Package-Lists "1";\nAPT::Periodic::Unattended-Upgrade "1";\n' > /etc/apt/apt.conf.d/20auto-upgrades

if ! swapon --show | grep -q .; then
  say "Adding 4 GB swap for builds"
  fallocate -l 4G /swapfile && chmod 600 /swapfile && mkswap /swapfile && swapon /swapfile
  grep -q '^/swapfile' /etc/fstab || echo '/swapfile none swap sw 0 0' >> /etc/fstab
fi

say "Opening web ports"
# Oracle's Ubuntu images reject everything except SSH.
for rule in "tcp 80" "tcp 443" "udp 443"; do
  read -r proto port <<<"$rule"
  iptables -C INPUT -p "$proto" --dport "$port" -j ACCEPT 2>/dev/null || iptables -I INPUT 1 -p "$proto" --dport "$port" -j ACCEPT
done
netfilter-persistent save

say "Creating the afrs user and folders"
id afrs >/dev/null 2>&1 || useradd --system --home-dir "$AFRS_HOME" --shell /usr/sbin/nologin afrs
install -d -o afrs -g afrs -m 750 "$AFRS_HOME" "$AFRS_HOME/releases"
install -d -o root -g root -m 700 "$BACKUP_DIR" "$(dirname "$SERVER_ENV")"

say "Tuning PostgreSQL"
# Standard sizing: a quarter of the memory for the database cache, reserved as huge pages.
mem_mb=$(( $(awk '/^MemTotal/{print $2}' /proc/meminfo) / 1024 ))
buffers_mb=$(( mem_mb / 4 ))
page_mb=$(( $(awk '/^Hugepagesize/{print $2}' /proc/meminfo) / 1024 ))
echo "vm.nr_hugepages = $(( (buffers_mb + buffers_mb / 20 + 100) / page_mb ))" > /etc/sysctl.d/60-afrs-postgres.conf
sysctl -q -p /etc/sysctl.d/60-afrs-postgres.conf
cat > /etc/postgresql/17/main/conf.d/afrs.conf <<CONF
listen_addresses = 'localhost'
max_connections = 50
shared_buffers = ${buffers_mb}MB
huge_pages = try
effective_cache_size = $(( mem_mb / 2 ))MB
CONF
systemctl restart postgresql@17-main

if [ ! -f "$SERVER_ENV" ]; then
  say "Creating the database login"
  password="$(openssl rand -hex 24)"
  runuser -u postgres -- psql -v ON_ERROR_STOP=1 -q <<SQL
DO \$\$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'afrs') THEN CREATE ROLE afrs LOGIN CREATEDB; END IF;
END \$\$;
ALTER ROLE afrs PASSWORD '$password';
SQL
  runuser -u postgres -- psql -tAc "SELECT 1 FROM pg_database WHERE datname='afrs'" | grep -q 1 \
    || runuser -u postgres -- createdb -O afrs -E UTF8 -T template0 afrs
  umask 077
  cat > "$SERVER_ENV" <<CONF
# Server-only settings. Keep the single quotes around the URLs.
REPO_URL='https://github.com/Abhishekshah007/AFRS-WEB.git'
LOCAL_DATABASE_URL='postgresql://afrs:$password@127.0.0.1:5432/afrs'
# The live Neon database (from Vercel's DATABASE_URL). Only ever read.
NEON_DATABASE_URL=''
# Same Neon address, but with the database name changed to afrs_standby. Overwritten every 6 hours.
STANDBY_DATABASE_URL=''
CONF
  umask 022
fi
load_server_env

if [ ! -f "$AFRS_HOME/.env" ]; then install -o afrs -g afrs -m 600 "$here/env.example" "$AFRS_HOME/.env"; fi
sed -i "s#^DATABASE_URL=.*#DATABASE_URL=$LOCAL_DATABASE_URL#; s#^NEXT_PUBLIC_SITE_URL=.*#NEXT_PUBLIC_SITE_URL=https://$site_host#" "$AFRS_HOME/.env"

say "Installing commands"
install -d /usr/local/lib/afrs
install -m 644 "$here/lib.sh" /usr/local/lib/afrs/lib.sh
for name in deploy db status health; do install -m 755 "$here/$name.sh" "/usr/local/sbin/afrs-$name"; done

cat > /etc/systemd/system/afrs.service <<UNIT
[Unit]
Description=AFRS website and admin
After=network-online.target postgresql@17-main.service
Wants=network-online.target
ConditionPathExists=$AFRS_HOME/current

[Service]
User=afrs
WorkingDirectory=$AFRS_HOME/current
Environment=NODE_ENV=production NODE_OPTIONS=--no-deprecation NEXT_TELEMETRY_DISABLED=1 HOME=$AFRS_HOME
ExecStart=/usr/bin/node node_modules/next/dist/bin/next start -H 127.0.0.1 -p 3000
Restart=always
RestartSec=3
NoNewPrivileges=true
PrivateTmp=true
ProtectSystem=strict
ProtectHome=true
ReadWritePaths=$AFRS_HOME

[Install]
WantedBy=multi-user.target
UNIT
timer() { # name schedule command description
  printf '[Unit]\nDescription=%s\n[Service]\nType=oneshot\nExecStart=%s\n' "$4" "$3" > "/etc/systemd/system/afrs-$1.service"
  printf '[Unit]\nDescription=%s\n[Timer]\nOnCalendar=%s\nPersistent=true\n[Install]\nWantedBy=timers.target\n' "$4" "$2" > "/etc/systemd/system/afrs-$1.timer"
}
timer health '*:0/5' /usr/local/sbin/afrs-health 'AFRS visitor-style check every 5 minutes'
timer backup '*-*-* 03,09,15,21:30:00 UTC' '/usr/local/sbin/afrs-db backup' 'AFRS backup and standby copy every 6 hours (3 and 9 AM/PM India)'
systemctl daemon-reload
systemctl enable -q afrs
systemctl enable -q --now afrs-health.timer afrs-backup.timer

say "Configuring HTTPS for $site_host"
{
  echo "$site_host {"
  echo "  encode zstd gzip"
  echo "  request_body {"
  echo "    max_size 25MB"
  echo "  }"
  case "$site_host" in *.sslip.io) echo '  header X-Robots-Tag "noindex, nofollow"' ;; esac
  echo "  reverse_proxy 127.0.0.1:3000"
  echo "}"
  # Send the other form of the name (www / no www) to the chosen one.
  case "$site_host" in
    *.sslip.io) ;;
    www.*) printf '%s {\n  redir https://%s{uri} permanent\n}\n' "${site_host#www.}" "$site_host" ;;
    *.*.*) ;;
    *) printf 'www.%s {\n  redir https://%s{uri} permanent\n}\n' "$site_host" "$site_host" ;;
  esac
} > /etc/caddy/Caddyfile
caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile >/dev/null
systemctl reload-or-restart caddy

say "Done. Address: https://$site_host"
