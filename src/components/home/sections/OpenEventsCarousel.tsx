'use client'

import Link from 'next/link'

import { EventCardsCarousel } from '@/components/programmes/EventCardsCarousel'
import type { HubEventCard } from '@/components/programmes/types'
import { isEventRegistrationOpen } from '@/lib/events/schedule'
import { useClientNow } from '@/lib/events/useClientNow'

/**
 * Home "Upcoming Events": only events people can still register for. The home page is
 * cached (rebuilt daily or on a save), so the list is re-filtered against today's date in
 * the browser; the first render uses the list from when the page was built.
 */
export function OpenEventsCarousel({ events }: { events: HubEventCard[] }) {
  const now = useClientNow()
  const open = events.filter((event) =>
    now && event.schedule ? isEventRegistrationOpen(event.schedule, now) : event.registrationOpen !== false,
  )

  if (open.length === 0) {
    return (
      <p className="py-8 text-center text-slate-500">
        New programmes open for registration soon.{' '}
        <Link href="/courses/events" className="font-semibold text-brand-600 hover:underline">
          See ongoing and past events
        </Link>
      </p>
    )
  }

  return (
    <EventCardsCarousel
      events={open}
      viewAllHref="/courses/events"
      ariaLabel="Upcoming events"
      className="mt-8"
    />
  )
}
