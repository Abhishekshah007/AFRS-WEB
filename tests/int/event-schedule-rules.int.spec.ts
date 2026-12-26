import { describe, expect, it } from 'vitest'

import {
  isEventCompleted,
  isEventOngoing,
  isEventUpcoming,
  type EventSchedule,
} from '@/lib/events/schedule'

const NOW = new Date('2026-12-26T09:00:00Z')

function evt(startDate: string, rest: Partial<EventSchedule> = {}): EventSchedule {
  return {
    startDate,
    endDate: null,
    scheduleStatus: 'automatic',
    registrationOpen: true,
    registrationCloseDate: null,
    ...rest,
  }
}

function state(event: EventSchedule, now = NOW) {
  const states = [
    isEventUpcoming(event, now) && 'upcoming',
    isEventOngoing(event, now) && 'ongoing',
    isEventCompleted(event, now) && 'completed',
  ].filter(Boolean)
  // Every event is in exactly one place.
  expect(states).toHaveLength(1)
  return states[0]
}

describe('event schedule rules', () => {
  it('files a finished event under the archive even if it was marked Upcoming', () => {
    expect(
      state(
        evt('2026-12-21', { endDate: '2026-12-25', scheduleStatus: 'upcoming', registrationOpen: false }),
      ),
    ).toBe('completed')
  })

  it('moves a running event marked Upcoming to Ongoing once registration closes', () => {
    const base = { endDate: '2027-01-24', scheduleStatus: 'upcoming' as const }
    expect(state(evt('2026-12-25', { ...base, registrationOpen: false }))).toBe('ongoing')
    expect(state(evt('2026-12-25', { ...base, registrationCloseDate: '2026-12-25' }))).toBe('ongoing')
    expect(state(evt('2026-12-25', { ...base, registrationCloseDate: '2026-12-30' }))).toBe('upcoming')
  })

  it('moves an event to Ongoing when registration closes before it starts', () => {
    const event = evt('2026-12-28', { endDate: '2027-01-27', registrationCloseDate: '2026-12-26' })
    expect(state(event)).toBe('upcoming')
    expect(state(event, new Date('2026-12-27T00:00:00Z'))).toBe('ongoing')
    expect(state(event, new Date('2027-01-28T00:00:00Z'))).toBe('completed')
  })

  it('keeps automatic events on their dates', () => {
    expect(state(evt('2027-01-01'))).toBe('upcoming')
    expect(state(evt('2026-12-26'))).toBe('ongoing')
    expect(state(evt('2026-12-19', { registrationOpen: false }))).toBe('ongoing')
    expect(state(evt('2026-12-18', { registrationOpen: false }))).toBe('completed')
  })

  it('always respects a manual Ongoing or Completed', () => {
    expect(state(evt('2026-10-01', { endDate: '2026-10-05', scheduleStatus: 'ongoing' }))).toBe('ongoing')
    expect(state(evt('2027-02-01', { scheduleStatus: 'completed' }))).toBe('completed')
  })

  it('does not leave an old event marked Upcoming without an end date on show forever', () => {
    const event = evt('2026-12-01', { scheduleStatus: 'upcoming' })
    expect(state(event)).toBe('completed')
    expect(state({ ...event, registrationCloseDate: '2026-12-31' })).toBe('upcoming')
  })
})
