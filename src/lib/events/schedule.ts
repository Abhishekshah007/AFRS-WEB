import { isEventRegistrationOpen } from '@/lib/registration/isEventRegistrationOpen'
import type { Event as AfrsEvent } from '@/payload-types'

/**
 * The date fields that decide an event's state. Pure functions with no server imports,
 * so pages can stay cached (no timed rebuilds) while the browser re-checks the state
 * against today's date. Day boundaries are UTC, matching the server rules everywhere.
 */
export type EventSchedule = Pick<
  AfrsEvent,
  'startDate' | 'endDate' | 'scheduleStatus' | 'registrationOpen' | 'registrationCloseDate'
>

/** Just the schedule fields of an event (small enough to send to the browser). */
export function eventSchedule(evt: EventSchedule): EventSchedule {
  return {
    startDate: evt.startDate,
    endDate: evt.endDate ?? null,
    scheduleStatus: evt.scheduleStatus ?? null,
    registrationOpen: evt.registrationOpen ?? null,
    registrationCloseDate: evt.registrationCloseDate ?? null,
  }
}

function startOfDay(date: Date): Date {
  const d = new Date(date)
  d.setUTCHours(0, 0, 0, 0)
  return d
}

type DatedEvent = Pick<EventSchedule, 'startDate' | 'endDate' | 'scheduleStatus'>

export function isEventUpcoming(evt: DatedEvent, now = new Date()): boolean {
  if (evt.scheduleStatus && evt.scheduleStatus !== 'automatic') {
    return evt.scheduleStatus === 'upcoming'
  }
  return startOfDay(new Date(evt.startDate)) > startOfDay(now)
}

export function isEventOngoing(evt: DatedEvent, now = new Date()): boolean {
  if (evt.scheduleStatus && evt.scheduleStatus !== 'automatic') {
    return evt.scheduleStatus === 'ongoing'
  }

  const today = startOfDay(now)
  const start = startOfDay(new Date(evt.startDate))
  if (start > today) return false

  if (evt.endDate) return startOfDay(new Date(evt.endDate)) >= today

  const fallbackEnd = new Date(start)
  fallbackEnd.setUTCDate(fallbackEnd.getUTCDate() + 7)
  return today <= fallbackEnd
}

export function isEventCompleted(evt: DatedEvent, now = new Date()): boolean {
  if (evt.scheduleStatus && evt.scheduleStatus !== 'automatic') {
    return evt.scheduleStatus === 'completed'
  }

  const today = startOfDay(now)
  if (evt.endDate) return startOfDay(new Date(evt.endDate)) < today

  const fallbackEnd = startOfDay(new Date(evt.startDate))
  fallbackEnd.setUTCDate(fallbackEnd.getUTCDate() + 7)
  return fallbackEnd < today
}

export { isEventRegistrationOpen }
