import { unstable_cache } from 'next/cache'

import { SITE_CACHE_TAGS, type SiteCacheTag } from '@/lib/cache/siteCacheTags'

/** Wrap a CMS loader with Next.js data cache + tags (invalidate on admin save). */
export function withSiteCache<T>(
  cacheKey: string,
  tags: SiteCacheTag[],
  loader: () => Promise<T>,
): () => Promise<T> {
  return unstable_cache(loader, [cacheKey], {
    tags: [...tags],
    revalidate: false,
  })
}

/**
 * Today's date in UTC ("2026-12-08"). Pass it as a `cachedQuery` argument when the result
 * depends on the date (upcoming / open / finished): a new day starts a new cache entry, so
 * the database is read once per day instead of on every hourly page refresh. Event rules
 * (mapEvent, isEventRegistrationOpen) also switch at UTC midnight.
 */
export function utcDayKey(now = new Date()): string {
  return now.toISOString().slice(0, 10)
}

/**
 * Persistent cache for a CMS *query* that takes arguments (filters, slugs, ids). The
 * arguments are part of the cache key, so each filter combination is cached separately.
 *
 * Why: pages that read `searchParams` render on every request. Without this, every visit
 * — including bots and link previews — queries the database and keeps the Neon compute
 * awake (5 minutes per hit), which used up the monthly compute allowance.
 *
 * Entries are cleared when an admin save invalidates one of `tags` (see revalidateMap),
 * or after `revalidate` seconds for date-dependent queries.
 *
 * Wrap the raw query that THROWS on failure, not a loader that swallows errors and returns
 * fallbacks — otherwise a database outage would cache the fallback content.
 */
export function cachedQuery<Args extends unknown[], T>(
  cacheKey: string,
  tags: SiteCacheTag[],
  query: (..._args: Args) => Promise<T>,
  { revalidate = false }: { revalidate?: number | false } = {},
): (..._args: Args) => Promise<T> {
  return unstable_cache(query, [cacheKey], {
    tags: [...new Set<SiteCacheTag>([...tags, SITE_CACHE_TAGS.all])],
    revalidate,
  })
}
