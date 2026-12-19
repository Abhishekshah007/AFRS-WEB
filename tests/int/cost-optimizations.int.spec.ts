import { beforeEach, describe, expect, it, vi } from 'vitest'

const calls = vi.hoisted(() => ({ paths: [] as unknown[][], tags: [] as unknown[][], payload: 0 }))

vi.mock('next/cache', async (importOriginal) => ({
  ...(await importOriginal<typeof import('next/cache')>()),
  revalidatePath: (...args: unknown[]) => calls.paths.push(args),
  revalidateTag: (...args: unknown[]) => calls.tags.push(args),
  unstable_cache: <T extends (..._args: never[]) => unknown>(fn: T) => fn,
}))

vi.mock('@/lib/payload', () => ({
  getPayloadClient: vi.fn(async () => {
    calls.payload += 1
    throw new Error('database must not be touched in this test')
  }),
}))

const { isAutomatedUserAgent } = await import('../../src/lib/site/isAutomatedClient')
const { POST: trackVisitor } = await import('../../src/app/(frontend)/api/visitors/track/route')
const { refreshHomePopupSlides } = await import('../../src/lib/popups/homePopupQueue')
const { revalidatePlanForCollection, revalidatePlanForGlobal } = await import(
  '../../src/lib/cache/revalidateMap'
)
const { revalidateCollectionAfterChange } = await import('../../src/hooks/revalidateFrontend')
const { isEventCompleted, isEventRegistrationOpen, eventSchedule } = await import(
  '../../src/lib/events/schedule'
)

const CHROME =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
const GOOGLEBOT =
  'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; Googlebot/2.1; +http://www.google.com/bot.html) Chrome/131.0.0.0 Safari/537.36'

describe('visitor tracking ignores crawlers', () => {
  beforeEach(() => {
    calls.payload = 0
  })

  it('recognises crawlers, preview fetchers and scripts, but not browsers', () => {
    expect(isAutomatedUserAgent(GOOGLEBOT)).toBe(true)
    expect(isAutomatedUserAgent('Mozilla/5.0 (compatible; bingbot/2.0)')).toBe(true)
    expect(isAutomatedUserAgent('Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; GPTBot/1.2)')).toBe(true)
    expect(isAutomatedUserAgent('facebookexternalhit/1.1')).toBe(true)
    expect(isAutomatedUserAgent('Mozilla/5.0 HeadlessChrome/131.0.0.0')).toBe(true)
    expect(isAutomatedUserAgent('curl/8.4.0')).toBe(true)
    expect(isAutomatedUserAgent('')).toBe(true)
    expect(isAutomatedUserAgent(CHROME)).toBe(false)
    expect(
      isAutomatedUserAgent(
        'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1',
      ),
    ).toBe(false)
  })

  it('answers a crawler with 204 before touching the database', async () => {
    const response = await trackVisitor(
      new Request('https://example.test/api/visitors/track', {
        method: 'POST',
        headers: { 'user-agent': GOOGLEBOT },
      }),
    )
    expect(response.status).toBe(204)
    expect(calls.payload).toBe(0)
  })

  it('still records real browsers (reaches the database)', async () => {
    const response = await trackVisitor(
      new Request('https://example.test/api/visitors/track', {
        method: 'POST',
        headers: { 'user-agent': CHROME },
      }),
    )
    // The mocked database throws, so the route reports its usual 500 — proving it tried.
    expect(response.status).toBe(500)
    expect(calls.payload).toBe(1)
  })
})

describe('date states are re-checked in the browser on cached pages', () => {
  const schedule = eventSchedule({
    startDate: '2026-12-20T00:00:00.000Z',
    endDate: '2026-12-22T00:00:00.000Z',
    registrationOpen: true,
    registrationCloseDate: '2026-12-18T00:00:00.000Z',
    scheduleStatus: 'automatic',
  })

  it('registration closes after its close date; the event finishes after its end date', () => {
    expect(isEventRegistrationOpen(schedule, new Date('2026-12-18T20:00:00Z'))).toBe(true)
    expect(isEventRegistrationOpen(schedule, new Date('2026-12-19T00:30:00Z'))).toBe(false)
    expect(isEventCompleted(schedule, new Date('2026-12-22T12:00:00Z'))).toBe(false)
    expect(isEventCompleted(schedule, new Date('2026-12-23T00:30:00Z'))).toBe(true)
  })

  it('home popups: drops finished events and turns closed ones into "View event"', () => {
    const slide = {
      kind: 'event' as const,
      id: '1',
      title: 'Workshop',
      whenLabel: '20 December',
      href: '/events/workshop/register',
      ctaLabel: 'Apply' as const,
      updatedAt: '',
      slug: 'workshop',
      schedule,
    }
    const poster = {
      kind: 'poster' as const,
      id: '9',
      title: 'Poster',
      imageUrl: '/p.jpg',
      imageWidth: 1,
      imageHeight: 1,
      updatedAt: '',
    }

    expect(refreshHomePopupSlides([poster, slide], new Date('2026-12-17T10:00:00Z'))[1]).toMatchObject({
      ctaLabel: 'Apply',
      href: '/events/workshop/register',
    })
    expect(refreshHomePopupSlides([poster, slide], new Date('2026-12-19T10:00:00Z'))[1]).toMatchObject({
      ctaLabel: 'View event',
      href: '/events/workshop',
    })
    expect(refreshHomePopupSlides([poster, slide], new Date('2026-12-24T10:00:00Z'))).toEqual([poster])
  })
})

describe('CMS saves refresh exactly what changed', () => {
  beforeEach(() => {
    calls.paths.length = 0
    calls.tags.length = 0
  })

  it('an event save refreshes its own pages (tag + paths), not every event page', () => {
    const plan = revalidatePlanForCollection('events', { slug: 'dna-workshop' })!
    expect(plan.tags).toContain('cms:event:dna-workshop')
    expect(plan.paths).toEqual(
      expect.arrayContaining(['/events/dna-workshop', '/events/dna-workshop/register', '/sitemap.xml']),
    )
    expect(plan.paths).not.toContain('/events/[slug]')
  })

  it('a renamed event refreshes the old and new URLs in ONE plan', () => {
    revalidateCollectionAfterChange({
      collection: { slug: 'events' },
      doc: { slug: 'new-name' },
      previousDoc: { slug: 'old-name' },
      operation: 'update',
    } as never)

    const paths = calls.paths.map(([path]) => path)
    expect(paths).toEqual(
      expect.arrayContaining([
        '/events/new-name',
        '/events/new-name/register',
        '/events/old-name',
        '/events/old-name/register',
      ]),
    )
    // No duplicates: each path and tag is cleared once.
    expect(new Set(paths).size).toBe(paths.length)
    const tags = calls.tags.map(([tag]) => tag)
    expect(new Set(tags).size).toBe(tags.length)
    expect(tags).toEqual(expect.arrayContaining(['cms:event:new-name', 'cms:event:old-name']))
  })

  it('renamed services and articles refresh both URLs; new items reach the sitemap', () => {
    expect(revalidatePlanForCollection('services', { slug: 'b' }, { slug: 'a' })!.paths).toEqual(
      expect.arrayContaining(['/services/a', '/services/b', '/sitemap.xml']),
    )
    expect(revalidatePlanForCollection('articles', { slug: 'new' }, { slug: 'old' })!.paths).toEqual(
      expect.arrayContaining([
        '/student-hub/articles/new',
        '/student-hub/articles/old',
        '/sitemap.xml',
      ]),
    )
  })

  it('course pages that lost their 5–10 minute timers are refreshed by path instead', () => {
    for (const plan of [
      revalidatePlanForCollection('programmes'),
      revalidatePlanForCollection('programmeCategories'),
      revalidatePlanForCollection('resourcePersons'),
      revalidatePlanForCollection('events', { slug: 'x' }),
      revalidatePlanForGlobal('programmesCatalog'),
    ]) {
      expect(plan!.paths).toEqual(
        expect.arrayContaining([
          '/courses',
          '/courses/education/[category]',
          '/courses/training/[category]',
          '/courses/resource-persons/[slug]',
        ]),
      )
    }
    expect(revalidatePlanForGlobal('registrationForm')!.paths).toContain('/events/[slug]/register')
  })
})

describe('generated article images are CDN-cacheable', () => {
  it('sends a long CDN cache header instead of max-age=0', async () => {
    const source = await import('node:fs').then((fs) =>
      fs.readFileSync('src/app/api/og/article/route.tsx', 'utf8'),
    )
    expect(source).toMatch(/s-maxage=31536000/)
    expect(source).toMatch(/headers: \{ 'Cache-Control': OG_CACHE_CONTROL \}/)
  })
})
