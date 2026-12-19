# AFRS infrastructure audit and cost optimisation — December 2026

Scope: why Vercel (Hobby) and Neon (Free) keep hitting their limits, what was changed in
the code, what still needs measuring, and which hosting to choose long term.

Versions audited: Next.js 16.2.3 (App Router, Webpack build), Payload 3.82.1,
`@payloadcms/db-postgres` 3.82.1, React 19.2.4, Node 22, sharp 0.34.2.

---

## 1. Executive summary

* **The dominant costs were self-inflicted by time-based page rebuilds and by visitor
  tracking — not by Payload hooks, PostgreSQL inefficiency or real visitors.**
* `next build` (baseline, before changes) showed pages rebuilding on timers:
  `/`, `/courses`, `/services`, `/student-hub`, `/courses/resource-persons` every **10 min**;
  12 course-category pages every **5 min**; every event page and the 3 exam pages every
  **1 h**; event registration pages and resource-person pages rendered on **every request**.
  Crawlers visit all of these constantly, so each timer expiry became a rebuild (ISR write +
  function CPU + often a database query). This matches the 1.4K time-based revalidations /
  12 h on the Vercel dashboard.
* The 10-minute pages were caused by one line: the visitor count was cached for 600 s,
  and **Next applies the shortest cache lifetime inside a page to the whole page**.
* **I (Claude) added the hourly rebuild on 8 December** to fix stale event states. That
  multiplied rebuilds across every event page and falls inside the Nov 19 – Dec 19 ISR
  window. It has now been replaced by a design that needs no timer (see §4.1).
* **Visitor tracking kept Neon awake round the clock.** Production data (snapshot of 1 Dec):
  150–450 new "visitor" rows per day, **40–78 per hour even at 02:00–05:00 IST**, average
  gap 13 minutes, 67 % of rows within 5 minutes of the previous one. Every row is a
  database wake-up and Neon only suspends after 5 minutes with no queries. Crawlers that
  execute JavaScript (no cookies, no localStorage) were counted as a new visitor on every
  render — inflating the public count too.
* **Generated article images were never cached**: Next's `ImageResponse` sends
  `Cache-Control: public, max-age=0, must-revalidate`, so every crawler fetch and every
  article-card view re-rendered the PNG on a function.

All of the above are fixed in code (§4). Expected effect: time-based rebuilds drop from
≈2.8K/day to ≈20/day plus edits; bot-driven database wake-ups largely disappear. These are
estimates from code analysis — confirm with the measurements in §7.

---

## 2. Findings, ranked

| # | Finding | Evidence | Status |
|---|---|---|---|
| 1 | 10-min rebuilds of 5 pages via the 600 s visitor-count cache | Build route table (`10m` on `/`, `/courses`, `/services`, `/student-hub`, `/courses/resource-persons`); Next source: `unstable_cache` revalidate lowers the page's revalidate | **Confirmed → fixed** |
| 2 | Visitor tracking writes rows for crawlers, all day | Row-rate analysis above; route did 2–3 queries per call, no bot filter | **Confirmed → fixed** |
| 3 | Hourly rebuild of every event page + exam pages (added 8 Dec) | Build route table (`1h`); 1.4K time-based revalidations / 12 h | **Confirmed → fixed** |
| 4 | Event registration and resource-person pages rendered per request | Build table shows `ƒ` (no `generateStaticParams`) ; `/events/[slug]/register` 1.2K invocations / 12 h | **Confirmed → fixed** |
| 5 | Course-category pages rebuilt every 5 min | `revalidate = 300` | **Confirmed → fixed** (daily + path refresh on save) |
| 6 | OG images uncached | `ImageResponse` default header in Next source; `/api/og/article` 359 invocations / 12 h | **Confirmed → fixed** |
| 7 | Data caches with hourly timers (`/events` lists, articles list, search) re-query per filter combination | `revalidate: 3600` in code | **Confirmed → fixed** (per-day key / tags) |
| 8 | Saving one event invalidated every event + registration page (shared tag) | `findPublishedEventBySlug` tagged `cms:events` | **Confirmed → fixed** (per-event tag) |
| 9 | Sitemap not refreshed for new articles/events/services; renamed article URL kept serving old page | Revalidation map | **Confirmed → fixed** |
| 10 | robots.txt blocked `/api/og/` (X/Twitter, LinkedIn previews honour robots.txt) | robots.ts | **Confirmed → fixed** |
| 11 | Filter/pagination URLs are a crawl trap (each a server render) | `/events?type=…`, `/gallery?…`, `/student-hub/articles?…` dynamic | **Fixed** (`Disallow: /*?`; canonicals already point to base pages) |
| 12 | `/events` is rendered per request (reads `?type=`) — 1.4K invocations / 12 h, 38 s CPU | Build table `ƒ` | **Open** — needs client-side filtering refactor (§6) |
| 13 | The proxy (middleware) matches every page request, only for maintenance mode | `src/proxy.ts` | **Unproven cost** — measure first (§7) |
| 14 | 3.9K AI-bot requests / 12 h | Vercel dashboard | **Policy decision** (§5) |
| 15 | Vercel Hobby is for non-commercial personal use; AFRS takes paid registrations | Vercel Hobby terms | **Risk** — see §8 |
| 16 | Missing `[slug]` pages answer HTTP 200 with the "not found" page ("soft 404"), site-wide — `loading.tsx` starts streaming before `notFound()` | Local production build: `/student-hub/articles/x`, `/services/x`, `/events/x` → 200 (pre-existing; pages show the 404 UI and `noindex`) | **Open** — SEO fix, separate change |

Not problems (checked): no cron jobs, Payload job queues or polling; no drafts/autosave
(so hook spam is impossible); hooks catch their own errors (a failed revalidation never
blocks a CMS save); registrations, users, visitor rows and private files are excluded
from revalidation; media writes don't happen in the background; CI and e2e use their own
throwaway databases.

### Misleading or ambiguous metrics

* **Neon monitoring "low connections / high cache hit"** is consistent with the diagnosis:
  the database is not busy, it is *awake*. Compute-hours = size × awake time, and short
  queries spread through the day keep it awake.
* **`/services/segments/_tree.segment` and `/courses/segments/_tree.segment`** are Next.js
  per-segment prefetch files written by ISR rebuilds — a symptom of the 10-minute timers,
  not application bugs.
* **ISR "write units" are 8 KB units**, so one page rebuild costs several units (HTML + RSC +
  segment files). Rebuild *count* is the lever.
* Neon's 97.49 CU-h means the compute was awake ≈390 h of a ≈720 h month (at 0.25 CU).

---

## 3. Root causes by resource

**Vercel ISR writes** — timer-driven rebuilds × crawler coverage (findings 1, 3, 5), plus
per-filter data-cache refreshes (7) and broad invalidation on event saves (8).

**Vercel Active CPU** — the same rebuilds, plus per-request rendering of registration
pages (4) and `/events` (12), OG image rendering (6), and visitor-tracking calls (2).

**Neon CU-hours** — wake-ups spread over 24 h: visitor rows from crawlers (2), rebuilds that
query the database (1, 3, 5 — several loaders on these pages are uncached), hourly
data-cache refills (7). Real traffic (registrations, admin work) is a small share.

---

## 4. Changes made (all in this repository, nothing deployed)

### 4.1 Date-dependent content without timed rebuilds
Event states (registration open, finished batch, popup eligibility) depend on *today*, which
is why timers were used. Pages now send each event's dates to the browser and a tiny hook
(`useClientNow`, hydration-safe via `useSyncExternalStore`) re-checks the state there. The
cached HTML stays valid indefinitely; it only needs rebuilding when content changes.

* `src/lib/events/schedule.ts` — pure, browser-safe date rules (moved from `mapEvent.ts`,
  re-exported there, identical logic).
* `src/lib/events/useClientNow.ts` — the hook.
* Event cards (`EventHubCard`), event page CTA (`EventRegisterCta`), registration page
  (`EventRegistrationGate`: shows "Registration closed" instead of a form the server would
  reject), exam-page batches, home "Upcoming Events" (`OpenEventsCarousel`) and home popups
  (`refreshHomePopupSlides`) all re-check in the browser.

### 4.2 Rebuild schedule (before → after)

| Page | Before | After |
|---|---|---|
| `/`, `/courses`, `/services`, `/student-hub`, `/courses/resource-persons` | 10 min | on save + daily |
| `/courses/education/[c]`, `/courses/training/[c]` (12) | 5 min | on save (by path) + daily |
| `/events/[slug]` | 1 h | on save only |
| `/student-hub/[exam]` | 1 h | on save + daily |
| `/events/[slug]/register` | every request | first visit, then on save |
| `/courses/resource-persons/[slug]` | every request | first visit, then on save + daily |

### 4.3 Caches
* Visitor count: per-day cache key (one read per day) instead of 600 s.
* `/events` listing data: per-day key instead of hourly; articles listing: tags only;
  search: tags + daily safety net.
* Event page/registration data tagged per event (`cms:event:<slug>`).

### 4.4 Revalidation map / hooks
* One deduplicated plan per save; slug renames refresh old **and** new URLs (events,
  services, articles).
* Course-section saves (programmes, categories, resource persons, catalog, registration
  form, events) refresh every course page by path — needed now that their timers are gone.
* New articles/events/services/programmes refresh `/sitemap.xml`.

### 4.5 Visitor tracking
* Server: crawler / script user agents (or none) get `204` **before any database query**.
* Browser: skips automated browsers; counts on first interaction or 10 s visible; one
  request in flight per tab (fixes a duplicate-row race).
* Response shape, cookie, localStorage key and count semantics unchanged.

### 4.6 OG images, robots.txt
* `/api/og/article`: `Cache-Control: public, max-age=86400, s-maxage=31536000,
  stale-while-revalidate=86400` (Vercel's CDN cache is per deployment, so a redesign shows
  after the next deploy).
* robots.txt: `Allow: /api/og/`; `Disallow: /*?`.

### 4.7 Test fix
* A test written on 28 Nov used an event dated 10 Dec 2026 and began failing after that
  date (it failed in the baseline). Its clock is now pinned.

---

## 5. Bot and API protection

* **Already in place:** rate limiting and same-origin checks on visitor tracking and
  submission APIs; Turnstile on forms; registration POST re-validates dates server-side.
* **AI crawlers (decision for you):** blocking *training* crawlers (GPTBot, CCBot,
  Bytespider, ClaudeBot, Applebot-Extended, Google-Extended token) reduces load without
  affecting Google/Bing ranking. Blocking *search* crawlers (OAI-SearchBot, PerplexityBot)
  removes AFRS from AI search answers. Recommendation: block training crawlers, allow
  search crawlers. Bytespider ignores robots.txt — use Vercel Firewall's managed "AI bots"
  rule or Cloudflare "Block AI bots" for it.
* **Do not** block Googlebot/Bingbot or the link-preview fetchers (facebookexternalhit,
  WhatsApp, Twitterbot, LinkedInBot).
* With Cloudflare in front (later): enable Bot Fight Mode, a rate-limit rule on
  `/api/*/submit` and `/api/visitors/track`, and cache rules for `/_next/static/*`.

---

## 6. Recommended next code steps (not done — ask before implementing)

1. **Make `/events` static** (biggest remaining invocation count): render all events,
   filter by `?type=` in the browser. Medium effort; changes the filter's implementation.
2. Same pattern for `/courses/events`, `/gallery`, `/student-hub/articles` filters.
3. Measure the proxy; if material, move maintenance mode to a build-time redirect.
4. Optionally `attachDatabasePool` (`@vercel/functions`) for connection hygiene on Fluid
   compute. Not a compute-hour fix (idle connections do not keep Neon awake).

### PostgreSQL connection guidance
* **Vercel:** `DATABASE_URL` = Neon **pooled** host (`-pooler`). Payload/Drizzle use unnamed
  statements, compatible with PgBouncer transaction mode.
* **Migrations / pg_dump:** direct host. `scripts/db.mjs` already converts automatically.
* Keep autoscaling **0.25 → 0.5 CU**: the working set is ≈50 MB; 2 CU only multiplies the
  cost of bursts.
* Do not add a custom pool configuration without evidence; defaults are fine at this load.

---

## 7. What to measure after deploying

Compare a full week before vs after:

| Metric | Where | Expect |
|---|---|---|
| Time-based revalidations | Vercel → Observability → ISR | ≈1.4K/12 h → tens |
| ISR write units / day | Vercel → Usage | large drop |
| `/events/[slug]/register`, `/api/og/article` invocations | Vercel → Functions | near zero |
| `/api/visitors/track` invocations | Vercel → Functions | drop; most remaining return 204 |
| New `site_visitors` rows per day | `SELECT created_at::date, count(*) …` | ≈real visitors; no night-time flat rate |
| Neon compute (CU-h/day) | Neon → Usage | substantial drop |
| Middleware/Proxy invocations & CPU | Vercel → Observability | decide on §6 step 3 |

The visitor counter will grow more slowly from now on — that is the bot inflation going away,
not a bug.

---

## 8. Hosting options (researched December 2026; verify prices on the day you buy)

| Option | Monthly cost | Fit for Next + Payload + Postgres | Quota / suspension risk | Ops effort |
|---|---|---|---|---|
| **A. Vercel Hobby + Neon Free (optimised)** | $0 | Good | Medium: limits are monthly caps; Hobby is **non-commercial use only** per Vercel's terms | Low |
| **B. Oracle Cloud Always Free (Arm)** | $0 | Good (sharp ships linux-arm64 binaries) | Medium-high: **allowance halved in 2026 to 2 OCPU / 12 GB**; idle reclamation; capacity not guaranteed | High (you run the server) |
| **C. Cloudflare (free) in front of any server** | $0 | Complements A/B/E (DNS, CDN, WAF, R2 backups) | — | Low |
| **D. Render / Railway free** | $0 | Poor | **Render free Postgres expires after 30 days**; services sleep after 15 min | Low |
| **E. Small VPS (Hetzner / DigitalOcean)** | ≈$6–14 + GST | Very good (persistent Postgres on the same box) | None (paid) | Medium |
| **F. Vercel Pro + Neon Launch** | $20 + usage (≈$25–35) | Best managed | Low | Lowest |

Verified facts used: Neon Free = 100 CU-h/month/project, 1 GB storage, 5 GB transfer,
scale-to-zero after 5 min with no active queries (fixed on Free), suspended until the next
period when exhausted; Launch $0.106/CU-h. Vercel Hobby = 4 h Active CPU, 200K ISR writes
(8 KB units); exceeding Hobby limits blocks the feature until 30 days pass. Oracle A1 free
allowance reduced to 2 OCPU / 12 GB (mid-2026; over-quota instances disabled). Render free
Postgres expires after 30 days, then is deleted after a 14-day grace period.
Estimates (not verified on a live order page): Hetzner small cloud servers ≈€5–8/month
after its 2026 price changes (Singapore availability and price vary); DigitalOcean Basic
2 GB ≈$12/month + 20 % for weekly backups; Indian GST 18 % applies to these services.

### Recommendation

1. **Now:** deploy these optimisations on Vercel + Neon and measure for 1–2 weeks (§7).
   This should restore headroom, but it does not remove the Hobby licensing risk.
2. **Permanent, if a small bill is acceptable (my choice):** one VPS in Asia (DigitalOcean
   Bangalore for lowest latency to Indian users, or Hetzner Singapore for lower cost) running
   Next + Payload + PostgreSQL behind Cloudflare's free plan; keep Cloudinary and Resend;
   nightly `pg_dump` to Cloudflare R2 (free 10 GB). Roughly ₹700–1,400/month including GST.
   No quotas to exhaust, predictable, and the app needs nothing Vercel-specific.
3. **If it must be $0:** the same stack on Oracle Always Free Arm (2 OCPU / 12 GB is
   plenty for this site), with off-site backups and Vercel + Neon kept as a cold standby —
   accepting that Oracle can change terms or reclaim capacity, as it did in 2026.

---

## 9. Backup and recovery (any option)

* Nightly `pg_dump --format=custom` → off-site object storage (R2/B2), 30-day retention.
* Monthly restore drill into a scratch database (`pnpm db:pull <file>` already supports
  restoring a dump locally and verifying row counts).
* Media already lives in Cloudinary (not on the server).
* Before any migration: a fresh dump, verified by restoring it.

## 10. Migration plan (do not start until §7 is measured and you approve)

1. Provision the server; harden SSH; install Node 22, PostgreSQL 17, Caddy (auto-HTTPS).
2. Restore the latest Neon dump into the server's PostgreSQL; run `payload migrate` (no-op
   if up to date); compare row counts against Neon.
3. Deploy the app with `next build` + `next start` under systemd (or Docker with
   `output: 'standalone'`) on a staging subdomain; point it at the server's database; test
   every flow (registration with payment proof, admin edits, emails, OG images, sitemap).
4. Move DNS to Cloudflare (proxied) with a low TTL, still pointing at Vercel.
5. Cut-over window: freeze CMS edits and registrations for ~15 min → final dump from Neon →
   restore → switch DNS to the server.
6. Keep Vercel + Neon untouched (read-only) for two weeks as rollback; then decommission.

No production database, DNS, Vercel or Neon setting has been changed by this work.
