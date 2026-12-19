import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'

import type { ExamPrepPage, Event as AfrsEvent } from '@/payload-types'

vi.mock('@/lib/payload', () => ({ getPayloadClient: vi.fn() }))

// The fixtures below use fixed dates (batch starting 10 Dec 2026); pin "today" so the
// registration-open checks don't start failing once that date passes.
beforeAll(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-11-28T08:00:00.000Z'))
})
afterAll(() => {
  vi.useRealTimers()
})

const { activeBatches, BUILT_IN_EXAMS, resolveRegistrationLink } = await import(
  '@/lib/queries/exam-prep-pages'
)
const { STUDY_JOB_STATUS_CHOICES, STUDY_JOB_STATUS_OPTIONS } = await import(
  '@/lib/forms/studyJobStatusOptions'
)
const { normalizeDynamicField } = await import('@/lib/registration/normalizeDynamicSections')

function event(partial: Partial<AfrsEvent>): AfrsEvent {
  return {
    id: Math.floor(Math.random() * 1e6),
    title: 'Batch',
    slug: 'batch',
    startDate: '2026-12-10T00:00:00.000Z',
    published: true,
    registrationOpen: true,
    updatedAt: '',
    createdAt: '',
    ...partial,
  } as AfrsEvent
}

describe('exam page registration button', () => {
  it('scrolls to the on-page section by default', () => {
    expect(resolveRegistrationLink({})).toEqual({ href: '#register', external: false })
  })

  it('opens a linked event registration form', () => {
    const doc = {
      registrationLinkType: 'event',
      registrationEvent: event({ slug: 'net-batch-jan' }),
    } as Partial<ExamPrepPage>
    expect(resolveRegistrationLink(doc).href).toBe('/events/net-batch-jan/register')
  })

  it('links to the event page when its registration is closed', () => {
    const doc = {
      registrationLinkType: 'event',
      registrationEvent: event({ slug: 'old-batch', registrationOpen: false }),
    } as Partial<ExamPrepPage>
    expect(resolveRegistrationLink(doc).href).toBe('/events/old-batch')
  })

  it('opens a programme registration form', () => {
    const doc = {
      registrationLinkType: 'programme',
      registrationProgramme: {
        id: 1,
        programmeId: 'ugc-net-coaching',
        title: 'UGC NET Coaching',
        duration: '6 months',
        mode: 'Online',
        category: { id: 2, kind: 'education', slug: 'exam-prep', title: 'Exam Prep' },
      },
    } as unknown as Partial<ExamPrepPage>
    const href = new URL(resolveRegistrationLink(doc).href, 'https://afrs.in')
    expect(href.pathname).toBe('/courses/register')
    expect(href.searchParams.get('programmeId')).toBe('ugc-net-coaching')
    expect(href.searchParams.get('categorySlug')).toBe('exam-prep')
  })

  it('opens an outside form in a new tab', () => {
    const doc = {
      registrationLinkType: 'url',
      registrationUrl: 'https://forms.gle/abc123',
    } as Partial<ExamPrepPage>
    expect(resolveRegistrationLink(doc)).toEqual({ href: 'https://forms.gle/abc123', external: true })
  })

  it('falls back to the section when the chosen target is missing', () => {
    expect(resolveRegistrationLink({ registrationLinkType: 'event' })).toEqual({
      href: '#register',
      external: false,
    })
  })
})

describe('exam page batches', () => {
  it('shows only upcoming and ongoing linked events, soonest first', () => {
    const now = new Date('2026-11-28T00:00:00.000Z')
    const cards = activeBatches(
      [
        event({ id: 1, title: 'Later', startDate: '2027-01-10T00:00:00.000Z' }),
        event({ id: 2, title: 'Finished', startDate: '2026-10-01T00:00:00.000Z', endDate: '2026-10-05T00:00:00.000Z' }),
        event({ id: 3, title: 'Sooner', startDate: '2026-12-01T00:00:00.000Z' }),
        42, // unpublished/unreadable event comes back as a bare id
      ],
      now,
    )
    expect(cards.map((card) => card.title)).toEqual(['Sooner', 'Later'])
  })
})

describe('built-in exam pages (safety net before the migration)', () => {
  it('keeps the three original exams', () => {
    expect(Object.keys(BUILT_IN_EXAMS)).toEqual(['ugc-net', 'fact', 'cuet'])
  })
})

describe('Current Study/Job Status options', () => {
  it('uses the new list on every study/job dropdown', () => {
    expect(STUDY_JOB_STATUS_CHOICES).toEqual([
      'B.Sc. Forensic Science',
      'M.Sc. Forensic Science',
      'Research Scholar',
      'Academician',
      'Professional',
      'Other',
    ])
    const field = normalizeDynamicField(
      { name: 'status', label: 'Current Study/Job Status', fieldType: 'select', options: 'Old A, Old B' },
      0,
    )
    expect(field.options).toBe(STUDY_JOB_STATUS_OPTIONS)
  })

  it('turns a study/job question created as a text box into the dropdown', () => {
    const field = normalizeDynamicField(
      { name: 'currentStudyJobStatus', label: 'Current Study/Job Status', fieldType: 'text' },
      0,
    )
    expect(field).toMatchObject({ fieldType: 'select', options: STUDY_JOB_STATUS_OPTIONS })
    // Other questions keep their type.
    const other = normalizeDynamicField({ name: 'college', label: 'College Name', fieldType: 'text' }, 1)
    expect(other.fieldType).toBe('text')
  })
})
