import { beforeEach, describe, expect, it, vi } from 'vitest'

const { find } = vi.hoisted(() => ({ find: vi.fn() }))
vi.mock('next/cache', () => ({ unstable_cache: (fn: unknown) => fn }))
vi.mock('@/lib/payload', () => ({ getPayloadClient: async () => ({ find }) }))

import { buildArticleSearchOrClause, searchSiteContent } from '@/lib/queries/search'

describe('site search', () => {
  beforeEach(() => {
    find.mockReset()
  })

  it('never searches the JSON article body, which Postgres rejects', () => {
    expect(JSON.stringify(buildArticleSearchOrClause('dna'))).not.toContain('content')
  })

  it('still shows other results when one part fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    find.mockImplementation(async ({ collection }: { collection: string }) => {
      if (collection === 'articles') throw new Error('database error')
      return { docs: [{ id: collection }] }
    })
    expect(await searchSiteContent(' dna ')).toEqual({
      articles: [],
      events: [{ id: 'events' }],
      services: [{ id: 'services' }],
    })
  })
})
