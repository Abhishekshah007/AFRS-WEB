import type { GalleryItem, Media } from '@/payload-types'

/** Sort used everywhere gallery albums are listed: newest first, then manual order. */
export const GALLERY_ALBUM_SORT = ['-eventDate', 'order']

export type AlbumPhoto = {
  id: string
  src: string
  alt: string
  width?: number
  height?: number
}

function isMedia(value: unknown): value is Media {
  return Boolean(value && typeof value === 'object' && 'url' in value)
}

function toPhoto(media: Media, album: Pick<GalleryItem, 'title'>, index: number): AlbumPhoto | null {
  if (!media.url) return null
  const alt = media.alt?.trim()
  return {
    id: String(media.id),
    src: media.url,
    // Bulk uploads get file-name alt text; the album title describes the photo better.
    alt: alt && alt.toLowerCase() !== media.filename?.toLowerCase() ? alt : `${album.title} — photo ${index + 1}`,
    width: media.width ?? undefined,
    height: media.height ?? undefined,
  }
}

/**
 * All photos in an album, in order. The cover photo comes first when it is not already
 * part of the photo list (older single-photo entries only have a cover).
 */
export function albumPhotos(album: Pick<GalleryItem, 'title' | 'image' | 'photos'>): AlbumPhoto[] {
  const media: Media[] = []
  const seen = new Set<string>()
  for (const item of [album.image, ...(album.photos ?? [])]) {
    if (!isMedia(item) || seen.has(String(item.id))) continue
    seen.add(String(item.id))
    media.push(item)
  }
  return media
    .map((item, index) => toPhoto(item, album, index))
    .filter((photo): photo is AlbumPhoto => photo !== null)
}

/** Cover media for album cards and hub tiles: the chosen cover, else the first photo. */
export function albumCoverMedia(
  album: Pick<GalleryItem, 'image' | 'photos'>,
): number | Media | null | undefined {
  return album.image ?? album.photos?.[0] ?? null
}

/** "Nov 2026" for album cards; empty when no date. */
export function albumDateLabel(value?: string | null): string {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleDateString('en-IN', { month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' })
}
