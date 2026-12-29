import type { UIFieldServerProps } from 'payload'

import { inquiryDesk } from '@/lib/inquiries/desk'
import { getReplyAddresses } from '@/lib/email/replyAddresses'
import type { ContactMessage } from '@/payload-types'
import { InquiryReplyBox } from './InquiryReplyBox'

const STATUS_LABELS = {
  sent: 'Sent',
  sending: 'Not confirmed',
  failed: 'Not sent',
} as const

const dateFormat = new Intl.DateTimeFormat('en-IN', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'Asia/Kolkata',
})

/** Earlier replies to this inquiry, and the box to send a new one. */
export async function InquiryReplies({ data, payload, req }: UIFieldServerProps) {
  const inquiry = data as Partial<ContactMessage> | undefined
  if (!inquiry?.id || !inquiry.email) return null

  const [{ docs: replies }, addresses] = await Promise.all([
    payload.find({
      collection: 'inquiryReplies',
      where: { inquiry: { equals: inquiry.id } },
      sort: 'createdAt',
      limit: 100,
      depth: 0,
      overrideAccess: false,
      user: req.user,
    }),
    getReplyAddresses(payload),
  ])

  return (
    <section className="afrs-inquiry-replies" aria-labelledby="inquiry-replies-heading">
      <h3 id="inquiry-replies-heading">Reply by email</h3>
      {replies.length > 0 ? (
        <ol>
          {replies.map((reply) => (
            <li key={reply.id}>
              <p className="afrs-inquiry-replies__meta">
                <strong>{reply.sentByName || 'Staff'}</strong>
                {` · ${dateFormat.format(new Date(reply.createdAt))} · `}
                <span data-status={reply.status}>{STATUS_LABELS[reply.status]}</span>
              </p>
              <p className="afrs-inquiry-replies__text">{reply.message}</p>
            </li>
          ))}
        </ol>
      ) : null}
      <InquiryReplyBox
        inquiryId={inquiry.id}
        to={inquiry.email}
        answersGoTo={addresses[inquiryDesk(inquiry.formType)]}
        alreadyAnswered={replies.some((reply) => reply.status === 'sent')}
      />
    </section>
  )
}

export default InquiryReplies
