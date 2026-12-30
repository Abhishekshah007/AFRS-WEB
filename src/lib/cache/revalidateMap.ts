import { COURSES_IN_INDIA_PATH, SERVICES_IN_INDIA_PATH } from '@/lib/seo/searchTitles'
import { SITE_CACHE_TAGS, eventCacheTag, type SiteCacheTag } from '@/lib/cache/siteCacheTags'

export type RevalidatePlan = {
  paths: string[]
  tags: SiteCacheTag[]
  /** When true, invalidates the shared frontend layout (header, footer, nav). */
  layout?: boolean
}

const LAYOUT_PATH = '/'

function plan(paths: string[], tags: SiteCacheTag[], layout = false): RevalidatePlan {
  return { paths, tags, layout }
}

function serviceDetailPath(slug: unknown): string | undefined {
  return typeof slug === 'string' && slug.trim() ? `/services/${slug.trim()}` : undefined
}

function eventDetailPath(slug: unknown): string | undefined {
  return typeof slug === 'string' && slug.trim() ? `/events/${slug.trim()}` : undefined
}

function articleDetailPath(slug: unknown): string | undefined {
  return typeof slug === 'string' && slug.trim()
    ? `/student-hub/articles/${slug.trim()}`
    : undefined
}

/**
 * Every page in the courses section. Several of them read programmes / events without the
 * data cache, so a path refresh is what keeps them correct (they no longer rebuild on a
 * 5- or 10-minute timer).
 */
const COURSE_PAGES = [
  '/courses',
  COURSES_IN_INDIA_PATH,
  '/courses/education',
  '/courses/training',
  '/courses/education/[category]',
  '/courses/training/[category]',
  '/courses/register',
  '/courses/resource-persons',
  '/courses/resource-persons/[slug]',
]

/** Slugs of a document before and after the save (both URLs must refresh on a rename). */
function slugsOf(doc?: Record<string, unknown> | null, previousDoc?: Record<string, unknown> | null) {
  return [...new Set([doc?.slug, previousDoc?.slug])].filter(
    (value): value is string => typeof value === 'string' && value.trim().length > 0,
  )
}

/**
 * Paths and cache tags to refresh when a collection document changes. Pass `previousDoc`
 * on updates so a slug change refreshes the old URL too (one deduplicated plan).
 */
export function revalidatePlanForCollection(
  slug: string,
  doc?: Record<string, unknown> | null,
  previousDoc?: Record<string, unknown> | null,
): RevalidatePlan | null {
  switch (slug) {
    case 'notices':
      return plan(['/', '/notices'], [SITE_CACHE_TAGS.home, SITE_CACHE_TAGS.notices])
    case 'services': {
      const paths = ['/services', SERVICES_IN_INDIA_PATH, '/sitemap.xml']
      for (const value of slugsOf(doc, previousDoc)) paths.push(serviceDetailPath(value)!)
      return plan(paths, [SITE_CACHE_TAGS.services, SITE_CACHE_TAGS.search])
    }
    case 'scientists':
      return plan(['/', '/services'], [SITE_CACHE_TAGS.home, SITE_CACHE_TAGS.services])
    case 'testimonials':
      return plan(['/', '/services'], [SITE_CACHE_TAGS.home, SITE_CACHE_TAGS.services])
    case 'events': {
      // Exam pages list linked events as batches; course pages show event tabs.
      const paths = ['/events', '/courses/events', '/', '/student-hub/[exam]', '/sitemap.xml', ...COURSE_PAGES]
      const tags: SiteCacheTag[] = [SITE_CACHE_TAGS.events, SITE_CACHE_TAGS.home, SITE_CACHE_TAGS.courses]
      for (const value of slugsOf(doc, previousDoc)) {
        paths.push(eventDetailPath(value)!, `${eventDetailPath(value)}/register`)
        tags.push(eventCacheTag(value))
      }
      return plan(paths, tags)
    }
    case 'articleCategories':
      return plan(
        ['/student-hub/articles', '/student-hub/articles/[slug]', '/'],
        [SITE_CACHE_TAGS.articles, SITE_CACHE_TAGS.studentHub, SITE_CACHE_TAGS.search],
      )
    case 'eventTypes':
      // Type labels appear on every event page, so all of them refresh (by path).
      return plan(
        ['/events', '/courses/events', '/events/[slug]', '/events/[slug]/register', '/', ...COURSE_PAGES],
        [SITE_CACHE_TAGS.events, SITE_CACHE_TAGS.home, SITE_CACHE_TAGS.courses],
      )
    case 'examPrepPages':
      return plan(['/student-hub', '/student-hub/[exam]', '/sitemap.xml'], [SITE_CACHE_TAGS.studentHub])
    case 'articles': {
      const paths = ['/student-hub/articles', '/articles', '/sitemap.xml']
      for (const value of slugsOf(doc, previousDoc)) paths.push(articleDetailPath(value)!)
      return plan(paths, [SITE_CACHE_TAGS.articles, SITE_CACHE_TAGS.studentHub, SITE_CACHE_TAGS.search])
    }
    case 'galleryItems':
      return plan(['/gallery', '/services', '/student-hub/[exam]'], [SITE_CACHE_TAGS.gallery, SITE_CACHE_TAGS.services])
    case 'impactStats':
      return plan(['/', '/about'], [SITE_CACHE_TAGS.home, SITE_CACHE_TAGS.about])
    case 'partnersLogo':
    case 'sitePopups':
      return plan(['/'], [SITE_CACHE_TAGS.home])
    case 'aboutCertifications':
    case 'founders':
      return plan(['/about'], [SITE_CACHE_TAGS.about])
    case 'resourcePersons':
      return plan([...COURSE_PAGES, '/sitemap.xml'], [SITE_CACHE_TAGS.courses])
    case 'programmeCategories':
    case 'programmes':
      return plan([...COURSE_PAGES, '/sitemap.xml'], [SITE_CACHE_TAGS.courses])
    case 'media':
      return plan(
        ['/', '/services', '/about', '/gallery'],
        [SITE_CACHE_TAGS.all, SITE_CACHE_TAGS.layout],
        true,
      )
    default:
      return null
  }
}

/** Paths and cache tags to refresh when a global is saved. */
export function revalidatePlanForGlobal(slug: string): RevalidatePlan | null {
  switch (slug) {
    case 'homePage':
      return plan(['/'], [SITE_CACHE_TAGS.home])
    case 'aboutPage':
      return plan(['/about'], [SITE_CACHE_TAGS.about])
    case 'servicesPage':
      return plan(['/services'], [SITE_CACHE_TAGS.services])
    case 'legalPages':
      return plan(['/privacy', '/terms'], [])
    case 'siteSettings':
    case 'headerSettings':
    case 'footerSettings':
      return plan([LAYOUT_PATH], [SITE_CACHE_TAGS.layout], true)
    case 'programmesCatalog':
    case 'registrationForm':
      // The registration form's settings are used by every event registration page too.
      return plan(
        [...COURSE_PAGES, '/courses/events', '/events', '/events/[slug]/register'],
        [SITE_CACHE_TAGS.courses],
      )
    case 'studentHubContent':
      return plan(
        ['/student-hub', '/student-hub/[exam]', '/student-hub/career-guidance'],
        [SITE_CACHE_TAGS.studentHub],
      )
    default:
      return null
  }
}
