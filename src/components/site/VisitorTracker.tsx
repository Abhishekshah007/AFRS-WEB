'use client'

import { usePathname } from 'next/navigation'
import { useEffect } from 'react'
import { isAutomatedUserAgent } from '@/lib/site/isAutomatedClient'
import { VISITOR_COUNT_EVENT } from '@/lib/site/visitorCountEvent'

type VisitorTrackingResponse = {
  uniqueVisitors: number
}

/** Set after this browser has been counted; the server cookie keeps it unique anyway. */
const COUNTED_KEY = 'afrs_visitor_counted_v1'

/** A person who stays this long with the page visible counts even without interacting. */
const VISIBLE_MS_BEFORE_COUNT = 10_000

const INTERACTION_EVENTS = ['pointerdown', 'keydown', 'scroll', 'wheel', 'touchstart'] as const

/** One request per tab at a time (fast navigations / React Strict Mode used to send two). */
let inFlight = false

function alreadyCounted(): boolean {
  try {
    return window.localStorage.getItem(COUNTED_KEY) === '1'
  } catch {
    return false
  }
}

function markCounted(): void {
  try {
    window.localStorage.setItem(COUNTED_KEY, '1')
  } catch {
    // Private mode / blocked storage: the httpOnly cookie still prevents double counting.
  }
}

function isAutomatedBrowser(): boolean {
  return navigator.webdriver === true || isAutomatedUserAgent(navigator.userAgent)
}

function sendVisit(startingTotal: number) {
  if (inFlight || alreadyCounted()) return
  inFlight = true

  void fetch('/api/visitors/track', {
    method: 'POST',
    credentials: 'same-origin',
    cache: 'no-store',
  })
    .then(async (response) => {
      // 204: the server decided this client is automated — never retry.
      if (response.status === 204) {
        markCounted()
        return null
      }
      if (!response.ok) {
        throw new Error(`Visitor tracking failed with status ${response.status}`)
      }
      return (await response.json()) as VisitorTrackingResponse
    })
    .then((result) => {
      if (!result) return
      const { uniqueVisitors } = result
      if (!Number.isFinite(uniqueVisitors) || uniqueVisitors < 0) {
        throw new Error('Visitor tracking returned an invalid count')
      }
      markCounted()

      window.dispatchEvent(
        new CustomEvent(VISITOR_COUNT_EVENT, {
          detail: startingTotal + uniqueVisitors,
        }),
      )
    })
    .catch((error: unknown) => {
      if (process.env.NODE_ENV !== 'production') {
        console.error('[VisitorTracker] Unable to update the visitor counter:', error)
      }
    })
    .finally(() => {
      inFlight = false
    })
}

/**
 * Registers a new unique visitor once per browser (previously on every page navigation,
 * which made /api/visitors/track one of the most expensive serverless routes). Pages
 * render the full total on the server, so returning visitors need no request at all.
 *
 * A visit counts on the first real interaction (scroll, tap, click, key) or after the
 * page has been visible for 10 seconds. Crawlers that run JavaScript render a page in a
 * few seconds and never interact, so they are no longer counted — each of them used to
 * add a "visitor" and a database write, round the clock.
 */
export function VisitorTracker({ startingTotal }: { startingTotal: number }) {
  const pathname = usePathname()

  useEffect(() => {
    if (!pathname || alreadyCounted() || isAutomatedBrowser()) return

    let timer: number | undefined
    const cleanup = () => {
      window.clearTimeout(timer)
      for (const type of INTERACTION_EVENTS) window.removeEventListener(type, onInteract)
      document.removeEventListener('visibilitychange', onVisibility)
    }
    const count = () => {
      cleanup()
      sendVisit(startingTotal)
    }
    function onInteract() {
      count()
    }
    function startVisibleTimer() {
      window.clearTimeout(timer)
      if (document.visibilityState === 'visible') {
        timer = window.setTimeout(count, VISIBLE_MS_BEFORE_COUNT)
      }
    }
    function onVisibility() {
      startVisibleTimer()
    }

    for (const type of INTERACTION_EVENTS) {
      window.addEventListener(type, onInteract, { once: true, passive: true })
    }
    document.addEventListener('visibilitychange', onVisibility)
    startVisibleTimer()

    return cleanup
  }, [pathname, startingTotal])

  return null
}
