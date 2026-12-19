/** Next.js cache tags for CMS-driven frontend data. Invalidate via revalidateTag on save. */
export const SITE_CACHE_TAGS = {
  all: 'cms',
  layout: 'cms:layout',
  home: 'cms:home',
  notices: 'cms:notices',
  services: 'cms:services',
  about: 'cms:about',
  events: 'cms:events',
  courses: 'cms:courses',
  studentHub: 'cms:student-hub',
  gallery: 'cms:gallery',
  articles: 'cms:articles',
  search: 'cms:search',
} as const

/** Tag for one event's own pages (event page + registration page). */
export type EventCacheTag = `cms:event:${string}`

export type SiteCacheTag = (typeof SITE_CACHE_TAGS)[keyof typeof SITE_CACHE_TAGS] | EventCacheTag

/**
 * Saving one event refreshes only that event's page and registration page (plus the
 * shared lists via SITE_CACHE_TAGS.events), instead of every event page on the site.
 */
export function eventCacheTag(slug: string): EventCacheTag {
  return `cms:event:${slug.trim()}`
}
