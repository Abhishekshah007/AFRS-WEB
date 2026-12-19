'use client'

import Link from 'next/link'

import { isEventRegistrationOpen, type EventSchedule } from '@/lib/events/schedule'
import { useClientNow } from '@/lib/events/useClientNow'

/**
 * "Register Now" / "Registration Closed" on the event page. The page is cached until the
 * event is edited, so the state is re-checked against today's date in the browser; the
 * first render uses the state from when the page was built (no hydration mismatch).
 */
export function EventRegisterCta({
  slug,
  schedule,
  initiallyOpen,
}: {
  slug: string
  schedule: EventSchedule
  initiallyOpen: boolean
}) {
  const now = useClientNow()
  const open = now ? isEventRegistrationOpen(schedule, now) : initiallyOpen

  return open ? (
    <Link
      href={`/events/${slug}/register`}
      className="block w-full text-center h-12 leading-[48px] rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-bold transition"
    >
      Register Now →
    </Link>
  ) : (
    <div className="block w-full text-center h-12 leading-[48px] rounded-xl bg-slate-100 text-slate-400 text-sm font-bold cursor-not-allowed">
      Registration Closed
    </div>
  )
}
