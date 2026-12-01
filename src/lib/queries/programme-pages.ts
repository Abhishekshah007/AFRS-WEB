import { cache } from 'react'

import { SITE_CACHE_TAGS } from '@/lib/cache/siteCacheTags'
import { cachedQuery } from '@/lib/cache/withSiteCache'
import { getPayloadClient } from '@/lib/payload'
import { logCmsError } from '@/lib/resilience/logger'
import { resolveEventType } from '@/lib/taxonomy'
import type { ProgrammesCatalog } from '@/payload-types'
import { DEFAULT_EVENTS_HUB_HERO, DEFAULT_EVENTS_PAGE_HERO } from '@/data/defaults/events-pages'

export { DEFAULT_EVENTS_HUB_HERO, DEFAULT_EVENTS_PAGE_HERO }

export type ArchiveRowConfig = {
  label: string
  nature?: 'national' | 'international'
  /** Empty = every event type. */
  eventTypeSlugs?: string[]
}

/**
 * Built-in Archive rows (used when Course site settings → Archive sidebar is empty).
 * Related types are grouped so e.g. "Professional Internship Program" counts as an
 * internship.
 */
export const DEFAULT_ARCHIVE_ROWS: ArchiveRowConfig[] = [
  { label: 'National Events', nature: 'national' },
  { label: 'International Events', nature: 'international' },
  { label: 'Workshops', eventTypeSlugs: ['workshop', 'professional-workshop-program'] },
  {
    label: 'Training Programs',
    eventTypeSlugs: [
      'training',
      'professional-training-program',
      'capsule-training-program',
      'police-training-program',
    ],
  },
  { label: 'Internships', eventTypeSlugs: ['internship', 'professional-internship-program'] },
  { label: 'Faculty Development Programs', eventTypeSlugs: ['fdp'] },
  { label: 'Conferences', eventTypeSlugs: ['conference'] },
]

const text = (value: string | null | undefined, fallback: string) => value?.trim() || fallback

/** Raw catalog query, cached across requests until the Programmes catalog is saved. */
const queryProgrammePagesCatalog = cachedQuery(
  'programme-pages-catalog',
  [SITE_CACHE_TAGS.courses, SITE_CACHE_TAGS.events],
  async () => {
    const payload = await getPayloadClient()
    return (await payload.findGlobal({
      slug: 'programmesCatalog',
      depth: 1,
      select: { archiveRows: true, eventsPage: true, eventsHub: true },
      overrideAccess: false,
    })) as ProgrammesCatalog
  },
)

/** Programmes catalog page copy (events heroes + archive rows) with built-in fallbacks. */
export const getProgrammePagesCopy = cache(async () => {
  let catalog: Partial<ProgrammesCatalog> = {}
  try {
    catalog = await queryProgrammePagesCatalog()
  } catch (error) {
    logCmsError('getProgrammePagesCopy', error)
  }

  const page = catalog.eventsPage
  const hub = catalog.eventsHub
  const archiveRows: ArchiveRowConfig[] = (catalog.archiveRows ?? [])
    .filter((row) => row.label?.trim())
    .map((row) => ({
      label: row.label.trim(),
      nature: row.nature === 'national' || row.nature === 'international' ? row.nature : undefined,
      eventTypeSlugs: (() => {
        const slug = resolveEventType(row.eventType)?.slug
        return slug ? [slug] : undefined
      })(),
    }))

  return {
    eventsPage: {
      eyebrow: text(page?.eyebrow, DEFAULT_EVENTS_PAGE_HERO.eyebrow),
      title: text(page?.title, DEFAULT_EVENTS_PAGE_HERO.title),
      subtitle: text(page?.subtitle, DEFAULT_EVENTS_PAGE_HERO.subtitle),
      primaryLabel: text(page?.primaryLabel, DEFAULT_EVENTS_PAGE_HERO.primaryLabel),
      primaryHref: text(page?.primaryHref, DEFAULT_EVENTS_PAGE_HERO.primaryHref),
      secondaryLabel: text(page?.secondaryLabel, DEFAULT_EVENTS_PAGE_HERO.secondaryLabel),
      secondaryHref: text(page?.secondaryHref, DEFAULT_EVENTS_PAGE_HERO.secondaryHref),
    },
    eventsHub: {
      eyebrow: text(hub?.eyebrow, DEFAULT_EVENTS_HUB_HERO.eyebrow),
      title: text(hub?.title, DEFAULT_EVENTS_HUB_HERO.title),
      description: text(hub?.description, DEFAULT_EVENTS_HUB_HERO.description),
    },
    /** Empty means "use the built-in five rows". */
    archiveRows,
  }
})

/** Link to the completed-events archive filtered like an archive row. */
export function archiveRowHref(row: ArchiveRowConfig): string {
  const params = new URLSearchParams({ schedule: 'completed' })
  if (row.nature) params.set('nature', row.nature)
  if (row.eventTypeSlugs?.length) params.set('type', row.eventTypeSlugs.join(','))
  return `/courses/events?${params.toString()}`
}
