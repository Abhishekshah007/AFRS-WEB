import Link from 'next/link'
import { isEventCompleted, isEventOngoing, isEventUpcoming } from '@/lib/events/schedule'
import { eventMatchesFilter, loadPublishedEvents } from '@/lib/programmeEvents'
import { formatEventDate } from '@/lib/cms'
import { AnimateOnScroll } from '@/components/ui/AnimateOnScroll'
import { PageHero } from '@/components/marketing/PageHero'
import { buildPageMetadata } from '@/lib/seo/metadata'
import type { Metadata } from 'next'
import { EventHubCard } from '@/components/programmes/EventHubCard'
import { mapEventToHubCard } from '@/components/programmes/mapEvent'
import { SiteGallerySection } from '@/components/gallery/SiteGallerySection'
import { getGalleryForPage } from '@/lib/queries/gallery'
import { getEventTypes } from '@/lib/queries/taxonomies'
import { getProgrammePagesCopy } from '@/lib/queries/programme-pages'
import { resolveEventType } from '@/lib/taxonomy'

export const metadata: Metadata = buildPageMetadata({
  title: 'Forensic Science Events',
  description:
    'Upcoming AFRS forensic science workshops, training programmes, conferences, internships, and faculty development events.',
  path: '/events',
})

type Props = {
  searchParams: Promise<{ type?: string }>
}

const PAST_EVENTS_SHOWN = 3

/**
 * Events for one type filter, split with the same rules as /courses and the home page.
 * This page reads ?type= so it renders per request; the event list itself is cached until
 * an event is saved, and only the date checks run each time.
 */
async function loadEventsListing(activeType: string | undefined) {
  const now = new Date()
  const all = await loadPublishedEvents()
  const events = all.filter((evt) =>
    eventMatchesFilter(evt, { types: activeType ? [activeType] : [] }),
  )
  return {
    upcoming: events.filter((evt) => isEventUpcoming(evt, now)),
    ongoing: events.filter((evt) => isEventOngoing(evt, now)),
    // Newest finished events first (the list is sorted by start date).
    past: events
      .filter((evt) => isEventCompleted(evt, now))
      .reverse()
      .slice(0, PAST_EVENTS_SHOWN),
    // Only offer filter tabs for event types that published events actually use.
    usedTypeSlugs: all
      .map((evt) => resolveEventType(evt.eventType)?.slug)
      .filter((slug): slug is string => Boolean(slug)),
  }
}

export default async function EventsPage({ searchParams }: Props) {
  const { type } = await searchParams
  const [eventTypes, copy] = await Promise.all([getEventTypes(), getProgrammePagesCopy()])
  const activeType = eventTypes.find((item) => item.slug === type)?.slug

  const [{ upcoming, ongoing, past, usedTypeSlugs: usedTypes }, galleryItems] = await Promise.all([
    loadEventsListing(activeType),
    getGalleryForPage('events'),
  ])
  const usedTypeSlugs = new Set(usedTypes)
  const filterTabs = [
    { label: 'All Events', href: '/events', active: !activeType },
    ...eventTypes
      .filter((item) => usedTypeSlugs.has(item.slug) || item.slug === activeType)
      .map((item) => ({
        label: item.label,
        href: `/events?type=${encodeURIComponent(item.slug)}`,
        active: item.slug === activeType,
      })),
  ]

  return (
    <div>
      <PageHero
        eyebrow={copy.eventsPage.eyebrow}
        title={copy.eventsPage.title}
        subtitle={copy.eventsPage.subtitle}
        primaryCta={{ label: copy.eventsPage.primaryLabel, href: copy.eventsPage.primaryHref }}
        secondaryCta={{ label: copy.eventsPage.secondaryLabel, href: copy.eventsPage.secondaryHref }}
      />

      {/* Filter tabs — one per CMS event type in use */}
      <div className="bg-white border-b border-slate-100 sticky top-[68px] z-40">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-16">
          <div className="flex gap-1 py-2 overflow-x-auto no-scrollbar">
            {filterTabs.map((tab) => (
              <Link
                key={tab.href}
                href={tab.href}
                scroll={false}
                aria-current={tab.active ? 'page' : undefined}
                className={`shrink-0 rounded-full px-4 py-2 text-xs font-bold cursor-pointer transition ${
                  tab.active
                    ? 'bg-brand-600 text-white shadow-sm'
                    : 'text-slate-500 hover:bg-slate-100'
                }`}
              >
                {tab.label}
              </Link>
            ))}
          </div>
        </div>
      </div>

      {/* Upcoming */}
      <section className="py-16 lg:py-20 bg-white">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-16">
          <AnimateOnScroll>
            <h2 className="text-2xl font-extrabold text-slate-900 mb-10">Upcoming Events</h2>
          </AnimateOnScroll>

          {upcoming.length === 0 ? (
            <p className="text-slate-400 text-center py-12">
              No upcoming events right now — check back soon or{' '}
              <Link href="/contact" className="text-brand-600 font-semibold">
                contact us
              </Link>
              .
            </p>
          ) : (
            <AnimateOnScroll stagger>
              <div className="grid grid-cols-1 gap-7 md:grid-cols-2 lg:grid-cols-3">
                {upcoming.map((e, index) => (
                  <EventHubCard key={e.id} event={mapEventToHubCard(e, index)} />
                ))}
              </div>
            </AnimateOnScroll>
          )}
        </div>
      </section>

      {/* Ongoing: running now, or registration has closed */}
      {ongoing.length > 0 && (
        <section className="pb-16 lg:pb-20 bg-white">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-16">
            <AnimateOnScroll>
              <h2 className="text-2xl font-extrabold text-slate-900 mb-10">Ongoing Events</h2>
            </AnimateOnScroll>
            <AnimateOnScroll stagger>
              <div className="grid grid-cols-1 gap-7 md:grid-cols-2 lg:grid-cols-3">
                {ongoing.map((e, index) => (
                  <EventHubCard key={e.id} event={mapEventToHubCard(e, index)} />
                ))}
              </div>
            </AnimateOnScroll>
          </div>
        </section>
      )}

      {/* Past events */}
      {past.length > 0 && (
        <section className="py-12 bg-slate-50/70">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-16">
            <AnimateOnScroll>
              <h2 className="text-xl font-extrabold text-slate-900 mb-8">Past Events</h2>
            </AnimateOnScroll>
            <AnimateOnScroll stagger>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {past.map((evt) => {
                  return (
                    <Link
                      key={evt.id}
                      href={`/events/${evt.slug}`}
                      className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm card-pop flex gap-4 items-start"
                    >
                      <div className="h-12 w-12 shrink-0 rounded-xl bg-slate-100 flex items-center justify-center text-xl">
                        📅
                      </div>
                      <div>
                        <p className="text-xs text-slate-400">{formatEventDate(evt.startDate)}</p>
                        <p className="mt-1 font-bold text-slate-800 text-sm line-clamp-2">
                          {evt.title}
                        </p>
                      </div>
                    </Link>
                  )
                })}
              </div>
            </AnimateOnScroll>
          </div>
        </section>
      )}

      <SiteGallerySection items={galleryItems} className="bg-white" />
    </div>
  )
}
