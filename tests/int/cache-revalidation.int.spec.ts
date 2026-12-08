import { beforeEach, describe, expect, it, vi } from 'vitest'

const calls = vi.hoisted(() => ({ paths: [] as unknown[][], tags: [] as unknown[][] }))

vi.mock('next/cache', async (importOriginal) => ({
  ...(await importOriginal<typeof import('next/cache')>()),
  revalidatePath: (...args: unknown[]) => calls.paths.push(args),
  revalidateTag: (...args: unknown[]) => calls.tags.push(args),
  unstable_cache: <T extends (..._args: never[]) => unknown>(fn: T) => fn,
}))

const { revalidatePlanForCollection } = await import('../../src/lib/cache/revalidateMap')
const { applyRevalidatePlan, routePattern } = await import('../../src/lib/cache/revalidateSite')
const { utcDayKey } = await import('../../src/lib/cache/withSiteCache')

describe('CMS saves refresh the right pages', () => {
  beforeEach(() => {
    calls.paths.length = 0
    calls.tags.length = 0
  })

  it('adds the (frontend) route group to [slug] patterns — Next tags pages by file path', () => {
    expect(routePattern('/student-hub/[exam]')).toBe('/(frontend)/student-hub/[exam]')
    expect(routePattern('/(payload)/admin/[[...segments]]')).toBe('/(payload)/admin/[[...segments]]')
  })

  it('saving an exam page refreshes every exam page, its hub and the sitemap', () => {
    applyRevalidatePlan(revalidatePlanForCollection('examPrepPages')!)
    expect(calls.paths).toContainEqual(['/(frontend)/student-hub/[exam]', 'page'])
    expect(calls.paths).toContainEqual(['/student-hub'])
    expect(calls.paths).toContainEqual(['/sitemap.xml'])
    // Never the bare pattern (it matched nothing).
    expect(calls.paths).not.toContainEqual(['/student-hub/[exam]', 'page'])
  })

  it('expires cached data immediately, so the first visit after a save is fresh', () => {
    applyRevalidatePlan(revalidatePlanForCollection('events')!)
    expect(calls.tags.length).toBeGreaterThan(0)
    for (const [, profile] of calls.tags) expect(profile).toEqual({ expire: 0 })
  })

  it('keys date-dependent caches by UTC day', () => {
    expect(utcDayKey(new Date('2026-12-08T23:59:59.000Z'))).toBe('2026-12-08')
    expect(utcDayKey(new Date('2026-12-09T00:00:00.000Z'))).toBe('2026-12-09')
  })
})
