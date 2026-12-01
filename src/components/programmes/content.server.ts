import type { GalleryThumb, HubEventCard, ResourcePerson } from '@/components/programmes/types'
import { defaultGallery, defaultHubEvents, defaultResourcePersons, trainingChecklist } from '@/components/programmes/content'
import { SITE_CACHE_TAGS } from '@/lib/cache/siteCacheTags'
import { cachedQuery } from '@/lib/cache/withSiteCache'
import { getPayloadClient } from '@/lib/payload'
import { resolveMediaUrl } from '@/lib/cms'
import type { Media } from '@/payload-types'

type ProgrammesCatalogContent = {
  trainingChecklist?: Array<{ item?: string | null }>
  fallbackHubEvents?: HubEventCard[]
  fallbackResourcePersons?: Array<Pick<ResourcePerson, 'name' | 'title' | 'initials'>>
  fallbackGallery?: Array<{ image?: number | Media | null; alt?: string | null }>
}

/** Cached across requests until the Programmes catalog is saved. */
const queryCatalogGlobal = cachedQuery('programmes-catalog-fallbacks', [SITE_CACHE_TAGS.courses], async () => {
  const payload = await getPayloadClient()
  return (await payload.findGlobal({
    slug: 'programmesCatalog',
    depth: 1,
    select: {
      trainingChecklist: true,
      fallbackHubEvents: true,
      fallbackResourcePersons: true,
      fallbackGallery: true,
    },
    overrideAccess: false,
  })) as ProgrammesCatalogContent
})

async function readCatalogGlobal(): Promise<ProgrammesCatalogContent | null> {
  try {
    return await queryCatalogGlobal()
  } catch (error) {
    console.error('[programmes/content.server] Unable to load programmesCatalog global', error)
    return null
  }
}

export async function getTrainingChecklist() {
  const global = await readCatalogGlobal()
  const items = global?.trainingChecklist?.map((x) => x.item?.trim()).filter((x): x is string => Boolean(x))
  if (items?.length) return items
  return trainingChecklist
}

export async function getDefaultHubEvents() {
  const global = await readCatalogGlobal()
  if (global?.fallbackHubEvents?.length) return global.fallbackHubEvents
  return defaultHubEvents
}

export async function getDefaultResourcePersons() {
  const global = await readCatalogGlobal()
  if (global?.fallbackResourcePersons?.length) {
    return global.fallbackResourcePersons.map((p, i) => ({
      id: String(i + 1),
      name: p.name,
      title: p.title,
      initials: p.initials,
    }))
  }
  return defaultResourcePersons
}

export async function getDefaultGallery() {
  const global = await readCatalogGlobal()
  if (global?.fallbackGallery?.length) {
    const items: GalleryThumb[] = global.fallbackGallery.map((g, i) => ({
      id: `g${i + 1}`,
      src: resolveMediaUrl(
        g.image as number | Media | null | undefined,
        defaultGallery[i % defaultGallery.length]?.src || defaultGallery[0].src,
      ),
      alt: g.alt || `Gallery image ${i + 1}`,
    }))
    if (items.length) return items
  }
  return defaultGallery
}
