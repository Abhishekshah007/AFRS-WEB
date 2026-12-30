import { describe, expect, it } from 'vitest'

import { archiveRowCounts, DEFAULT_ARCHIVE_ROWS } from '@/lib/queries/programme-pages'

// National, International, Workshops, Training, Internships, FDP, Conferences
const FINISHED = [5, 1, 4, 2, 0, 3, 0]
const TOTALS = {
  workshops: 200,
  training: 117,
  internships: 99,
  internationalEvents: 18,
  conferences: 5,
}

describe('Courses page archive numbers', () => {
  it('shows the admin totals and adds up national events', () => {
    expect(archiveRowCounts(DEFAULT_ARCHIVE_ROWS, FINISHED, TOTALS)).toEqual([
      416, 18, 200, 117, 99, 3, 5,
    ])
  })

  it('counts finished events where a total is empty', () => {
    expect(archiveRowCounts(DEFAULT_ARCHIVE_ROWS, FINISHED, {})).toEqual(FINISHED)
    const partly = archiveRowCounts(DEFAULT_ARCHIVE_ROWS, FINISHED, { ...TOTALS, workshops: null })
    expect(partly[2]).toBe(4)
    expect(partly[0]).toBe(4 + 117 + 99)
  })

  it('keeps a total of 0 and leaves editor-made rows on automatic counts', () => {
    expect(archiveRowCounts(DEFAULT_ARCHIVE_ROWS, FINISHED, { conferences: 0 })[6]).toBe(0)
    expect(archiveRowCounts([{ label: 'Webinars' }], [7], TOTALS)).toEqual([7])
  })
})
