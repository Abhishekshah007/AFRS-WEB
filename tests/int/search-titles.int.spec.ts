import { describe, expect, it } from 'vitest'

import { revalidatePlanForCollection } from '@/lib/cache/revalidateMap'
import { eventLocation } from '@/lib/seo/schema'
import {
  COURSES_IN_INDIA_PATH,
  programmeSearchDescription,
  programmeSearchTitle,
  SERVICES_IN_INDIA_PATH,
  serviceSearchDescription,
  serviceSearchTitle,
  withClosing,
} from '@/lib/seo/searchTitles'

describe('search titles', () => {
  it('adds the service and country once', () => {
    expect(serviceSearchTitle('Fingerprint Analysis')).toBe('Fingerprint Analysis Services in India')
    expect(serviceSearchTitle('Medicolegal Consultancy')).toBe('Medicolegal Consultancy in India')
    expect(serviceSearchTitle('Forensic Lab India')).toBe('Forensic Lab India')
  })

  it('names the subject when a programme title does not', () => {
    expect(programmeSearchTitle('Online Training')).toBe('Online Training in Forensic Science')
    expect(programmeSearchTitle('Lab-Based Forensic Training')).toBe('Lab-Based Forensic Training')
  })

  it('promises all-India access only for online programmes', () => {
    const summary = 'Weekly check-ins'
    expect(programmeSearchDescription({ slug: 'training-online', summary })).toContain('any state')
    expect(programmeSearchDescription({ slug: 'lab-based-training', summary })).not.toContain('any state')
  })

  it('never exceeds the description limit and keeps the closing sentence', () => {
    for (const text of ['', 'Short', 'Ends well.', 'word '.repeat(80), 'x'.repeat(300)]) {
      const result = serviceSearchDescription(text)
      expect(result.length).toBeLessThanOrEqual(160)
      expect(result.endsWith('across India.')).toBe(true)
    }
    expect(withClosing('Ends well.', 'Next.')).toBe('Ends well. Next.')
  })
})

describe('event location for Google', () => {
  it('is a web page for online events and a place otherwise', () => {
    const evt = { slug: 'a', venue: 'Google Meet' }
    expect(eventLocation({ ...evt, mode: 'online' })).toMatchObject({ '@type': 'VirtualLocation' })
    expect(eventLocation({ ...evt, mode: 'offline' })).toMatchObject({ '@type': 'Place' })
    expect(eventLocation({ ...evt, mode: 'hybrid' })).toHaveLength(2)
  })
})

describe('across India pages refresh with their content', () => {
  it('refreshes on service, event and programme saves', () => {
    expect(revalidatePlanForCollection('services', { slug: 'a' })?.paths).toContain(SERVICES_IN_INDIA_PATH)
    for (const slug of ['events', 'programmes', 'programmeCategories']) {
      expect(revalidatePlanForCollection(slug, { slug: 'a' })?.paths).toContain(COURSES_IN_INDIA_PATH)
    }
  })
})
