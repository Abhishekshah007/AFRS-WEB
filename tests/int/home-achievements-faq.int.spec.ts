import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

import { revalidatePlanForCollection } from '@/lib/cache/revalidateMap'
import { DEFAULT_ACHIEVEMENT_STATS } from '@/lib/queries/achievements'
import { resolveHomeFaqs } from '@/lib/queries/home-content'

describe('home page achievements and FAQs', () => {
  it('built-in achievements are the five AFRS numbers, without event totals', () => {
    expect(DEFAULT_ACHIEVEMENT_STATS.map((stat) => stat.value)).toEqual([
      '15,098+',
      '250+',
      '06+',
      '150+',
      '486+',
    ])
  })

  it('saving an achievement number refreshes both the home and About pages', () => {
    expect(revalidatePlanForCollection('impactStats')?.paths).toEqual(
      expect.arrayContaining(['/', '/about']),
    )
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
