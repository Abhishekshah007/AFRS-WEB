import type { Metadata } from 'next'
import { cache } from 'react'

import { resolveMediaUrlOptional, richTextToPlain } from '@/lib/cms'
import { eventCacheTag } from '@/lib/cache/siteCacheTags'
import { cachedQuery } from '@/lib/cache/withSiteCache'
import { getPayloadClient } from '@/lib/payload'
import { buildPageMetadata, optimizePosterSocialImage } from '@/lib/seo/metadata'
import { clipMeta } from '@/lib/seo/site'
import type { Event as AfrsEvent, Media } from '@/payload-types'

async function queryPublishedEventBySlug(slug: string) {
  const payload = await getPayloadClient()
  const result = await payload.find({
    collection: 'events',
    where: { slug: { equals: slug }, published: { equals: true } },
    limit: 1,
    depth: 1,
    overrideAccess: false,
  })
  return (result.docs[0] as AfrsEvent | undefined) ?? null
}

/**
 * The event for an event page, its /register page and their metadata. Cached across
 * requests and tagged with THIS event only, so saving one event refreshes just its own
 * pages (event types and files still refresh all of them via paths / the 'cms' tag).
 * Registration state is re-checked in the browser, so no timed rebuild is needed.
 * React cache dedupes within one render.
 */
export const findPublishedEventBySlug = cache((slug: string) =>
  cachedQuery('published-event-by-slug', [eventCacheTag(slug)], queryPublishedEventBySlug)(slug),
)

/**
 * Share/SEO metadata for an event URL. Used by both the event page and its /register
 * page, so a shared registration link shows the event poster and title (WhatsApp,
 * Facebook, LinkedIn) instead of the site-wide AFRS logo.
 */
export function eventShareMetadata(
  evt: AfrsEvent,
  { path, titlePrefix, index = true }: { path: string; titlePrefix?: string; index?: boolean },
): Metadata {
  const banner = resolveMediaUrlOptional(evt.banner as number | Media | null | undefined)
  return buildPageMetadata({
    title: titlePrefix ? `${titlePrefix}${evt.title}` : evt.title,
    description: clipMeta(evt.excerpt || richTextToPlain(evt.description, 160) || evt.title, 160),
    path,
    image: banner ? optimizePosterSocialImage(banner) : undefined,
    index,
  })
}
