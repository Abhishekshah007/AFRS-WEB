import { APIError, type PayloadRequest } from 'payload'

import type { EmailResult } from '@/lib/email/core'
import { sendInquiryReplyEmail } from '@/lib/email/inquiryReply'
import { getReplyAddresses } from '@/lib/email/replyAddresses'
import { inquiryDesk } from '@/lib/inquiries/desk'
import type { InquiryReply } from '@/payload-types'

export const MAX_REPLY_LENGTH = 5000

const FAILURE_MESSAGES: Record<Extract<EmailResult, { ok: false }>['reason'], string> = {
  notConfigured: 'Email is not set up on this server, so the reply was not sent.',
  rejected: 'The email service refused this reply. Check the email address and try again.',
  network: 'Could not confirm that the reply was sent. Please press Send again.',
}

type ReplyInput = {
  req: PayloadRequest
  inquiryId: number
  message: string
  /** Made by the browser, one per reply; repeating it is safe. */
  requestId: string
}

/**
 * Emails a staff answer to the person who sent an inquiry. The reply is stored before it is
 * sent, so there is always a record, and the inquiry becomes "Resolved" once it is sent.
 */
export async function sendInquiryReply({ req, inquiryId, message, requestId }: ReplyInput) {
  const { payload, user } = req
  const inquiry = await payload.findByID({
    collection: 'contactMessages',
    id: inquiryId,
    depth: 0,
    disableErrors: true,
    overrideAccess: false,
    user,
    req,
  })
  if (!inquiry) throw new APIError('This inquiry was not found.', 404)

  const existing = (
    await payload.find({
      collection: 'inquiryReplies',
      where: { requestId: { equals: requestId } },
      limit: 1,
      depth: 0,
      req,
    })
  ).docs[0]
  if (existing && (existing.inquiry !== inquiry.id || existing.message !== message)) {
    throw new APIError('This reply was already used. Reload the page and try again.', 409)
  }
  if (existing?.status === 'sent') return existing

  const reply: InquiryReply =
    existing ??
    (await payload.create({
      collection: 'inquiryReplies',
      data: {
        inquiry: inquiry.id,
        requestId,
        to: inquiry.email,
        message,
        status: 'sending',
        sentBy: user?.id,
        sentByName: user?.name || user?.email,
      },
      depth: 0,
      req,
    }))

  const desk = inquiryDesk(inquiry.formType)
  const result = await sendInquiryReplyEmail({
    to: reply.to,
    fullName: inquiry.fullName,
    subject: inquiry.subject,
    message,
    // A chatbot request holds the whole conversation, which the person does not need back.
    question: inquiry.formType === 'chatbot' ? null : inquiry.message,
    desk,
    replyTo: (await getReplyAddresses(payload))[desk],
    idempotencyKey: `inquiry-reply-${requestId}`,
  })

  const saved = await payload.update({
    collection: 'inquiryReplies',
    id: reply.id,
    data: result.ok ? { status: 'sent', emailId: result.id } : { status: 'failed' },
    depth: 0,
    req,
  })
  if (!result.ok) throw new APIError(FAILURE_MESSAGES[result.reason], 502, null, true)

  await payload.update({
    collection: 'contactMessages',
    id: inquiry.id,
    data: { status: 'resolved' },
    depth: 0,
    req,
  })
  return saved
}
