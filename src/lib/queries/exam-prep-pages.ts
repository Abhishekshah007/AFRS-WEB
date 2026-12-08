import { cache } from 'react'

import { isEventCompleted, mapEventToHubCard } from '@/components/programmes/mapEvent'
import type { HubEventCard } from '@/components/programmes/types'
import type { GallerySlide } from '@/components/service-detail/types'
import type { ExamPrepCardData } from '@/components/student-hub/types'
import type { UgcNetPageContent } from '@/components/student-hub/ugc-net/types'
import { defaultExamPrep, defaultUgcNetAchievers } from '@/data/defaults/student-hub/content'
import { defaultCuetAchievers, defaultCuetPageContent } from '@/data/defaults/student-hub/cuet'
import { defaultFactAchievers, defaultFactPageContent } from '@/data/defaults/student-hub/fact'
import { defaultUgcNetPageContent } from '@/data/defaults/student-hub/ugc-net'
import { resolveMediaUrlOptional } from '@/lib/cms'
import { SITE_CACHE_TAGS } from '@/lib/cache/siteCacheTags'
import { cachedQuery } from '@/lib/cache/withSiteCache'
import { getPayloadClient } from '@/lib/payload'
import { buildExamPrepPageContent } from '@/lib/queries/exam-prep-page'
import { galleryItemsToSlides, getPublishedGallerySlides } from '@/lib/queries/gallery'
import { isEventRegistrationOpen } from '@/lib/registration/isEventRegistrationOpen'
import { logCmsError } from '@/lib/resilience/logger'
import { getSiteUrl } from '@/lib/seo/site'
import type {
  Event as AfrsEvent,
  ExamPrepPage,
  GalleryItem,
  Media,
  Programme,
  ProgrammeCategory,
} from '@/payload-types'

export type ExamPrepAchiever = { id: string; name: string; title: string; photoUrl: string }

export type ExamPrepPageData = {
  slug: string
  title: string
  content: UgcNetPageContent
  heroImage?: { url: string; alt: string }
  /** Where every "Register" button points. */
  registration: { href: string; external: boolean }
  batches: HubEventCard[]
  achievers: ExamPrepAchiever[]
  gallerySlides: GallerySlide[]
  meta: { title: string; description: string; image?: string }
}

/** Section-free content: a new exam starts empty and its empty sections stay hidden. */
const EMPTY_CONTENT: UgcNetPageContent = {
  heroEyebrow: '', heroTitlePrefix: '', heroTitleHighlight: '', heroDescription: '',
  heroCtaLabel: 'Register Now', heroMetricEyebrow: '', heroMetricValue: '',
  overviewTitle: '', overviewSubtitle: '', overviewDescription: '', overviewBody: '',
  whyChooseTitle: '', whyChooseItems: [], programmeTitle: '', paperOneTitle: '',
  paperOneDescription: '', paperTwoTitle: '', paperTwoDescription: '', benefitsTitle: '',
  benefits: [], learningTitle: '', learningFlow: '', learningSteps: [], audienceTitle: '',
  audienceItems: [], audienceNote: '', featuresTitle: '', features: [], batchTitle: '',
  batchDetails: [], batchCtaLabel: 'Register Now', registrationTitle: '', registrationSteps: [],
  facultyTitle: '', facultyDescription: '', resourcesTitle: '', resourceItems: [],
  supportTitle: '', supportDescription: '', faqTitle: 'Frequently Asked Questions', faqs: [],
  bottomCtaTitle: '', bottomCtaDescription: '', bottomCtaTagline: '',
  bottomCtaPrimaryLabel: 'Register Now', bottomCtaSecondaryLabel: 'View Batch Details',
  bottomCtaContactLabel: 'Contact Us', achieversEyebrow: '', achieversTitle: '',
  statsValue: '', statsDescription: '', quickNav: [],
}

/**
 * The three original exams, kept in code only as a safety net: shown if the CMS has no
 * exam records yet (before the 20261128_130000 migration) or cannot be reached.
 */
export const BUILT_IN_EXAMS: Record<
  string,
  {
    title: string
    content: UgcNetPageContent
    achievers: { name: string; title?: string }[]
    card: ExamPrepCardData
    meta: { title: string; description: string }
  }
> = {
  'ugc-net': {
    title: 'UGC NET-JRF Coaching',
    content: defaultUgcNetPageContent,
    achievers: defaultUgcNetAchievers,
    card: defaultExamPrep[0],
    meta: {
      title: 'UGC NET Forensic Science Coaching',
      description:
        'UGC NET-JRF Forensic Science coaching with topic-wise notes, previous-year analysis, mock tests and mentor support.',
    },
  },
  fact: {
    title: 'FACT',
    content: defaultFactPageContent,
    achievers: defaultFactAchievers,
    card: defaultExamPrep[1],
    meta: {
      title: 'FACT Forensic Aptitude Test Preparation',
      description:
        'Preparation support for the Forensic Aptitude and Caliber Test (FACT), including practice modules and guided learning.',
    },
  },
  cuet: {
    title: 'CUET UG/PG',
    content: defaultCuetPageContent,
    achievers: defaultCuetAchievers,
    card: defaultExamPrep[2],
    meta: {
      title: 'CUET Forensic Science Preparation',
      description:
        'CUET UG/PG forensic science preparation: domain knowledge, previous-year patterns, mock tests and guided practice.',
    },
  },
}

export function examPrepPath(slug: string): string {
  return `/student-hub/${slug}`
}

function isExternal(href: string): boolean {
  if (!/^https?:\/\//i.test(href)) return false
  try {
    return new URL(href).host !== new URL(getSiteUrl()).host
  } catch {
    return true
  }
}

function programmeRegistrationHref(programme: Programme): string {
  const eventSlug = programme.eventSlug?.trim()
  if (eventSlug && /^[a-z0-9]+(?:-[a-z0-9]+)*$/i.test(eventSlug)) return `/events/${eventSlug}`
  const category =
    programme.category && typeof programme.category === 'object'
      ? (programme.category as ProgrammeCategory)
      : null
  const params = new URLSearchParams({
    type: category?.kind ?? 'education',
    ...(category?.slug ? { categorySlug: category.slug } : {}),
    categoryTitle: category?.title ?? '',
    programmeId: programme.programmeId,
    programmeTitle: programme.title,
    duration: programme.duration,
    mode: programme.mode,
  })
  return `/courses/register?${params.toString()}`
}

/** The single target used by the hero, batch and bottom "Register" buttons. */
export function resolveRegistrationLink(doc: Partial<ExamPrepPage>): {
  href: string
  external: boolean
} {
  const section = { href: '#register', external: false }
  switch (doc.registrationLinkType) {
    case 'event': {
      const evt = doc.registrationEvent
      if (!evt || typeof evt !== 'object' || !evt.slug) return section
      const open = isEventRegistrationOpen(evt as AfrsEvent)
      return { href: open ? `/events/${evt.slug}/register` : `/events/${evt.slug}`, external: false }
    }
    case 'programme': {
      const programme = doc.registrationProgramme
      if (!programme || typeof programme !== 'object') return section
      return { href: programmeRegistrationHref(programme as Programme), external: false }
    }
    case 'url': {
      const href = doc.registrationUrl?.trim()
      return href ? { href, external: isExternal(href) } : section
    }
    default:
      return section
  }
}

/** Upcoming and ongoing linked events, soonest first; finished ones drop off automatically. */
export function activeBatches(events: ExamPrepPage['batches'], now = new Date()): HubEventCard[] {
  return (events ?? [])
    .filter((evt): evt is AfrsEvent => typeof evt === 'object' && evt !== null)
    .filter((evt) => evt.published !== false && !isEventCompleted(evt, now))
    .sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime())
    .map((evt, index) => mapEventToHubCard(evt, index))
}

function withBatchesNav(content: UgcNetPageContent, hasBatches: boolean): UgcNetPageContent {
  if (!hasBatches || content.quickNav.some((item) => item.href === '#batches')) return content
  return { ...content, quickNav: [{ label: 'Upcoming Batches', href: '#batches' }, ...content.quickNav] }
}

function mapAchievers(doc: ExamPrepPage): ExamPrepAchiever[] {
  return (doc.achievers ?? [])
    .filter((achiever) => achiever.name?.trim())
    .map((achiever, index) => ({
      id: achiever.id ?? `${doc.slug}-${index}`,
      name: achiever.name.trim(),
      title: achiever.title?.trim() ?? '',
      photoUrl: resolveMediaUrlOptional(achiever.photo as number | Media | null | undefined) ?? '',
    }))
}

/**
 * Exam records with their linked batches (events), gallery and media. Cached across
 * requests until an exam page, event, gallery album or file is saved; which batches are
 * upcoming/finished is worked out per page render, so the cache never goes stale by date.
 */
const queryPublishedExamPages = cachedQuery(
  'published-exam-pages',
  [SITE_CACHE_TAGS.studentHub, SITE_CACHE_TAGS.events, SITE_CACHE_TAGS.gallery],
  async () => {
    const payload = await getPayloadClient()
    const { docs } = await payload.find({
      collection: 'examPrepPages',
      where: { published: { equals: true } },
      sort: 'order',
      limit: 100,
      depth: 2,
      overrideAccess: false,
    })
    return docs as ExamPrepPage[]
  },
)

const findPublishedExamPages = cache(async (): Promise<ExamPrepPage[] | null> => {
  try {
    return await queryPublishedExamPages()
  } catch (error) {
    logCmsError('findPublishedExamPages', error)
    return null
  }
})

/** True once exam records exist in the CMS (any status), i.e. after the migration. */
const cmsHasExamPages = cache(async (): Promise<boolean | null> => {
  try {
    const payload = await getPayloadClient()
    const { totalDocs } = await payload.count({ collection: 'examPrepPages', overrideAccess: true })
    return totalDocs > 0
  } catch {
    return null
  }
})

async function buildFromCms(doc: ExamPrepPage): Promise<ExamPrepPageData> {
  const batches = activeBatches(doc.batches)
  const content = withBatchesNav(buildExamPrepPageContent(EMPTY_CONTENT, doc as never), batches.length > 0)
  const heroUrl = resolveMediaUrlOptional(doc.heroImage as number | Media | null | undefined)
  const pickedGallery = (doc.galleryItems ?? []).filter(
    (item): item is GalleryItem => typeof item === 'object' && item !== null,
  )
  const title = doc.title
  return {
    slug: doc.slug,
    title,
    content,
    heroImage: heroUrl
      ? { url: heroUrl, alt: (doc.heroImage as Media | undefined)?.alt || title }
      : undefined,
    registration: resolveRegistrationLink(doc),
    batches,
    achievers: mapAchievers(doc),
    gallerySlides: pickedGallery.length
      ? galleryItemsToSlides(pickedGallery)
      : await getPublishedGallerySlides(),
    meta: {
      title: doc.metaTitle?.trim() || title,
      description:
        doc.metaDescription?.trim() || content.heroDescription || doc.cardDescription || title,
      image: heroUrl,
    },
  }
}

async function buildFromBuiltIn(slug: string): Promise<ExamPrepPageData | null> {
  const builtIn = BUILT_IN_EXAMS[slug]
  if (!builtIn) return null
  return {
    slug,
    title: builtIn.title,
    content: buildExamPrepPageContent(builtIn.content, null),
    registration: { href: '#register', external: false },
    batches: [],
    achievers: builtIn.achievers.map((achiever, index) => ({
      id: `${slug}-d-${index}`,
      name: achiever.name,
      title: achiever.title ?? '',
      photoUrl: '',
    })),
    gallerySlides: await getPublishedGallerySlides(),
    meta: builtIn.meta,
  }
}

/** Page data for /student-hub/<slug>, or null for 404. */
export async function getExamPrepPage(slug: string): Promise<ExamPrepPageData | null> {
  const pages = await findPublishedExamPages()
  const doc = pages?.find((page) => page.slug === slug)
  if (doc) return buildFromCms(doc)

  // Built-in copy only before exam records exist (or if the CMS is unreachable). Once
  // they exist, an unpublished or deleted exam is a 404, as editors expect.
  const hasRecords = await cmsHasExamPages()
  return hasRecords ? null : buildFromBuiltIn(slug)
}

/** Slugs for static generation and the sitemap. */
export async function listExamPrepSlugs(): Promise<string[]> {
  const pages = await findPublishedExamPages()
  if (pages && (pages.length > 0 || (await cmsHasExamPages()))) return pages.map((page) => page.slug)
  return Object.keys(BUILT_IN_EXAMS)
}

/** Cards for the "Exam excellence" section of the Student Hub page. */
export async function getExamPrepCards(): Promise<ExamPrepCardData[]> {
  const pages = await findPublishedExamPages()
  if (!pages || (pages.length === 0 && !(await cmsHasExamPages()))) return defaultExamPrep
  return pages.map((page) => ({
    id: page.slug,
    badge: page.cardBadge?.trim() || 'Exam Preparation',
    title: page.title,
    subtitle: page.cardSubtitle?.trim() || '',
    description: page.cardDescription?.trim() || page.heroDescription?.trim() || '',
    ctaLabel: page.cardCtaLabel?.trim() || 'View Preparation Resources',
    href: examPrepPath(page.slug),
    watermark: page.cardWatermark?.trim() || '🎓',
  }))
}
