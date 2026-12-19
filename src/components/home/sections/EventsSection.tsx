import type { PaginatedDocs } from 'payload'
import { mapEventToHubCard } from '@/components/programmes/mapEvent'
import { SectionHeader } from '@/components/ui/SectionHeader'
import type { Event as AfrsEvent } from '@/payload-types'
import { OpenEventsCarousel } from './OpenEventsCarousel'
import { CONTAINER, SECTION } from './constants'
import type { SectionText } from './types'

export function EventsSection({
  sectionText,
  events,
}: {
  sectionText: SectionText
  events: PaginatedDocs<AfrsEvent>
}) {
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
        {/*
          Only events people can still register for. Started or closed events stay on the
          events pages (Ongoing / Archive). Filtered in the browser so the cached page stays
          correct as dates pass.
        */}
        <OpenEventsCarousel
          events={events.docs.map((afrsEvent, index) => mapEventToHubCard(afrsEvent, index))}
        />
      </div>
    </section>
  )
}
