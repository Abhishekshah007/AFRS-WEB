import Link from 'next/link'
import type { PaginatedDocs } from 'payload'
import { isEventRegistrationOpen } from '@/lib/registration/isEventRegistrationOpen'
import { EventCardsCarousel } from '@/components/programmes/EventCardsCarousel'
import { mapEventToHubCard } from '@/components/programmes/mapEvent'
import { SectionHeader } from '@/components/ui/SectionHeader'
import type { Event as AfrsEvent } from '@/payload-types'
import { CONTAINER, SECTION } from './constants'
import type { SectionText } from './types'

export function EventsSection({
  sectionText,
  events,
}: {
  sectionText: SectionText
  events: PaginatedDocs<AfrsEvent>
}) {
  // Only events people can still register for. Started or closed events stay on the
  // events pages (Ongoing / Archive), not in this "Upcoming" carousel.
  const openEvents = events.docs.filter((afrsEvent) => isEventRegistrationOpen(afrsEvent))

  return (
    <section className={`${SECTION} bg-white section-glow-top`}>
      <div className={CONTAINER}>
        <SectionHeader
          title={sectionText.eventsHeading || 'Upcoming Events'}
          subtitle={
            sectionText.eventsDescription ||
            'Join our forensic science training programs and workshops'
          }
        />
        {openEvents.length === 0 ? (
          <p className="py-8 text-center text-slate-500">
            New programmes open for registration soon.{' '}
            <Link href="/courses/events" className="font-semibold text-brand-600 hover:underline">
              See ongoing and past events
            </Link>
          </p>
        ) : (
          <EventCardsCarousel
            events={openEvents.map((afrsEvent, index) => mapEventToHubCard(afrsEvent, index))}
            viewAllHref="/courses/events"
            ariaLabel="Upcoming events"
            className="mt-8"
          />
        )}
      </div>
    </section>
  )
}
