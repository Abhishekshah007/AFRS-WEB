import Image from 'next/image'
import type { PhotoPair } from '@/lib/cms'

type HoverColorImagesProps = {
  photo: PhotoPair
  sizes: string
  priority?: boolean
  className?: string
}

/**
 * Fills its parent with a photo that is black-and-white until the mouse is over the nearest
 * `.hover-photo` element. Touch screens have no hover, so they show (and download) only the
 * colour photo. Styles: `.hover-photo-bw` in effects.css.
 */
export function HoverColorImages({ photo, sizes, priority, className = '' }: HoverColorImagesProps) {
  return (
    <>
      <Image
        src={photo.src}
        alt={photo.alt}
        fill
        priority={priority}
        sizes={sizes}
        className={`object-cover ${className}`}
      />
      {photo.bwSrc && (
        <Image
          src={photo.bwSrc}
          alt=""
          fill
          loading={priority ? 'eager' : 'lazy'}
          sizes={sizes}
          className={`hover-photo-bw object-cover ${className}`}
        />
      )}
    </>
  )
}

/** The same effect in a square box. */
export function HoverColorPhoto(props: Omit<HoverColorImagesProps, 'className'>) {
  return (
    <div className="hover-photo relative aspect-square w-full">
      <HoverColorImages {...props} />
    </div>
  )
}
