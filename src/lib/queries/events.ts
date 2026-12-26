import { isEventCompleted, isEventOngoing, isEventUpcoming } from '@/components/programmes/mapEvent'
import { isEventRegistrationOpen } from '@/lib/events/schedule'
import type { Event as AfrsEvent } from '@/payload-types'
import type { Payload, Where } from 'payload'

export function startOfDayUtc(date = new Date()): Date {
  const d = new Date(date)
  d.setUTCHours(0, 0, 0, 0)
  return d
}

/** Broad window for DB query — refined in JS for upcoming/ongoing. */
export function activeEventsWhere(): Where {
  const weekAgo = new Date()
  weekAgo.setDate(weekAgo.getDate() - 7)
  weekAgo.setUTCHours(0, 0, 0, 0)
  const today = startOfDayUtc().toISOString()

  return {
    and: [
      { published: { equals: true } },
      {
        or: [
          { startDate: { greater_than_equal: weekAgo.toISOString() } },
          { endDate: { greater_than_equal: today } },
          { scheduleStatus: { in: ['upcoming', 'ongoing'] } },
        ],
      },
    ],
  }
}

export function filterActiveEvents(events: AfrsEvent[], now = new Date()): AfrsEvent[] {
  return events
    .filter((evt) => (isEventUpcoming(evt, now) || isEventOngoing(evt, now)) && !isEventCompleted(evt, now))
    .sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime())
}

export async function fetchActiveEvents(
  payload: Payload,
  {
    limit = 12,
    depth = 1,
    eventType,
    openOnly = false,
  }: {
    limit?: number
    depth?: number
    /** Event type slug filter. */
    eventType?: string
    /** Only events people can still register for (applied before `limit`). */
    openOnly?: boolean
  } = {},
) {
  const where = activeEventsWhere()
  const result = await payload.find({
    collection: 'events',
    where: eventType
      ? { and: [where, { 'eventType.slug': { equals: eventType } }] }
      : where,
    sort: 'startDate',
    // Well above the number of active events: a low cap would drop the newest ones.
    limit: Math.max(limit * 3, 100),
    depth,
    overrideAccess: false,
  })

  const docs = filterActiveEvents(result.docs as AfrsEvent[])
    .filter((evt) => !openOnly || isEventRegistrationOpen(evt))
    .slice(0, limit)

  return {
    ...result,
    docs,
    totalDocs: docs.length,
  }
}
