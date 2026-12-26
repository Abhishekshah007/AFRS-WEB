import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { sendChatEscalationEmails } from '@/lib/email/chatEscalation'
import { sendRegistrantConfirmation } from '@/lib/email/sendRegistrantConfirmation'
import { sendSubmissionNotification } from '@/lib/email/sendSubmissionNotification'

const fetchMock = vi.fn(async (_url: string, _init: RequestInit) => new Response('{}', { status: 200 }))
const recipients = () => fetchMock.mock.calls.flatMap(([, init]) => JSON.parse(String(init.body)).to)

beforeEach(() => {
  fetchMock.mockClear()
  vi.stubGlobal('fetch', fetchMock)
  vi.stubEnv('RESEND_API_KEY', 'test')
  vi.stubEnv('SUBMISSION_NOTIFY_EMAIL', 'staff@example.test')
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

const notifyStaff = () =>
  sendSubmissionNotification({ kind: 'eventRegistration', title: 'Event', rows: [] })

describe('staff email alerts switch', () => {
  it('emails staff by default', async () => {
    vi.stubEnv('SUBMISSION_EMAIL_ALERTS', '')
    await notifyStaff()
    expect(recipients()).toEqual(['staff@example.test'])
  })

  it('stops only form alerts when off: students and chatbot requests still get through', async () => {
    vi.stubEnv('SUBMISSION_EMAIL_ALERTS', 'off')
    await notifyStaff()
    expect(fetchMock).not.toHaveBeenCalled()

    await sendRegistrantConfirmation({
      kind: 'eventRegistration',
      to: 'student@example.test',
      fullName: 'Student',
      programmeOrEventTitle: 'Event',
      registrationId: 1,
      totalAmount: 0,
      currency: 'INR',
      isFree: true,
      paymentPending: false,
      requestOnly: false,
    })
    expect(recipients()).toEqual(['student@example.test'])

    fetchMock.mockClear()
    await sendChatEscalationEmails({
      userEmail: 'visitor@example.test',
      messages: [{ role: 'user', content: 'Help' }],
    })
    expect(recipients()).toEqual(['staff@example.test', 'visitor@example.test'])
  })
})
