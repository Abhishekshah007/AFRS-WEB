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

/** Past its end date, or a week past its start when no end date is set. */
function isPastByDate(evt: EventSchedule, now: Date): boolean {
  const end = startOfDay(new Date(evt.endDate || evt.startDate))
  if (!evt.endDate) end.setUTCDate(end.getUTCDate() + 7)
  return end < startOfDay(now)
}

/*
 * Every event is in exactly one state:
 *   Completed  finished by date, or marked Completed
 *   Upcoming   not started, and people can still register
 *   Ongoing    everything else: running now, or registration has closed
 *
 * A manual "Ongoing" or "Completed" always wins. A manual "Upcoming" only holds while
 * registration is open: it used to win forever, so closed and even finished events stayed
 * under Upcoming until someone changed the setting by hand.
 */

export function isEventCompleted(evt: EventSchedule, now = new Date()): boolean {
  if (evt.scheduleStatus === 'completed') return true
  if (evt.scheduleStatus === 'ongoing') return false
  // Marked Upcoming with no end date: still upcoming for as long as people can register.
  if (evt.scheduleStatus === 'upcoming' && !evt.endDate && isEventRegistrationOpen(evt, now)) {
    return false
  }
  return isPastByDate(evt, now)
}

export function isEventUpcoming(evt: EventSchedule, now = new Date()): boolean {
  if (evt.scheduleStatus === 'ongoing' || isEventCompleted(evt, now)) return false
  if (!isEventRegistrationOpen(evt, now)) return false
  return (
    evt.scheduleStatus === 'upcoming' || startOfDay(new Date(evt.startDate)) > startOfDay(now)
  )
}

export function isEventOngoing(evt: EventSchedule, now = new Date()): boolean {
  return !isEventCompleted(evt, now) && !isEventUpcoming(evt, now)
}

export { isEventRegistrationOpen }
