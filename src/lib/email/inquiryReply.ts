import { escapeHtml, sendEmail, textToHtml, type EmailResult } from '@/lib/email/core'
import { AFSL_NAME, clipMeta } from '@/lib/seo/site'

const QUOTE_LIMIT = 1500

/** The answer staff typed in the admin panel, with the person's own question below it. */
export function sendInquiryReplyEmail({
  to,
  fullName,
  subject,
  message,
  question,
  desk,
  replyTo,
  idempotencyKey,
}: {
  to: string
  fullName: string
  subject?: string | null
  message: string
  question?: string | null
  desk: 'general' | 'lab'
  replyTo: string
  idempotencyKey: string
}): Promise<EmailResult> {
  const team = desk === 'lab' ? `${AFSL_NAME} (AFSL)` : 'Applied Forensic Research Sciences (AFRS)'
  const quote = question?.trim()
  const quoteHtml = quote
    ? `<div style="margin-top:24px;padding:12px 14px;border-left:3px solid #cbd5e1;color:#64748b;font-size:13px;">
        <strong>Your message</strong><br />
        ${quote.length > QUOTE_LIMIT ? escapeHtml(clipMeta(quote, QUOTE_LIMIT)) : textToHtml(quote)}
      </div>`
    : ''

  return sendEmail({
    to,
    subject: `Re: ${subject?.trim() || 'Your enquiry'} — ${desk === 'lab' ? 'AFSL' : 'AFRS'}`,
    replyTo,
    idempotencyKey,
    html: `
      <div style="font-family:Arial,sans-serif;color:#0f172a;max-width:600px;line-height:1.6;">
        <p style="margin:0 0 16px;">Dear ${escapeHtml(fullName)},</p>
        <div style="margin:0 0 20px;">${textToHtml(message)}</div>
        <p style="margin:0;">Regards,<br /><strong>${escapeHtml(team)}</strong></p>
        ${quoteHtml}
        <p style="margin-top:20px;font-size:12px;color:#94a3b8;">
          To ask anything else, just reply to this email.
        </p>
      </div>
    `,
  })
}
