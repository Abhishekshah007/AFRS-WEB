# Running AFRS on an Oracle Always Free server

The website, admin and PostgreSQL run on one Oracle server. Cloudinary and Resend stay as they are.
Vercel and Neon are **kept**: Neon holds a copy refreshed every 6 hours, and the same code still deploys to Vercel.

```
visitors → Oracle server: Caddy (HTTPS) → Next.js + Payload → PostgreSQL
                                                     │
                                  copy every 6 hours └→ Neon "afrs_standby" → Vercel, if ever needed
```

## 1. Create the server

1. Sign up at <https://www.oracle.com/cloud/free/>. Choose **India West (Mumbai)** or **India South
   (Hyderabad)** as the home region. It cannot be changed later.
2. **Compute → Instances → Create instance**
   - Image: **Canonical Ubuntu 24.04**
   - Shape: **Ampere → VM.Standard.A1.Flex, 2 OCPU, 12 GB** (labelled "Always Free-eligible")
   - Networking: create a new VCN with a public subnet, and assign a public IPv4 address
   - SSH keys: **save the private key**. It is the only way in.
   - "Out of host capacity" means no free servers right now. Try again later or in another
     availability domain.
3. **Networking → your VCN → Security Lists → Default → Add Ingress Rules**: source `0.0.0.0/0`,
   TCP, destination ports `80,443`.
4. **Governance → Budgets**: create a budget of 1 with an email alert, so any charge is noticed.

### Getting the Always Free server

When Oracle says "out of capacity", `deploy/oracle/free-server.sh` on the current server keeps asking
every 10 minutes for one Always Free A1 server (1 OCPU, 6 GB) and stops once it has one. It stores no
API key. Oracle has to allow it once:

1. **Dynamic group** `afrs-launcher`, with the rule `instance.id = '<OCID of the current server>'`.
2. **Policy** in the root compartment. The first line stops the script from deleting any server:

   ```
   Allow dynamic-group afrs-launcher to manage instance-family in tenancy where request.permission != 'INSTANCE_DELETE'
   Allow dynamic-group afrs-launcher to use volume-family in tenancy
   Allow dynamic-group afrs-launcher to use virtual-network-family in tenancy
   ```

`sudo afrs-free-server` shows the progress. Afterwards run `sudo bash free-server.sh remove` and delete
the policy and the dynamic group.

## 2. Set it up

From this project folder on your PC (replace the key path and `SERVER_IP`):

```powershell
scp -i C:\path\to\key.key -r deploy/oracle ubuntu@SERVER_IP:~/oracle
```

```powershell
ssh -i C:\path\to\key.key ubuntu@SERVER_IP
```

Then on the server:

```bash
sudo bash ~/oracle/setup.sh
```

It prints a test address such as `https://140-1-2-3.sslip.io`. No DNS change is needed for it.

## 3. Add the settings

```bash
sudo nano /srv/afrs/.env
```

Copy the values from Vercel → Settings → Environment Variables. `PAYLOAD_SECRET` must be **the same**
as on Vercel. Leave `DATABASE_URL` and `NEXT_PUBLIC_SITE_URL` alone. Put quotes around a value that
contains `#`, `$` or spaces.

```bash
sudo nano /etc/afrs/server.env
```

- `NEON_DATABASE_URL`: Vercel's `DATABASE_URL`. Only ever read.
- `STANDBY_DATABASE_URL`: the same address with the database name changed to **`afrs_standby`**, for
  example `…neon.tech/afrs_standby?sslmode=require`. Created automatically, overwritten every 6 hours.

In Cloudflare Turnstile, add the test address to the widget's allowed hostnames, or forms will fail.

## 4. Copy the data and publish

```bash
sudo afrs-db import-neon
sudo afrs-deploy
sudo afrs-db backup
sudo afrs-status
```

Check on the test address: home page, an event, a test registration with a payment proof, its email,
admin login, an edit that shows on the site, and the registrations Excel export.

## 5. Go live on the real domain

`www.appliedforensicresearchsciences.in` currently shows the **old Netlify site**; its DNS is managed
in Netlify. Changing it replaces the old site for all visitors.

1. If anyone edited the admin on Vercel since step 4, run `sudo afrs-db import-neon` again. **It
   replaces everything on the server**, including registrations made there. Never run it after
   go-live.
2. In Netlify DNS, point `www` and the bare domain to the server's IP (A records). Remove their
   AAAA records, and leave email (MX/TXT) records alone.
3. When `nslookup www.appliedforensicresearchsciences.in` shows the server's IP:

   ```bash
   sudo bash ~/oracle/setup.sh www.appliedforensicresearchsciences.in
   sudo afrs-deploy
   ```

4. Add the domain in Cloudflare Turnstile.

## Daily use

| Command | What it does |
|---|---|
| `sudo afrs-deploy` | Publish the latest `main`. Pushing to GitHub does not publish by itself |
| `sudo afrs-status` | Site, database, backups and memory on one screen |
| `sudo afrs-db backup` | Backup now, plus the Neon copy. Runs every 6 hours by itself |
| `sudo afrs-db restore FILE` | Go back to a backup in `/var/backups/afrs` (14 days kept) |
| `sudo journalctl -u afrs -n 100` | Website log |

`afrs-deploy` tests a new version privately first, and returns to the previous one if it fails.
Pause admin edits while it runs: a change saved mid-build may not show until it is saved again.

## Oracle's idle rule

[Oracle's rule](https://docs.oracle.com/en-us/iaas/Content/FreeTier/freetier_topic-Always_Free_Resources.htm)
calls a server idle when, over 7 days, CPU (95th percentile), network **and** memory (A1 shapes) are
**all** below 20%.

One request a day does not help: the 95th percentile ignores the busiest 5% of the week, about 8
hours. Memory is what matters here. Setup gives PostgreSQL the usual quarter of the memory as a
reserved cache, so memory should stay above 20% permanently. Confirm it after a day in Oracle →
instance → Metrics → **Memory Utilization**, because Oracle's own number is the one that counts.

A check also opens a real page every 5 minutes and restarts the site after three failures. For an
alert when the whole server is down, add the address to a free uptime monitor.

## Switching between Oracle and Vercel

Only one side may take registrations and edits at a time. Data does not merge.

**Oracle → Vercel** (Vercel must be un-paused first; see the note below)

1. If the server still works: `sudo systemctl stop afrs afrs-health.timer`, then `sudo afrs-db to-standby`.
   If it is gone, the standby is at most 6 hours old.
2. On the server, if reachable: `sudo systemctl disable --now afrs-backup.timer`. Otherwise the next
   copy would overwrite new data in the standby.
3. In Vercel, set `DATABASE_URL` to the **pooled** Neon address ending in `/afrs_standby`, then redeploy.
4. Point the domain's DNS to Vercel.

**Vercel → Oracle**

1. Stop edits on Vercel (`MAINTENANCE_MODE=true`, redeploy).
2. `sudo afrs-db from-standby`, then `sudo afrs-deploy`.
3. `sudo systemctl enable --now afrs-backup.timer afrs-health.timer`
4. Point DNS back to the server.

> Vercel support said a paused Hobby team does not resume by itself and needs a paid Pro team. Keep the
> Vercel project, but do not count on it being free. If Oracle fails, these same scripts also set up
> any other Ubuntu 24.04 server: run steps 2–4 there, with `sudo afrs-db from-standby` instead of
> `import-neon`.
