'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

export type TestimonialCard = {
  id: string | number
  name: string
  title?: string | null
  testimonial: string
  rating?: number | null
}

type Variant = 'afrs' | 'afsl'

const variantStyles = {
  afrs: {
    card: 'card-pop rounded-2xl border border-slate-100 bg-white p-8 text-center shadow-sm',
    avatar: 'bg-brand-100 text-brand-600 text-xl font-bold',
    name: 'font-bold text-slate-900',
    title: 'text-xs text-slate-400 mt-1',
    quote: 'mt-4 text-sm text-slate-600 leading-relaxed italic line-clamp-5',
    panel: 'rounded-2xl border border-slate-100 bg-white p-8',
    quoteFull: 'text-sm text-slate-600 leading-relaxed italic',
    readMore: 'text-brand-600',
    stars: 'text-amber-400 text-sm tracking-widest',
    button:
      'border-slate-200 bg-white text-slate-700 hover:border-brand-300 hover:text-brand-600 focus-visible:ring-brand-300',
  },
  afsl: {
    card: 'card-pop rounded-[16px] border border-[#dce4ef] bg-[#FBF6EC] p-8 text-center shadow-sm',
    avatar: 'bg-[#75162D] text-lg font-black text-white',
    name: 'font-black text-[#1A0C0F]',
    title: 'mt-1 text-[11px] font-bold uppercase tracking-wide text-[#687487]',
    quote: 'mt-4 text-[13px] font-medium leading-6 text-[#5f6d80] italic line-clamp-5',
    panel: 'rounded-[16px] border border-[#dce4ef] bg-[#FBF6EC] p-8',
    quoteFull: 'text-[14px] font-medium leading-7 text-[#5f6d80] italic',
    readMore: 'text-[#75162D]',
    stars: 'text-sm tracking-widest text-amber-500',
    button:
      'border-[#dce4ef] bg-[#FBF6EC] text-[#75162D] hover:border-[#75162D] focus-visible:ring-[#75162D]/40',
  },
} as const

/** Auto-scroll speed in CSS pixels per second (independent of screen refresh rate). */
const SPEED_PX_PER_SECOND = 32
/** After an arrow click or swipe, wait this long before auto-scrolling again. */
const RESUME_AFTER_MS = 6000

function starsFor(rating?: number | null) {
  const count = Math.min(5, Math.max(1, rating || 5))
  return '★'.repeat(count)
}

function TestimonialMarqueeCard({
  item,
  styles,
  duplicate = false,
  onReadMore,
}: {
  item: TestimonialCard
  styles: (typeof variantStyles)[Variant]
  duplicate?: boolean
  onReadMore: (_item: TestimonialCard) => void
}) {
  const quoteRef = useRef<HTMLParagraphElement>(null)
  // "Read more" only when the quote is actually cut off by the 5-line limit.
  const [clamped, setClamped] = useState(false)

  useEffect(() => {
    const el = quoteRef.current
    if (!el) return
    const measure = () => setClamped(el.scrollHeight > el.clientHeight + 1)
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    return () => observer.disconnect()
  }, [item.testimonial])

  return (
    <article
      className={`flex w-[300px] shrink-0 flex-col sm:w-[340px] ${styles.card}`}
      aria-hidden={duplicate || undefined}
    >
      <div
        className={`mx-auto flex h-16 w-16 shrink-0 items-center justify-center rounded-full ${styles.avatar}`}
      >
        {item.name?.[0]?.toUpperCase() || '?'}
      </div>
      <p className={`mt-4 ${styles.name}`}>{item.name}</p>
      {item.title ? <p className={styles.title}>{item.title}</p> : null}
      <p ref={quoteRef} className={styles.quote}>
        &ldquo;{item.testimonial}&rdquo;
      </p>
      {/* Pinned to the bottom so every card lines up, short or long. */}
      <div className="mt-auto pt-3">
        {clamped && (
          <button
            type="button"
            onClick={() => onReadMore(item)}
            tabIndex={duplicate ? -1 : undefined}
            className={`text-xs font-bold underline-offset-4 hover:underline focus:outline-none focus-visible:underline ${styles.readMore}`}
            aria-label={`Read the full testimonial from ${item.name}`}
          >
            Read more
          </button>
        )}
        <div className={`mt-2 ${styles.stars}`} aria-label={`${item.rating || 5} star rating`}>
          {starsFor(item.rating)}
        </div>
      </div>
    </article>
  )
}

/** Full testimonial in a dialog; closes on ✕, Escape or a click outside. */
function TestimonialDialog({
  item,
  styles,
  onClose,
}: {
  item: TestimonialCard
  styles: (typeof variantStyles)[Variant]
  onClose: () => void
}) {
  const closeRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const previousFocus = document.activeElement as HTMLElement | null
    closeRef.current?.focus()
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', onKey)
      previousFocus?.focus?.()
    }
  }, [onClose])

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="testimonial-dialog-name"
        className={`relative max-h-[85vh] w-full max-w-lg overflow-y-auto shadow-2xl ${styles.panel}`}
        onClick={(event) => event.stopPropagation()}
      >
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full text-slate-500 transition hover:bg-black/5 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
          aria-label="Close"
        >
          ✕
        </button>
        <div className="flex items-center gap-4 pr-8">
          <div
            className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-full ${styles.avatar}`}
          >
            {item.name?.[0]?.toUpperCase() || '?'}
          </div>
          <div>
            <p id="testimonial-dialog-name" className={styles.name}>
              {item.name}
            </p>
            {item.title ? <p className={styles.title}>{item.title}</p> : null}
            <div className={`mt-1 ${styles.stars}`} aria-label={`${item.rating || 5} star rating`}>
              {starsFor(item.rating)}
            </div>
          </div>
        </div>
        <p className={`mt-5 whitespace-pre-line ${styles.quoteFull}`}>
          &ldquo;{item.testimonial}&rdquo;
        </p>
      </div>
    </div>
  )
}

/**
 * Horizontally scrolling testimonials: every card, auto-scrolling in a loop, with
 * previous/next buttons and swipe. When all cards already fit, they simply sit in a row.
 *
 * Auto-scroll keeps its own fractional position: adding a fraction of a pixel to
 * `scrollLeft` directly is rounded away on standard (100% scaled) screens, which froze the
 * old version on most desktops.
 */
export function TestimonialsCarousel({
  items,
  variant = 'afrs',
}: {
  items: TestimonialCard[]
  variant?: Variant
}) {
  const trackRef = useRef<HTMLDivElement>(null)
  const hoverRef = useRef(false)
  const resumeAtRef = useRef(0)
  // Full testimonial dialog; auto-scroll pauses while it is open.
  const [openItem, setOpenItem] = useState<TestimonialCard | null>(null)
  const openRef = useRef(false)
  useEffect(() => {
    openRef.current = openItem !== null
  }, [openItem])
  const closeDialog = useCallback(() => {
    setOpenItem(null)
    resumeAtRef.current = performance.now() + RESUME_AFTER_MS
  }, [])
  const positionRef = useRef(0)
  // Rendered twice for a seamless loop; switched off when everything fits.
  const [overflowing, setOverflowing] = useState(items.length > 1)
  const styles = variantStyles[variant]
  const looping = overflowing && items.length > 1

  /** Width of one full set of cards, i.e. where the duplicate set starts. */
  const loopWidth = useCallback(() => {
    const el = trackRef.current
    if (!el || !looping) return 0
    const first = el.children[0] as HTMLElement | undefined
    const copy = el.children[items.length] as HTMLElement | undefined
    return first && copy ? copy.offsetLeft - first.offsetLeft : 0
  }, [items.length, looping])

  // Decide whether the cards overflow (re-checked when the container resizes).
  useEffect(() => {
    const el = trackRef.current
    if (!el || items.length < 2) return
    const measure = () => {
      const cards = Array.from(el.children).slice(0, items.length) as HTMLElement[]
      const first = cards[0]
      const last = cards[cards.length - 1]
      if (!first || !last) return
      const setWidth = last.offsetLeft + last.offsetWidth - first.offsetLeft
      setOverflowing(setWidth > el.clientWidth + 1)
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    return () => observer.disconnect()
  }, [items.length])

  // Auto-scroll.
  useEffect(() => {
    const el = trackRef.current
    if (!el || !looping) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    let raf = 0
    let last = performance.now()
    positionRef.current = el.scrollLeft

    const step = (now: number) => {
      const dt = Math.min(now - last, 50) // no jump after the tab was in the background
      last = now
      const paused = hoverRef.current || openRef.current || now < resumeAtRef.current
      // Someone swiped or used the arrows: continue from where they left it.
      if (paused || Math.abs(el.scrollLeft - positionRef.current) > 2) {
        positionRef.current = el.scrollLeft
      }
      if (!paused) {
        const width = loopWidth()
        let next = positionRef.current + (SPEED_PX_PER_SECOND * dt) / 1000
        if (width > 0 && next >= width) next -= width
        positionRef.current = next
        el.scrollLeft = next
      }
      raf = requestAnimationFrame(step)
    }

    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [looping, loopWidth])

  const go = (direction: 1 | -1) => {
    const el = trackRef.current
    if (!el) return
    resumeAtRef.current = performance.now() + RESUME_AFTER_MS
    const first = el.children[0] as HTMLElement | undefined
    const second = el.children[1] as HTMLElement | undefined
    const stepWidth = first && second ? second.offsetLeft - first.offsetLeft : el.clientWidth * 0.8
    const width = loopWidth()
    // Stay inside the loop so both directions keep going forever.
    if (width > 0) {
      if (direction < 0 && el.scrollLeft < stepWidth) el.scrollLeft += width
      if (direction > 0 && el.scrollLeft >= width) el.scrollLeft -= width
    }
    const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    el.scrollBy({ left: direction * stepWidth, behavior: smooth ? 'smooth' : 'auto' })
  }

  if (items.length === 0) return null

  const rendered = looping ? [...items, ...items] : items

  return (
    <div
      onMouseEnter={() => {
        hoverRef.current = true
      }}
      onMouseLeave={() => {
        hoverRef.current = false
      }}
      onFocusCapture={() => {
        hoverRef.current = true
      }}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          hoverRef.current = false
        }
      }}
      onTouchStart={() => {
        resumeAtRef.current = performance.now() + RESUME_AFTER_MS
      }}
    >
      <div
        ref={trackRef}
        className="flex gap-4 overflow-x-auto pb-2 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        tabIndex={0}
        role="region"
        aria-label="Client testimonials"
        onKeyDown={(event) => {
          if (event.key === 'ArrowRight') go(1)
          if (event.key === 'ArrowLeft') go(-1)
        }}
      >
        {rendered.map((item, index) => (
          <TestimonialMarqueeCard
            key={`${item.id}-${index}`}
            item={item}
            styles={styles}
            duplicate={looping && index >= items.length}
            onReadMore={setOpenItem}
          />
        ))}
      </div>

      {overflowing && (
        <div className="mt-6 flex justify-center gap-3">
          <button
            type="button"
            onClick={() => go(-1)}
            className={`flex h-10 w-10 items-center justify-center rounded-full border text-lg shadow-sm transition focus:outline-none focus-visible:ring-4 ${styles.button}`}
            aria-label="Previous testimonial"
          >
            ←
          </button>
          <button
            type="button"
            onClick={() => go(1)}
            className={`flex h-10 w-10 items-center justify-center rounded-full border text-lg shadow-sm transition focus:outline-none focus-visible:ring-4 ${styles.button}`}
            aria-label="Next testimonial"
          >
            →
          </button>
        </div>
      )}

      {/* Portal: the section's scroll animation uses transforms, which would trap a fixed overlay. */}
      {openItem &&
        createPortal(
          <TestimonialDialog item={openItem} styles={styles} onClose={closeDialog} />,
          document.body,
        )}
    </div>
  )
}
