'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'

export type HeroSlide = { src: string; alt: string }

const SLIDE_MS = 5000
/** The other slides download after the first one, so they never slow down the page. */
const LOAD_REST_AFTER_MS = 1500
const SWIPE_PX = 40

/**
 * Hero photos, one at a time. Pauses under the mouse or keyboard focus. With "reduce motion"
 * (many Windows PCs have animations off) the photos still change, but without the fade.
 */
export function HeroSlideshow({ slides }: { slides: HeroSlide[] }) {
  const [active, setActive] = useState(0)
  const [paused, setPaused] = useState(false)
  const [loadRest, setLoadRest] = useState(false)
  const touchStartX = useRef<number | null>(null)
  const many = slides.length > 1

  useEffect(() => {
    if (!many) return
    const timer = window.setTimeout(() => setLoadRest(true), LOAD_REST_AFTER_MS)
    return () => window.clearTimeout(timer)
  }, [many])

  // Restarts after every change, so a slide picked by hand also stays for the full time.
  useEffect(() => {
    if (!many || paused) return
    const timer = window.setTimeout(
      () => setActive((current) => (current + 1) % slides.length),
      SLIDE_MS,
    )
    return () => window.clearTimeout(timer)
  }, [active, many, paused, slides.length])

  const onTouchEnd = (endX: number) => {
    const moved = touchStartX.current === null ? 0 : endX - touchStartX.current
    touchStartX.current = null
    if (!many || Math.abs(moved) < SWIPE_PX) return
    setActive((current) => (current + (moved < 0 ? 1 : -1) + slides.length) % slides.length)
  }

  return (
    <div
      role={many ? 'group' : undefined}
      aria-roledescription={many ? 'carousel' : undefined}
      aria-label={many ? 'AFRS highlights' : undefined}
      onPointerEnter={(event) => event.pointerType === 'mouse' && setPaused(true)}
      onPointerLeave={() => setPaused(false)}
      onFocus={(event) => event.target.matches(':focus-visible') && setPaused(true)}
      onBlur={() => setPaused(false)}
      onTouchStart={(event) => (touchStartX.current = event.touches[0].clientX)}
      onTouchEnd={(event) => onTouchEnd(event.changedTouches[0].clientX)}
    >
      <Link
        href="/courses"
        className="relative block aspect-square overflow-hidden rounded-[2rem] bg-brand-900"
      >
        {slides.map((slide, index) =>
          index === 0 || index === active || loadRest ? (
            <Image
              key={slide.src}
              src={slide.src}
              alt={slide.alt}
              aria-hidden={index !== active}
              fill
              priority={index === 0}
              loading={index === 0 ? undefined : 'eager'}
              sizes="(max-width: 540px) 90vw, 470px"
              className={`object-cover transition-opacity duration-700 motion-reduce:transition-none ${
                index === active ? 'opacity-100' : 'opacity-0'
              }`}
            />
          ) : null,
        )}
      </Link>
      {many && (
        <div className="mt-3 flex justify-center">
          {slides.map((slide, index) => (
            <button
              key={slide.src}
              type="button"
              aria-label={`Show photo ${index + 1} of ${slides.length}`}
              aria-current={index === active}
              onClick={() => setActive(index)}
              className="group flex h-8 items-center px-1.5"
            >
              <span
                className={`h-2 rounded-full transition-all ${
                  index === active ? 'w-6 bg-white' : 'w-2 bg-white/50 group-hover:bg-white/80'
                }`}
              />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
