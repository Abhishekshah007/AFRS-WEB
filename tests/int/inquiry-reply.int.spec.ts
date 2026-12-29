import { randomUUID } from 'node:crypto'
import { createLocalReq, getPayload, type Payload, type PayloadRequest } from 'payload'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

// No Word export in these tests: it would be uploaded to the real file storage.
vi.mock('@/lib/submissions/generateSubmissionDocx', () => ({
  buildSubmissionDocx: vi.fn().mockRejectedValue(new Error('disabled in tests')),
  slugifyExportName: () => 'test',
}))

import { inquiryReplyEndpoint } from '@/endpoints/inquiryReply'
import { saveChatInquiry } from '@/lib/inquiries/saveChatInquiry'
import config from '@/payload.config'
import type { ContactMessage, User } from '@/payload-types'

const accept = async (_url: string, _init: RequestInit) =>
  new Response(JSON.stringify({ id: 'email-1' }), { status: 200 })
const fetchMock = vi.fn(accept)
// Payload itself may also call fetch (telemetry), so look at Resend requests only.
const sent = () =>
  fetchMock.mock.calls.filter(([url]) => String(url).includes('resend.com')).map(([, init]) => init)
const emails = () => sent().map((init) => JSON.parse(String(init.body)))

// Needs a local test database (TEST_DATABASE_URL in .env.test.local); see vitest.setup.ts.
describe.skipIf(!process.env.TEST_DB_AVAILABLE)('replying to a website inquiry', () => {
  let payload: Payload
  const inquiryIds: number[] = []
  const editor = { id: undefined, role: 'contentEditor', name: 'Asha', collection: 'users' }

  beforeAll(async () => {
    payload = await getPayload({ config: await config })
  }, 120_000)

  beforeEach(() => {
    fetchMock.mockReset().mockImplementation(accept)
    vi.stubGlobal('fetch', fetchMock)
    vi.stubEnv('RESEND_API_KEY', 'test')
    vi.stubEnv('SUBMISSION_EMAIL_ALERTS', 'off')
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  afterEach(() => {
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  afterAll(async () => {
    for (const id of inquiryIds) await payload.delete({ collection: 'contactMessages', id })
  })

  async function newInquiry(data: Partial<ContactMessage> = {}) {
    const inquiry = await payload.create({
      collection: 'contactMessages',
      data: {
        fullName: 'Ravi <b>',
        email: 'ravi@example.test',
        subject: 'Fees',
        message: 'What is the fee?',
        formType: 'contact',
        status: 'new',
        ...data,
      },
      context: { skipSubmissionDocx: true },
    })
    inquiryIds.push(inquiry.id)
    return inquiry
  }

  async function reply(
    id: number,
    body: { message?: string; requestId?: string },
    user: unknown = editor,
  ) {
    const req = await createLocalReq({ user: (user ?? undefined) as User | undefined }, payload)
    return inquiryReplyEndpoint.handler(
      Object.assign(req, { routeParams: { id: String(id) }, json: async () => body }) as PayloadRequest,
    )
  }

  const history = async (id: number) =>
    (
      await payload.find({
        collection: 'inquiryReplies',
        where: { inquiry: { equals: id } },
        depth: 0,
      })
    ).docs
  const statusOf = async (id: number) =>
    (await payload.findByID({ collection: 'contactMessages', id, depth: 0 })).status

  it('emails the answer, keeps it in the history and resolves the inquiry', async () => {
    const { id } = await newInquiry()
    await reply(id, { message: 'It is ₹500.\n<script>', requestId: randomUUID() })

    const [email] = emails()
    expect(email.to).toEqual(['ravi@example.test'])
    expect(email.reply_to).toMatch(/@/)
    expect(email.subject).toBe('Re: Fees — AFRS')
    expect(email.html).toContain('It is ₹500.<br />&lt;script&gt;')
    expect(email.html).toContain('What is the fee?')
    expect(email.html).not.toContain('Ravi <b>')
    expect(await history(id)).toMatchObject([
      { status: 'sent', sentByName: 'Asha', to: 'ravi@example.test', emailId: 'email-1' },
    ])
    expect(await statusOf(id)).toBe('resolved')
  })

  it('answers lab enquiries as AFSL, with a different reply address', async () => {
    const general = await newInquiry()
    const lab = await newInquiry({ formType: 'labInquiry' })
    await reply(general.id, { message: 'Hello', requestId: randomUUID() })
    await reply(lab.id, { message: 'Hello', requestId: randomUUID() })
    const [first, second] = emails()
    expect(second.subject).toContain('AFSL')
    expect(second.reply_to).not.toBe(first.reply_to)
  })

  it('never sends the same reply twice', async () => {
    const { id } = await newInquiry()
    const body = { message: 'Hello', requestId: randomUUID() }
    await reply(id, body)
    await reply(id, body)
    expect(sent()).toHaveLength(1)
    expect(await history(id)).toHaveLength(1)
    await expect(reply(id, { ...body, message: 'Other' })).rejects.toMatchObject({ status: 409 })
  })

  it('does not resolve the inquiry when sending fails, and can be retried', async () => {
    const { id } = await newInquiry()
    const body = { message: 'Hello', requestId: randomUUID() }
    fetchMock.mockImplementationOnce(async () => new Response('no', { status: 500 }))
    await expect(reply(id, body)).rejects.toMatchObject({ status: 502 })
    expect(await statusOf(id)).toBe('new')
    expect(await history(id)).toMatchObject([{ status: 'failed' }])

    await reply(id, body)
    expect(await statusOf(id)).toBe('resolved')
    expect(await history(id)).toMatchObject([{ status: 'sent' }])
    const keys = sent().map((init) => (init.headers as Record<string, string>)['Idempotency-Key'])
    expect(keys[0]).toBe(keys[1])
  })

  it('refuses visitors, event managers, students and empty replies', async () => {
    const { id } = await newInquiry()
    const body = { message: 'Hello', requestId: randomUUID() }
    await expect(reply(id, body, null)).rejects.toMatchObject({ status: 401 })
    for (const role of ['eventManager', 'student']) {
      await expect(reply(id, body, { ...editor, role })).rejects.toMatchObject({ status: 403 })
    }
    await expect(reply(id, { ...body, message: '  ' })).rejects.toMatchObject({ status: 400 })
    await expect(reply(id, { ...body, message: 'x'.repeat(5001) })).rejects.toMatchObject({
      status: 400,
    })
    expect(sent()).toHaveLength(0)
  })

  it('hides the history from the public and removes it with the inquiry', async () => {
    const { id } = await newInquiry()
    await reply(id, { message: 'Hello', requestId: randomUUID() })
    await expect(
      payload.find({ collection: 'inquiryReplies', overrideAccess: false }),
    ).rejects.toMatchObject({ status: 403 })

    await payload.delete({ collection: 'contactMessages', id })
    inquiryIds.splice(inquiryIds.indexOf(id), 1)
    expect(await history(id)).toHaveLength(0)
  })

  it('stores a chatbot request so it can be answered like any other inquiry', async () => {
    const email = `chat-${randomUUID()}@example.test`
    expect(
      await saveChatInquiry(payload, {
        userEmail: email,
        messages: [{ role: 'user', content: 'I need a person' }],
      }),
    ).toBe(true)
    const [saved] = (
      await payload.find({ collection: 'contactMessages', where: { email: { equals: email } } })
    ).docs
    inquiryIds.push(saved.id)
    expect(saved).toMatchObject({ formType: 'chatbot', status: 'new' })
    expect(saved.message).toContain('Visitor: I need a person')

    await reply(saved.id, { message: 'Hello', requestId: randomUUID() })
    expect(emails()[0].html).not.toContain('I need a person')
  })
})
