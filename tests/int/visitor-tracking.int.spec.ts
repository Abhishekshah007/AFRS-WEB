import { beforeEach, describe, expect, it, vi } from 'vitest'

const { getPayloadClient, storedVisitors, payload } = vi.hoisted(() => {
  const storedVisitors = new Set<string>()
  const payload = {
    find: vi.fn(async ({ where }: { where: { visitorHash: { equals: string } } }) => {
      const exists = storedVisitors.has(where.visitorHash.equals)
      return {
        docs: exists ? [{ visitorHash: where.visitorHash.equals }] : [],
        totalDocs: exists ? 1 : 0,
      }
    }),
    create: vi.fn(async ({ data }: { data: { visitorHash: string } }) => {
      storedVisitors.add(data.visitorHash)
      return { id: storedVisitors.size }
    }),
    count: vi.fn(async () => ({ totalDocs: storedVisitors.size })),
  }

  return {
    getPayloadClient: vi.fn(async () => payload),
    storedVisitors,
    payload,
  }
})

vi.mock('@/lib/payload', () => ({ getPayloadClient }))

import { POST } from '@/app/(frontend)/api/visitors/track/route'

// Real browsers always send a user agent; requests without one are treated as automated.
const BROWSER_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'

describe('unique visitor tracking endpoint', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    storedVisitors.clear()
  })

  it('accepts the live site behind a reverse proxy and refuses other sites', async () => {
    // On the server request.url holds the internal address; Host holds the real one.
    const send = (origin: string) =>
      POST(
        new Request('http://localhost:3000/api/visitors/track', {
          method: 'POST',
          headers: { 'user-agent': BROWSER_UA, host: 'afrs.in', origin },
        }),
      )
    expect((await send('https://afrs.in')).status).toBe(200)
    expect((await send('https://evil.example')).status).toBe(403)
  })

  it('counts a new anonymous browser once and reuses its cookie', async () => {
    const firstResponse = await POST(
      new Request('https://afrs.test/api/visitors/track', {
        method: 'POST',
        headers: { 'user-agent': BROWSER_UA },
      }),
    )
    const firstBody = await firstResponse.json()
    const setCookie = firstResponse.headers.get('set-cookie')
    expect(setCookie).toMatch(/afrs_visitor=/)
    expect(firstBody).toEqual({ uniqueVisitors: 1 })
    expect(payload.create).toHaveBeenCalledOnce()

    const cookie = setCookie?.split(';')[0]
    const secondResponse = await POST(
      new Request('https://afrs.test/api/visitors/track', {
        method: 'POST',
        headers: { cookie: cookie ?? '', 'user-agent': BROWSER_UA },
      }),
    )

    expect(await secondResponse.json()).toEqual({ uniqueVisitors: 1 })
    expect(payload.create).toHaveBeenCalledOnce()
    expect([...storedVisitors][0]).toMatch(/^[a-f0-9]{64}$/)
  })

  it('rejects cross-origin calls without storing visitor data', async () => {
    const response = await POST(
      new Request('https://afrs.test/api/visitors/track', {
        method: 'POST',
        headers: { origin: 'https://other.example' },
      }),
    )

    expect(response.status).toBe(403)
    expect(payload.create).not.toHaveBeenCalled()
  })
})
