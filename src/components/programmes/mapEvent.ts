import type { HubEventCard } from '@/components/programmes/types'
import { FALLBACK_BANNER_IMAGE, resolveMediaUrl, richTextToPlain } from '@/lib/cms'
import { resolveEventSlug } from '@/lib/utils/slugify'
import type { Event as AfrsEvent, Media } from '@/payload-types'
import { resolveEventType } from '@/lib/taxonomy'
import { isEventRegistrationOpen } from '@/lib/registration/isEventRegistrationOpen'
import { eventSchedule } from '@/lib/events/schedule'

const VISUAL_TONES: HubEventCard['visualTone'][] = ['blue', 'orange', 'purple']
const EVENT_ICONS: Record<string, string> = {
  workshop: '👥',
  conference: '🌐',
  training: '🎓',
  fdp: '🎓',
  internship: '🧑‍🎓',
  webinar: '💻',
}

export function mapEventToHubCard(evt: AfrsEvent, index = 0): HubEventCard {
  const eventType = resolveEventType(evt.eventType) ?? resolveEventType('workshop')!
  const type = eventType.slug
  const nature =
    evt.eventNature === 'international' || evt.eventNature === 'national'
      ? evt.eventNature
      : 'national'

  const bannerUrl = resolveMediaUrl(
    evt.banner as number | Media | null | undefined,
    FALLBACK_BANNER_IMAGE,
  )

  return {
    id: String(evt.id),
    slug: resolveEventSlug(evt.slug, String(evt.id)) ?? String(evt.id),
    title: evt.title,
    description: evt.excerpt ?? richTextToPlain(evt.description, 140),
    eventType: type,
    eventTypeLabel: eventType.badgeLabel,
    eventNature: nature,
    startDate: evt.startDate,
    visualTone: VISUAL_TONES[index % VISUAL_TONES.length],
    visualIcon: EVENT_ICONS[type] ?? '📅',
    bannerUrl: bannerUrl || undefined,
    registrationOpen: isEventRegistrationOpen(evt),
    // Lets the card re-check "registration open" in the browser on cached pages.
    schedule: eventSchedule(evt),
  }
}

// Date rules live in a browser-safe module so cached pages can re-check them client-side.
export { isEventCompleted, isEventOngoing, isEventUpcoming } from '@/lib/events/schedule'
