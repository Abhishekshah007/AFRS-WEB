'use client'

import Link from 'next/link'
import { useMemo, useState } from 'react'
import type { HubEventCard } from '@/components/programmes/types'
import { EventCardsCarousel } from '@/components/programmes/EventCardsCarousel'
import { programmesTokens } from '@/components/programmes/tokens'
import { AnimateOnScroll } from '@/components/ui/AnimateOnScroll'
import { isEventOngoing, isEventUpcoming } from '@/lib/events/schedule'
import { useClientNow } from '@/lib/events/useClientNow'

export type OnlineEventsHubProps = {
  upcoming: HubEventCard[]
  ongoing: HubEventCard[]
}

type Tab = 'upcoming' | 'ongoing'

/** Cards for one tab as of `now`. Cards without dates (placeholders) stay where the server put them. */
function cardsForTab(tab: Tab, { upcoming, ongoing }: OnlineEventsHubProps, now: Date | null) {
  const own = tab === 'upcoming' ? upcoming : ongoing
  if (!now) return own
  const belongs = tab === 'upcoming' ? isEventUpcoming : isEventOngoing
  return [...upcoming, ...ongoing]
    .filter((card) => (card.schedule ? belongs(card.schedule, now) : own.includes(card)))
    .sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime())
}

/**
 * Homepage Online Events Hub section — Figma segmented tabs and event cards.
 */
export function OnlineEventsHub({ upcoming, ongoing }: OnlineEventsHubProps) {
  const [tab, setTab] = useState<Tab>('upcoming')
  // The page is cached for up to a day, so the tabs are re-checked against today in the browser.
  const now = useClientNow()
  const events = useMemo(
    () => cardsForTab(tab, { upcoming, ongoing }, now),
    [tab, upcoming, ongoing, now],
  )

  return (
    <section
      id="online-events"
      className={`${programmesTokens.sectionY} bg-white scroll-mt-24`}
      aria-labelledby="online-events-heading"
    >
      <div className={programmesTokens.container}>
        <AnimateOnScroll>
          <header className="text-center max-w-2xl mx-auto mb-10">
            <h2 id="online-events-heading" className={`${programmesTokens.heading} text-2xl sm:text-[28px]`}>
              Online Events Hub
            </h2>
            <p className={`mt-3 text-sm ${programmesTokens.body}`}>
              Connect, Learn, and Grow with Global Experts. Tabs update automatically from event
              start and end dates.
            </p>
          </header>
        </AnimateOnScroll>

        <AnimateOnScroll>
          <div className="flex justify-center mb-10">
            <div
              className="inline-flex p-1 rounded-full bg-slate-100/90 border border-slate-200/80"
              role="tablist"
              aria-label="Event schedule"
            >
              {(['upcoming', 'ongoing'] as const).map((key) => (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={tab === key}
                  onClick={() => setTab(key)}
                  className={`rounded-full px-6 py-2.5 text-sm font-bold transition min-w-[140px] ${
                    tab === key
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-500 hover:text-slate-700'
                  }`}
                >
                  {key === 'upcoming' ? 'Upcoming Events' : 'Ongoing Events'}
                </button>
              ))}
            </div>
          </div>
        </AnimateOnScroll>

        {events.length === 0 ? (
          <p className="text-center text-sm text-slate-500 py-8">
            No {tab === 'upcoming' ? 'upcoming' : 'ongoing'} events right now.{' '}
            <Link href="/courses/events" className="font-bold text-[var(--prog-primary)] hover:underline">
              Browse all events
            </Link>
            .
          </p>
        ) : (
          <AnimateOnScroll>
            <EventCardsCarousel
              key={tab}
              events={events}
              viewAllHref="/courses/events"
              ariaLabel={`${tab === 'upcoming' ? 'Upcoming' : 'Ongoing'} events`}
            />
          </AnimateOnScroll>
        )}

        {events.length === 0 ? (
          <div className="mt-8 text-center">
            <Link
              href="/courses/events"
              className="inline-flex h-11 items-center justify-center rounded-xl px-5 text-sm font-bold text-[var(--prog-primary)] hover:bg-slate-50 hover:underline"
            >
              View all events →
            </Link>
          </div>
        ) : null}
      </div>
    </section>
  )
}
