import { notFound } from 'next/navigation'
import { resolveMediaUrl } from '@/lib/cms'
import { albumCoverMedia, albumDateLabel, albumPhotos } from '@/lib/gallery/albums'
import { GalleryAlbumGrid, type GalleryAlbumCard } from '@/components/gallery/GalleryAlbumGrid'
import { PageHero } from '@/components/marketing/PageHero'
import { buildPageMetadata } from '@/lib/seo/metadata'
import type { Metadata } from 'next'
import {
  GalleryCategoryNav,
  parseGalleryPageCategory,
} from '@/components/gallery/GalleryCategoryNav'
import { getGalleryPageItems, resolvePublishedServiceBySlug } from '@/lib/queries/gallery'
import {
  GALLERY_BRANDS,
  galleryCategoryLabel,
  isGalleryBrand,
  parseGalleryServiceSlug,
} from '@/lib/gallery/constants'

export const metadata: Metadata = buildPageMetadata({
  title: 'AFRS Gallery',
  description:
    'Photographs from AFRS laboratories, forensic training sessions, workshops and research activities.',
  path: '/gallery',
})

import { FALLBACK_BANNER_IMAGE } from '@/lib/constants/assets'

type Props = {
  searchParams: Promise<{ category?: string; brand?: string; service?: string }>
}

function brandLabel(brand: string): string {
  return GALLERY_BRANDS.find((item) => item.value === brand)?.label ?? brand.toUpperCase()
}

export default async function GalleryPage({ searchParams }: Props) {
  const { category: categoryParam, brand: brandParam, service: serviceParam } = await searchParams
  const activeCategory = parseGalleryPageCategory(categoryParam)
  const serviceSlug = parseGalleryServiceSlug(serviceParam)
  const service = serviceSlug ? await resolvePublishedServiceBySlug(serviceSlug) : null

  if (serviceSlug && !service) notFound()

  const activeBrand = service ? 'afsl' : isGalleryBrand(brandParam) ? brandParam : 'afrs'

  const docs = await getGalleryPageItems({
    brand: activeBrand,
    category: activeCategory === 'all' ? undefined : activeCategory,
    serviceId: service?.id,
  })

  const albums: GalleryAlbumCard[] = docs.flatMap((doc) => {
    const photos = albumPhotos(doc)
    if (!photos.length) return []
    const coverSrc = resolveMediaUrl(albumCoverMedia(doc), photos[0].src || FALLBACK_BANNER_IMAGE)
    return [
      {
        id: String(doc.id),
        title: doc.title,
        caption: doc.label ?? undefined,
        location: doc.location ?? undefined,
        dateLabel: albumDateLabel(doc.eventDate),
        year: doc.eventDate ? String(new Date(doc.eventDate).getFullYear()) : undefined,
        cover: { src: coverSrc, alt: doc.title },
        photos,
      },
    ]
  })

  const filterParts = [
    service ? service.title : null,
    activeBrand !== 'afrs' ? brandLabel(activeBrand) : null,
    activeCategory === 'all' ? (service ? 'All categories' : 'All categories') : galleryCategoryLabel(activeCategory),
  ].filter(Boolean)

  const heroTitle = service
    ? `Gallery — ${service.title}`
    : activeBrand === 'afsl'
      ? 'Gallery — AFSL Laboratory'
      : 'Gallery — AFRS in Action'

  return (
    <div>
      <PageHero
        eyebrow="VIRTUAL MUSEUM"
        title={heroTitle}
        subtitle="A visual journey through our forensic science labs, training events, and community initiatives."
      />

      <GalleryCategoryNav
        activeCategory={activeCategory}
        brand={activeBrand}
        serviceSlug={service?.slug}
      />

      <section className="py-12 lg:py-16">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-16">
          <p className="mb-6 text-sm font-semibold text-slate-500">
            Showing: <span className="text-slate-800">{filterParts.join(' · ')}</span>
          </p>

          {albums.length === 0 ? (
            <p className="text-center text-slate-400 py-20">
              No gallery images for this selection yet. Try another filter or check back later.
            </p>
          ) : (
            <GalleryAlbumGrid albums={albums} />
          )}
        </div>
      </section>
    </div>
  )
}
