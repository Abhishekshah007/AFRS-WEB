import { cache } from 'react'

import { SITE_CACHE_TAGS } from '@/lib/cache/siteCacheTags'
import { cachedQuery, utcDayKey } from '@/lib/cache/withSiteCache'
import { getPayloadClient } from '@/lib/payload'
import { logCmsError } from '@/lib/resilience/logger'
import { resolveTotalVisitors } from '@/lib/site/totalVisitors'
import type { SiteSetting } from '@/payload-types'

/**
 * Unique-visitor count, read at most once per day. It used to be cached for 600 seconds,
 * and Next applies the shortest cache time on a page to the WHOLE page — so Home, Courses,
 * Services and Student Hub were rebuilt every 10 minutes (ISR writes + a database wake-up
 * each time) just to refresh this number. The browser still bumps the counter live when a
 * new visitor is counted (VisitorTracker).
 */
const countUniqueVisitors = cachedQuery('site-unique-visitor-count', [], async (_day: string) => {
  const payload = await getPayloadClient()
  // Counting only; individual visitor rows stay private (collection denies public reads).
  const { totalDocs } = await payload.count({ collection: 'siteVisitors', overrideAccess: true })
  return totalDocs
})

/** The "starting total" setting, cached until Site settings are saved. */
const querySiteVisitorSettings = cachedQuery('site-visitor-settings', [SITE_CACHE_TAGS.layout], async () => {
  const payload = await getPayloadClient()
  return (await payload.findGlobal({
    slug: 'siteSettings',
    depth: 0,
    select: { totalVisitors: true },
    overrideAccess: false,
  })) as Pick<SiteSetting, 'totalVisitors'>
})

/**
 * Full visitor total for server rendering: the starting number from Site identity plus
 * every unique browser counted since. Rendering this on the server keeps the counter
 * correct even when the browser's live update (/api/visitors/track) is blocked.
 */
export const getSiteVisitorTotal = cache(
  async (siteSettings?: Pick<SiteSetting, 'totalVisitors'> | null): Promise<number> => {
    try {
      const settings = siteSettings ?? (await querySiteVisitorSettings())
      return resolveTotalVisitors(settings) + (await countUniqueVisitors(utcDayKey()))
    } catch (error) {
      logCmsError('getSiteVisitorTotal', error)
      return resolveTotalVisitors(siteSettings)
    }
  },
)
