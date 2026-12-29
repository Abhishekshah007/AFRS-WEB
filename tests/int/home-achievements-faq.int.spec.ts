import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

import { defaultImpactStats, MAX_IMPACT_STATS } from '@/components/home/sections/constants'
import { resolveHomeFaqs } from '@/lib/queries/home-content'

describe('home page achievements and FAQs', () => {
  it('national events equal workshops + trainings + internships', () => {
    const value = (label: string) =>
      Number(defaultImpactStats.find((stat) => stat.label === label)?.value)
    expect(value('National Events')).toBe(
      value('Workshops') + value('Trainings') + value('Internships'),
    )
    expect(defaultImpactStats.length).toBeLessThanOrEqual(MAX_IMPACT_STATS)
  })

  it('shows the 12 built-in FAQs until editors add their own', () => {
    const faqs = resolveHomeFaqs(null)
    expect(faqs).toHaveLength(12)
    expect(new Set(faqs.map((faq) => faq.q)).size).toBe(12)
    const own = { faqs: [{ question: 'Q', answer: 'A' }] } as Parameters<typeof resolveHomeFaqs>[0]
    expect(resolveHomeFaqs(own)).toEqual([{ q: 'Q', a: 'A' }])
  })

  it('every partner in the import list has its logo file and a unique name', () => {
    const folder = path.resolve('scripts/data/partner-logos')
    const partners = JSON.parse(readFileSync(path.join(folder, 'partners.json'), 'utf8')) as {
      file: string
      name: string
    }[]
    expect(new Set(partners.map((partner) => partner.name)).size).toBe(partners.length)
    for (const { file } of partners) expect(existsSync(path.join(folder, file))).toBe(true)
  })
})
