'use client'

import { useSyncExternalStore } from 'react'

const MINUTE = 60_000
let snapshot: Date | null = null

/** Same Date object for every call within a minute (useSyncExternalStore needs a stable value). */
function getClientNow(): Date {
  const now = Date.now()
  if (!snapshot || Math.floor(snapshot.getTime() / MINUTE) !== Math.floor(now / MINUTE)) {
    snapshot = new Date(now)
  }
  return snapshot
}

const subscribe = () => () => {}
const getServerNow = () => null

/**
 * The current time in the browser, and null on the server and during hydration (so the
 * first render matches the cached HTML exactly). Cached pages use it to re-check
 * date-based states — registration open, upcoming, finished — without the server having
 * to rebuild the page on a timer.
 */
export function useClientNow(): Date | null {
  return useSyncExternalStore(subscribe, getClientNow, getServerNow)
}
