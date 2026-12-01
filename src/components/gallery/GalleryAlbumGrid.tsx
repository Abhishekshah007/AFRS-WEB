'use client'

import Image from 'next/image'
import { useCallback, useEffect, useState } from 'react'

import type { AlbumPhoto } from '@/lib/gallery/albums'

export type GalleryAlbumCard = {
  id: string
  title: string
  caption?: string
  location?: string
  dateLabel?: string
  year?: string
  cover: { src: string; alt: string }
  photos: AlbumPhoto[]
}

type ViewerState = { album: GalleryAlbumCard; index: number } | null

function groupByYear(albums: GalleryAlbumCard[]) {
  const groups: Array<{ year: string; albums: GalleryAlbumCard[] }> = []
  for (const album of albums) {
    const year = album.year || 'Earlier'
    const group = groups.find((item) => item.year === year)
    if (group) group.albums.push(album)
    else groups.push({ year, albums: [album] })
  }
  return groups
}

/** Album cards (newest first, grouped by year); clicking one opens a full-screen photo viewer. */
export function GalleryAlbumGrid({ albums }: { albums: GalleryAlbumCard[] }) {
  const [viewer, setViewer] = useState<ViewerState>(null)
  const groups = groupByYear(albums)
  const showYears = groups.length > 1

  return (
    <>
      <div className="space-y-12">
        {groups.map((group) => (
          <section key={group.year} aria-label={showYears ? `Albums from ${group.year}` : undefined}>
            {showYears && (
              <h2 className="mb-5 text-xl font-extrabold text-slate-900">{group.year}</h2>
            )}
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {group.albums.map((album) => (
                <AlbumCard
                  key={album.id}
                  album={album}
                  onOpen={() => setViewer({ album, index: 0 })}
                />
              ))}
            </div>
          </section>
        ))}
      </div>
      {viewer && (
        <PhotoViewer
          album={viewer.album}
          startIndex={viewer.index}
          onClose={() => setViewer(null)}
        />
      )}
    </>
  )
}

function AlbumCard({ album, onOpen }: { album: GalleryAlbumCard; onOpen: () => void }) {
  const meta = [album.location, album.dateLabel].filter(Boolean).join(' · ')
  const count = album.photos.length
  return (
    <button
      type="button"
      onClick={onOpen}
      className="group card-pop relative block w-full overflow-hidden rounded-2xl bg-slate-100 text-left focus:outline-none focus-visible:ring-4 focus-visible:ring-brand-300"
      aria-label={`Open album: ${album.title}${count > 1 ? ` (${count} photos)` : ''}`}
    >
      <div className="relative aspect-[4/3]">
        <Image
          src={album.cover.src}
          alt={album.cover.alt}
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          className="object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-900/10 to-transparent" />
        {count > 1 && (
          <span className="absolute right-3 top-3 rounded-full bg-slate-950/70 px-3 py-1 text-xs font-bold text-white backdrop-blur">
            {count} photos
          </span>
        )}
        <div className="absolute inset-x-0 bottom-0 p-4">
          <p className="text-base font-bold leading-snug text-white">{album.title}</p>
          {album.caption && album.caption !== album.title && (
            <p className="mt-0.5 text-sm text-white/80">{album.caption}</p>
          )}
          {meta && <p className="mt-1 text-xs font-semibold text-white/70">{meta}</p>}
        </div>
      </div>
    </button>
  )
}

function PhotoViewer({
  album,
  startIndex,
  onClose,
}: {
  album: GalleryAlbumCard
  startIndex: number
  onClose: () => void
}) {
  const [index, setIndex] = useState(startIndex)
  const total = album.photos.length
  const photo = album.photos[index] ?? album.photos[0]

  const go = useCallback(
    (step: number) => setIndex((current) => (current + step + total) % total),
    [total],
  )

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
      if (event.key === 'ArrowRight') go(1)
      if (event.key === 'ArrowLeft') go(-1)
    }
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', onKey)
    }
  }, [go, onClose])

  if (!photo) return null
  const meta = [album.location, album.dateLabel].filter(Boolean).join(' · ')

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={album.title}
      className="fixed inset-0 z-[100] flex flex-col bg-slate-950/95"
      onClick={onClose}
    >
      <div
        className="flex items-start justify-between gap-4 px-4 py-3 text-white sm:px-6"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="min-w-0">
          <p className="truncate font-bold">{album.title}</p>
          <p className="text-xs text-white/60">
            {[meta, total > 1 ? `${index + 1} / ${total}` : ''].filter(Boolean).join(' · ')}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-full bg-white/10 px-3 py-1.5 text-sm font-bold hover:bg-white/20"
          aria-label="Close"
        >
          ✕
        </button>
      </div>

      <div className="relative flex-1" onClick={(event) => event.stopPropagation()}>
        <Image
          key={photo.id}
          src={photo.src}
          alt={photo.alt}
          fill
          sizes="100vw"
          className="object-contain"
          priority
        />
        {total > 1 && (
          <>
            <button
              type="button"
              onClick={() => go(-1)}
              className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full bg-white/15 px-3 py-2 text-2xl font-bold text-white hover:bg-white/25 sm:left-4"
              aria-label="Previous photo"
            >
              ‹
            </button>
            <button
              type="button"
              onClick={() => go(1)}
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-white/15 px-3 py-2 text-2xl font-bold text-white hover:bg-white/25 sm:right-4"
              aria-label="Next photo"
            >
              ›
            </button>
          </>
        )}
      </div>

      {total > 1 && (
        <div
          className="flex gap-2 overflow-x-auto px-4 py-3 sm:justify-center"
          onClick={(event) => event.stopPropagation()}
        >
          {album.photos.map((item, itemIndex) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setIndex(itemIndex)}
              className={`relative h-14 w-20 shrink-0 overflow-hidden rounded-lg border-2 ${
                itemIndex === index ? 'border-white' : 'border-transparent opacity-60 hover:opacity-100'
              }`}
              aria-label={`Show photo ${itemIndex + 1}`}
              aria-current={itemIndex === index}
            >
              <Image src={item.src} alt="" fill sizes="80px" className="object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
