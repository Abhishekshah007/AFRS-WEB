import { notFound } from 'next/navigation'
import { SITE_CACHE_TAGS } from '@/lib/cache/siteCacheTags'
import { cachedQuery } from '@/lib/cache/withSiteCache'
import { getPayloadClient } from '@/lib/payload'
import { formatEventDate, resolveMediaUrl, richTextToPlain } from '@/lib/cms'
import { resolveEventType } from '@/lib/taxonomy'
import { FALLBACK_BANNER_IMAGE } from '@/lib/constants/assets'
import type { DynamicFormSection } from '@/lib/forms/dynamicFormTypes'
import { normalizeDynamicSections } from '@/lib/registration/normalizeDynamicSections'
import { categoriesToFeeTiers, resolveRegistrationConfig } from '@/lib/registration/resolveConfig'
import { EventRegistrationFlow } from '@/components/events/EventRegistrationFlow'
import { EventRegistrationGate } from '@/components/events/EventRegistrationGate'
import { eventSchedule } from '@/lib/events/schedule'
import { resolveEventSlug } from '@/lib/utils/slugify'
import { DEFAULT_REGISTRATION_SECTIONS } from '@/fields/dynamicFormSections'
import type { Media, RegistrationForm } from '@/payload-types'
import type { Metadata } from 'next'
import { isEventRegistrationOpen } from '@/lib/registration/isEventRegistrationOpen'
import { eventShareMetadata, findPublishedEventBySlug } from '@/lib/seo/eventMetadata'

type Props = { params: Promise<{ slug: string }> }

/**
 * Build each registration page on its first visit and keep it cached until the event is
 * edited. Without this (no generateStaticParams), Next rendered the page on EVERY request.
 * The browser re-checks whether registration is still open (EventRegistrationGate).
 */
export async function generateStaticParams() {
  return []
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const evt = await findPublishedEventBySlug(slug)
  if (!evt) return { title: 'Event not found', robots: { index: false, follow: false } }
  // Kept out of search results, but shared links still get the event poster and title.
  return eventShareMetadata(evt, {
    path: `/events/${evt.slug}/register`,
    titlePrefix: 'Register: ',
    index: false,
  })
}

/** Shared registration form settings, cached until the registration form is saved. */
const queryRegistrationForm = cachedQuery('registration-form-global', [SITE_CACHE_TAGS.courses], async () => {
  const payload = await getPayloadClient()
  return (await payload.findGlobal({
    slug: 'registrationForm',
    depth: 1,
    overrideAccess: false,
  })) as RegistrationForm
})

export default async function EventRegisterPage({ params }: Props) {
  const { slug } = await params

  const [evt, registrationForm] = await Promise.all([
    findPublishedEventBySlug(slug),
    queryRegistrationForm(),
  ])

  if (!evt || !isEventRegistrationOpen(evt)) notFound()
  const eventSlug = resolveEventSlug(evt.slug, slug)
  if (!eventSlug) notFound()

  const banner = resolveMediaUrl(
    evt.banner as number | Media | null | undefined,
    FALLBACK_BANNER_IMAGE,
  )
  const summary = evt.excerpt || richTextToPlain(evt.description, 170)

  const dateLabel = evt.endDate
    ? `${formatEventDate(evt.startDate)} - ${formatEventDate(evt.endDate)}`
    : formatEventDate(evt.startDate)

  const configuredSections = evt.registrationSections as DynamicFormSection[] | undefined
  const customSections = normalizeDynamicSections(
    configuredSections?.length ? configuredSections : DEFAULT_REGISTRATION_SECTIONS,
  )

  const feeTiers = categoriesToFeeTiers(
    evt.registrationCategories || [],
    evt.internationalRegistrationCategories || [],
  )
  const config = resolveRegistrationConfig({
    settings: evt.registrationSettings,
    globalForm: registrationForm,
    feeTiersOverride: feeTiers,
    organization: evt.organization,
  })

  return (
    <EventRegistrationGate schedule={eventSchedule(evt)} eventSlug={eventSlug} eventTitle={evt.title}>
    <EventRegistrationFlow
      config={config}
      customSections={customSections}
      event={{
        slug: eventSlug,
        title: evt.title,
        banner,
        eventType: resolveEventType(evt.eventType)?.label || 'Workshop',
        mode: evt.mode || 'hybrid',
        dateLabel,
        timeLabel: evt.startTime || '10:00 AM - 04:00 PM IST',
        locationLabel: evt.venue || 'Zoom / AFRS Campus',
        description: summary,
        includeKitOption: Boolean(evt.includeKitOption),
        kitPrice: Number(evt.kitPrice || 0),
        categories: feeTiers,
      }}
    />
    </EventRegistrationGate>
  )
}
