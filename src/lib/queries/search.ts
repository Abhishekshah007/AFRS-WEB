import { unstable_cache } from 'next/cache'

import { SITE_CACHE_TAGS } from '@/lib/cache/siteCacheTags'
import { getPayloadClient } from '@/lib/payload'
import { logCmsError } from '@/lib/resilience/logger'
import type { Article, Event as AfrsEvent, Service } from '@/payload-types'
import type { Where } from 'payload'

const MIN_QUERY_LENGTH = 2

export function normalizeSearchQuery(query: string | null | undefined): string {
  return (query ?? '').trim()
}

export function isSearchQueryValid(query: string): boolean {
  return query.length >= MIN_QUERY_LENGTH
}

/**
 * OR clause for matching article title, author, or excerpt. The rich-text body is stored as
 * JSON, which Postgres cannot search with `contains` (it made every search fail).
 */
export function buildArticleSearchOrClause(query: string): Where {
  const term = query.trim()

  return {
    or: [
      { title: { contains: term } },
      { authorName: { contains: term } },
      { excerpt: { contains: term } },
    ],
  }
}

/** Published articles matching title, author, or excerpt. */
export function buildArticleSearchWhere(query: string): Where {
  return {
    and: [{ published: { equals: true } }, buildArticleSearchOrClause(query)],
  }
}

function buildEventSearchWhere(query: string): Where {
  return {
    and: [{ published: { equals: true } }, { title: { contains: query.trim() } }],
  }
}

function buildServiceSearchWhere(query: string): Where {
  return {
    and: [{ published: { equals: true } }, { title: { contains: query.trim() } }],
  }
}

export type SiteSearchResults = {
  articles: Article[]
  events: AfrsEvent[]
  services: Service[]
}

const CACHE_OPTIONS = {
  // Content saves clear the tags; the daily timer is only a safety net.
  revalidate: 86400,
}

// One cached search per content type. They throw on failure so an error is never cached.
const searchArticles = unstable_cache(
  async (query: string, limit: number) => {
    const payload = await getPayloadClient()
    const { docs } = await payload.find({
      collection: 'articles',
      where: buildArticleSearchWhere(query),
      sort: '-publishedDate',
      limit,
      depth: 0,
      overrideAccess: false,
    })
    return docs as Article[]
  },
  ['site-search-articles-v2'],
  { ...CACHE_OPTIONS, tags: [SITE_CACHE_TAGS.search, SITE_CACHE_TAGS.articles] },
)

const searchEvents = unstable_cache(
  async (query: string, limit: number) => {
    const payload = await getPayloadClient()
    const { docs } = await payload.find({
      collection: 'events',
      where: buildEventSearchWhere(query),
      limit,
      depth: 0,
      overrideAccess: false,
    })
    return docs as AfrsEvent[]
  },
  ['site-search-events-v2'],
  { ...CACHE_OPTIONS, tags: [SITE_CACHE_TAGS.search, SITE_CACHE_TAGS.events] },
)

const searchServices = unstable_cache(
  async (query: string, limit: number) => {
    const payload = await getPayloadClient()
    const { docs } = await payload.find({
      collection: 'services',
      where: buildServiceSearchWhere(query),
      limit,
      depth: 0,
      overrideAccess: false,
    })
    return docs as Service[]
  },
  ['site-search-services-v2'],
  { ...CACHE_OPTIONS, tags: [SITE_CACHE_TAGS.search, SITE_CACHE_TAGS.services] },
)

/** One failing content type must not hide the results of the others. */
async function orEmpty<T>(part: string, query: string, results: Promise<T[]>): Promise<T[]> {
  try {
    return await results
  } catch (error) {
    logCmsError('searchSiteContent', error, { part, query })
    return []
  }
}

export async function searchSiteContent(
  rawQuery: string,
  limits?: {
    articles?: number
    events?: number
    services?: number
  },
): Promise<SiteSearchResults> {
  const query = normalizeSearchQuery(rawQuery)
  if (!isSearchQueryValid(query)) return { articles: [], events: [], services: [] }

  const [articles, events, services] = await Promise.all([
    orEmpty('articles', query, searchArticles(query, limits?.articles ?? 8)),
    orEmpty('events', query, searchEvents(query, limits?.events ?? 5)),
    orEmpty('services', query, searchServices(query, limits?.services ?? 5)),
  ])

  return { articles, events, services }
}
